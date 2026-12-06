"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { ApiResponse, DocumentDetail, DocumentItem } from "@/lib/types";
import type { TransactionDraft } from "@/components/transaction-card";
import { DocumentGroupCard } from "./components/document-group-card";
import { Button, Empty, ErrorBox, PageHeader } from "@/components/ui";

export default function DocumentsFeaturePage() {
  const [documents, setDocuments] = useState<DocumentDetail[]>([]);
  const [showDeletedRows, setShowDeletedRows] = useState(false);
  const [showDeletedDocuments, setShowDeletedDocuments] = useState(false);
  const [selectedByDocument, setSelectedByDocument] = useState<Record<string, string[]>>({});
  const focusDocumentId = useRef<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);

  async function load(includeDeletedRows = showDeletedRows, includeDeletedDocuments = showDeletedDocuments) {
    setError(null);
    try {
      const params = new URLSearchParams({
        include_transactions: "true",
        include_deleted: String(includeDeletedDocuments),
        page: "1",
        page_size: "100",
      });
      if (includeDeletedRows) params.set("include_deleted_items", "true");
      const response = await api.get<ApiResponse<DocumentDetail[]>>(`/api/v1/documents?${params}`);
      if (!response?.data) throw new Error("Documents response is missing data");
      setDocuments(response.data);
      setSelectedByDocument({});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load document groups");
    }
  }

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      include_transactions: "true",
      include_deleted: "false",
      page: "1",
      page_size: "100",
    });
    void api.get<ApiResponse<DocumentDetail[]>>(`/api/v1/documents?${params}`)
      .then((response) => {
        if (!response?.data) throw new Error("Documents response is missing data");
        if (!cancelled) { setDocuments(response.data); setInitialLoading(false); }
      })
      .catch((e: unknown) => {
        if (!cancelled) { setError(e instanceof Error ? e.message : "Failed to load document groups"); setInitialLoading(false); }
      });
    focusDocumentId.current = new URLSearchParams(window.location.search).get("document_id");
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const id = focusDocumentId.current;
    if (!id || documents.length === 0) return;
    const target = document.getElementById(`document-${id}`);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      focusDocumentId.current = null;
    }
  }, [documents]);

  async function actOnDocument(documentId: string, action: "reprocess" | "delete") {
    setBusy(`${documentId}-${action}`);
    setError(null);
    setNotice(null);
    try {
      if (action === "reprocess") {
        await api.post(`/api/v1/documents/${documentId}/reprocess`);
      } else {
        await api.delete(`/api/v1/documents/${documentId}`);
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Document action failed");
    } finally {
      setBusy(null);
    }
  }

  async function resolveDuplicate(documentId: string, action: "replace" | "keep_both") {
    if (action === "replace" && !window.confirm("Replace the earlier matching document? It will be moved to deleted documents.")) return;
    setBusy(`${documentId}-duplicate`);
    setError(null);
    setNotice(null);
    try {
      const response = await api.post<ApiResponse<{ resolution: string }>>(
        `/api/v1/documents/${documentId}/resolve-duplicate`, { action },
      );
      setNotice(response?.data?.resolution === "replaced"
        ? "Duplicate resolved. The earlier document was moved to deleted documents."
        : "Both documents have been kept.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not resolve duplicate");
    } finally {
      setBusy(null);
    }
  }

  async function saveItem(documentId: string, transactionId: string, draft: TransactionDraft) {
    setBusy(transactionId);
    setError(null);
    try {
      await api.patch(`/api/v1/documents/${documentId}/transactions/${transactionId}`, {
        item_name: draft.item_name,
        quantity: draft.quantity.trim() || null,
        unit_price: draft.unit_price.trim() || null,
        line_total: draft.line_total.trim() || null,
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update transaction");
    } finally {
      setBusy(null);
    }
  }

  async function updateReview(documentId: string, item: DocumentItem) {
    if (!item?.id) {
      setError("The transaction has no ID.");
      return;
    }
    setBusy(item.id);
    setError(null);
    try {
      await api.patch(`/api/v1/documents/${documentId}/transactions/${item.id}/review`, {
        needs_review: !item?.needs_review,
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update review status");
    } finally {
      setBusy(null);
    }
  }

  async function deleteItem(documentId: string, item: DocumentItem) {
    if (!item?.id) {
      setError("The transaction has no ID.");
      return;
    }
    setBusy(item.id);
    setError(null);
    try {
      await api.delete(`/api/v1/documents/${documentId}/transactions/${item.id}`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete transaction");
    } finally {
      setBusy(null);
    }
  }

  async function restoreItem(documentId: string, item: DocumentItem) {
    if (!item?.id) {
      setError("The transaction has no ID.");
      return;
    }
    setBusy(item.id);
    setError(null);
    try {
      await api.post(`/api/v1/documents/${documentId}/transactions/${item.id}/restore`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to restore transaction");
    } finally {
      setBusy(null);
    }
  }

  function toggleSelected(documentId: string, transactionId: string, checked: boolean) {
    setSelectedByDocument((current) => {
      const ids = current[documentId] ?? [];
      return {
        ...current,
        [documentId]: checked
          ? [...new Set([...ids, transactionId])]
          : ids.filter((id) => id !== transactionId),
      };
    });
  }

  async function mergeSelected(documentId: string) {
    const selectedIds = selectedByDocument[documentId] ?? [];
    if (selectedIds.length < 2) return;
    setBusy(`${documentId}-merge`);
    setError(null);
    setNotice(null);
    try {
      await api.post("/api/v1/merges", {
        kind: "transaction",
        primary_id: selectedIds[0],
        member_ids: selectedIds.slice(1),
        combine_quantities: false,
      });
      setNotice("Rows merged. The first selected row remains primary; use Duplicates → Merge history to undo.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to merge transactions");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Documents"
        subtitle="Each uploaded file has its own document card and transaction rows. Files are kept separate even when they contain similar items."
        actions={<Button onClick={() => void load()} disabled={busy !== null}>Refresh</Button>}
      />
      {error ? <div className="mb-4"><ErrorBox message={error} /></div> : null}
      {notice ? <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div> : null}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm">
        <div className="text-sm text-slate-600">{documents?.length ?? 0} document group(s) loaded</div>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={showDeletedDocuments} onChange={(event) => { const nextValue = event.target.checked; setShowDeletedDocuments(nextValue); void load(showDeletedRows, nextValue); }} />
            Show deleted documents
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={showDeletedRows} onChange={(event) => { const nextValue = event.target.checked; setShowDeletedRows(nextValue); void load(nextValue); }} />
            Show deleted transaction rows
          </label>
        </div>
      </div>

      {initialLoading ? <div aria-label="Loading documents" className="space-y-4">{[0, 1, 2].map((row) => <div key={row} className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"><div className="h-5 w-1/3 rounded bg-slate-100" /><div className="mt-6 h-24 rounded-xl bg-slate-100" /></div>)}</div> : (documents?.length ?? 0) === 0 ? <Empty>No documents yet. Upload files first.</Empty> : (
        <div className="space-y-6">
          {(documents ?? []).map((doc, index) => {
            if (!doc) return null;
            const selectedIds = selectedByDocument[doc?.id ?? String(index)] ?? [];
            return (
              <DocumentGroupCard
                key={doc?.id ?? index}
                document={doc}
                selectedIds={selectedIds}
                busy={busy}
                onReprocess={(id) => void actOnDocument(id, "reprocess")}
                onDeleteDocument={(id) => void actOnDocument(id, "delete")}
                onResolveDuplicate={(id, action) => void resolveDuplicate(id, action)}
                onMergeSelected={(id) => void mergeSelected(id)}
                onClearSelection={(id) => setSelectedByDocument((current) => ({ ...current, [id]: [] }))}
                onToggleSelected={toggleSelected}
                onSaveItem={(id, transactionId, draft) => void saveItem(id, transactionId, draft)}
                onReviewItem={(id, row) => void updateReview(id, row)}
                onDeleteItem={(id, row) => void deleteItem(id, row)}
                onRestoreItem={(id, row) => void restoreItem(id, row)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
