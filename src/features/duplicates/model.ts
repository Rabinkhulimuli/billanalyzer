import { api } from "@/lib/api";
import type {
  ApiResponse,
  DuplicateCandidate,
  DuplicateDocumentSource,
  DuplicateSourceRecords,
  DuplicateTransactionSource,
  MergeOperation,
  MergeSuggestion,
} from "@/lib/types";

export type PageData = {
  candidates: DuplicateCandidate[];
  suggestions: MergeSuggestion[];
  operations: MergeOperation[];
  sources: DuplicateSourceRecords;
};

export type DocumentGroup = {
  id: string;
  document: DuplicateDocumentSource | null;
  candidates: DuplicateCandidate[];
  suggestions: MergeSuggestion[];
  operations: MergeOperation[];
};

function chunks<T>(values: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let index = 0; index < values.length; index += size) {
    result.push(values.slice(index, index + size));
  }
  return result;
}

export async function fetchPageData(): Promise<PageData> {
  const [candidateResponse, suggestionResponse, operationResponse] = await Promise.all([
    api.get<ApiResponse<DuplicateCandidate[]>>("/api/v1/duplicates?page=1&page_size=100"),
    api.get<ApiResponse<MergeSuggestion[]>>("/api/v1/merge-suggestions?page=1&page_size=100"),
    api.get<ApiResponse<MergeOperation[]>>("/api/v1/merge-operations?kind=transaction&page=1&page_size=100"),
  ]);
  if (!candidateResponse?.data || !suggestionResponse?.data || !operationResponse?.data) {
    throw new Error("Duplicate data response is missing data");
  }
  const candidates = candidateResponse.data.filter((candidate) => candidate != null);
  const suggestions = suggestionResponse.data.filter((suggestion) => suggestion != null);
  const operations = operationResponse.data.filter((operation) => operation != null);
  const transactionIds = new Set<string>();
  const documentIds = new Set<string>();

  for (const candidate of candidates) {
    if (candidate?.kind === "row_exact" || candidate?.kind === "row_fuzzy") {
      if (candidate?.primary_id) transactionIds.add(candidate.primary_id);
      if (candidate?.duplicate_id) transactionIds.add(candidate.duplicate_id);
    } else {
      if (candidate?.primary_id) documentIds.add(candidate.primary_id);
      if (candidate?.duplicate_id) documentIds.add(candidate.duplicate_id);
    }
  }
  for (const suggestion of suggestions) {
    if (suggestion?.kind === "transaction") {
      if (suggestion?.proposed_primary_id) transactionIds.add(suggestion.proposed_primary_id);
      for (const id of suggestion?.member_ids ?? []) if (id) transactionIds.add(id);
    } else if (suggestion?.kind === "document") {
      if (suggestion?.proposed_primary_id) documentIds.add(suggestion.proposed_primary_id);
      for (const id of suggestion?.member_ids ?? []) if (id) documentIds.add(id);
    }
  }
  for (const operation of operations) {
    if (operation?.primary_id) transactionIds.add(operation.primary_id);
    for (const id of operation?.member_ids ?? []) if (id) transactionIds.add(id);
  }

  const transactionChunks = chunks([...transactionIds], 250);
  const documentChunks = chunks([...documentIds], 250);
  const chunkCount = Math.max(transactionChunks.length, documentChunks.length);
  const sourceResponses = await Promise.all(
    Array.from({ length: chunkCount }, (_, index) => {
      const params = new URLSearchParams();
      for (const id of transactionChunks[index] ?? []) params.append("transaction_id", id);
      for (const id of documentChunks[index] ?? []) params.append("document_id", id);
      return api.get<ApiResponse<DuplicateSourceRecords>>(
        `/api/v1/documents/source-records?${params.toString()}`,
      );
    }),
  );
  const documentsById = new Map<string, DuplicateDocumentSource>();
  const transactionsById = new Map<string, DuplicateTransactionSource>();
  for (const response of sourceResponses) {
    if (!response?.data) throw new Error("Source record response is missing data");
    for (const document of response?.data?.documents ?? []) {
      if (document?.id) documentsById.set(document.id, document);
    }
    for (const transaction of response?.data?.transactions ?? []) {
      if (transaction?.id) transactionsById.set(transaction.id, transaction);
    }
  }

  return {
    candidates,
    suggestions,
    operations,
    sources: {
      documents: [...documentsById.values()],
      transactions: [...transactionsById.values()],
    },
  };
}

export function groupByDocument(
  data: PageData,
): { groups: DocumentGroup[]; itemSuggestions: MergeSuggestion[] } {
  const documentsById = new Map((data?.sources?.documents ?? []).filter((document) => document?.id).map((document) => [document.id, document]));
  const transactionsById = new Map((data?.sources?.transactions ?? []).filter((transaction) => transaction?.id).map((transaction) => [transaction.id, transaction]));
  const groups = new Map<string, DocumentGroup>();
  const itemSuggestions: MergeSuggestion[] = [];

  function getGroup(documentId: string): DocumentGroup {
    let group = groups.get(documentId);
    if (!group) {
      group = {
        id: documentId,
        document: documentsById.get(documentId) ?? null,
        candidates: [],
        suggestions: [],
        operations: [],
      };
      groups.set(documentId, group);
    }
    return group;
  }

  function addToSourceDocuments<T>(
    ids: string[],
    getDocumentId: (id: string) => string | undefined,
    add: (group: DocumentGroup, value: T) => void,
    value: T,
  ) {
    const sourceDocumentIds = [...new Set(ids.map(getDocumentId).filter((id): id is string => Boolean(id)))];
    if (sourceDocumentIds.length === 0) sourceDocumentIds.push("unknown");
    for (const documentId of sourceDocumentIds) add(getGroup(documentId), value);
  }

  for (const candidate of data?.candidates ?? []) {
    if (!candidate) continue;
    const ids = [candidate?.primary_id, candidate?.duplicate_id].filter((id): id is string => Boolean(id));
    if (candidate?.kind === "row_exact" || candidate?.kind === "row_fuzzy") {
      addToSourceDocuments(
        ids,
        (id) => transactionsById.get(id)?.document_id,
        (group, value) => group.candidates.push(value),
        candidate,
      );
    } else {
      addToSourceDocuments(
        ids,
        (id) => id,
        (group, value) => group.candidates.push(value),
        candidate,
      );
    }
  }

  for (const suggestion of data?.suggestions ?? []) {
    if (!suggestion) continue;
    if (suggestion?.kind === "item") {
      itemSuggestions.push(suggestion);
      continue;
    }
    const ids = [
      ...(suggestion?.proposed_primary_id ? [suggestion.proposed_primary_id] : []),
      ...(suggestion?.member_ids ?? []),
    ];
    const getDocumentId = suggestion?.kind === "transaction"
      ? (id: string) => transactionsById.get(id)?.document_id
      : (id: string) => id;
    addToSourceDocuments(
      ids,
      getDocumentId,
      (group, value) => group.suggestions.push(value),
      suggestion,
    );
  }

  for (const operation of data?.operations ?? []) {
    if (!operation) continue;
    const ids = [operation?.primary_id, ...(operation?.member_ids ?? [])].filter((id): id is string => Boolean(id));
    addToSourceDocuments(
      ids,
      (id) => transactionsById.get(id)?.document_id,
      (group, value) => group.operations.push(value),
      operation,
    );
  }

  return {
    groups: [...groups.values()].sort((first, second) => {
      if (!first.document) return 1;
      if (!second.document) return -1;
      return (
        new Date(second.document.uploaded_at).getTime() -
          new Date(first.document.uploaded_at).getTime() ||
        first.document.original_filename.localeCompare(second.document.original_filename) ||
        first.id.localeCompare(second.id)
      );
    }),
    itemSuggestions,
  };
}
