export type ApiError = {
  code: string;
  message: string;
  details?: unknown;
  request_id?: string | null;
};

export type ApiResponse<T> = {
  data: T;
  meta: Record<string, unknown>;
};

export type Settings = {
  user_id: string;
  email: string;
  auto_merge_exact: boolean;
  auth_enabled: boolean;
};

export type AuthUser = {
  id: string;
  email: string;
  auto_merge_exact: boolean;
};

export type Document = {
  id: string;
  batch_id: string | null;
  original_filename: string;
  mime_type: string;
  size_bytes: number;
  sha256: string;
  status: string;
  error: string | null;
  document_date: string | null;
  document_total: string | null;
  vendor: string | null;
  external_ref: string | null;
  duplicate_of_document_id: string | null;
  uploaded_at: string;
  processed_at: string | null;
  deleted_at: string | null;
};

export type DocumentItem = {
  id: string;
  line_no: number;
  item_name: string;
  normalized_name: string;
  status: string;
  merged_into_id: string | null;
  dup_status: string;
  txn_date: string | null;
  quantity: string | null;
  unit_price: string | null;
  line_total: string | null;
  currency: string;
  direction: string;
  external_ref: string | null;
  needs_review: boolean;
  deleted_at: string | null;
  is_current: boolean;
};

export type DocumentDetail = Document & { transactions: DocumentItem[] };

export type UploadItem = {
  batch_item_id: string;
  original_filename: string;
  status: string;
  document_id: string | null;
  duplicate_of_document_id: string | null;
  sha256: string | null;
  size_bytes: number | null;
  error: string | null;
};

export type UploadBatch = {
  id?: string;
  batch_id?: string;
  status: string;
  file_count?: number;
  total_files?: number;
  created_at: string;
  finished_at: string | null;
  items?: UploadItem[];
};

export type DuplicateCandidate = {
  id: string;
  kind: string;
  primary_ref: string;
  duplicate_ref: string;
  primary_id: string | null;
  duplicate_id: string | null;
  score: number;
  status: string;
  details: Record<string, unknown>;
  created_at: string;
  resolved_at: string | null;
};

export type DuplicateDocumentSource = {
  id: string;
  batch_id: string | null;
  original_filename: string;
  status: string;
  uploaded_at: string;
};

export type DuplicateTransactionSource = DocumentItem & {
  document_id: string;
  document_name: string;
  batch_id: string | null;
  document_uploaded_at: string;
};

export type DuplicateSourceRecords = {
  documents: DuplicateDocumentSource[];
  transactions: DuplicateTransactionSource[];
};

export type MergeSuggestion = {
  id: string;
  batch_id: string | null;
  kind: string;
  member_ids: string[];
  proposed_primary_id: string | null;
  score: number;
  reasons: unknown[];
  status: string;
  created_at: string;
  resolved_at: string | null;
};

export type MergePreview = {
  suggestion: MergeSuggestion;
  kind: string;
  primary: Record<string, unknown> | null;
  members: Record<string, unknown>[];
  conflicts: Record<string, unknown[]>;
};

export type MergeOperation = {
  id: string;
  suggestion_id: string | null;
  kind: string;
  primary_id: string;
  member_ids: string[];
  field_overrides: Record<string, unknown> | null;
  combine_quantities: boolean;
  applied_at: string;
  undone_at: string | null;
};

export type Item = {
  id: string;
  canonical_name: string;
  normalized_name: string;
  unit_token: string | null;
  created_at: string;
};

export type ItemAlias = {
  id: string;
  alias_normalized: string;
  item_id: string;
  created_at: string;
};

export type ItemTransaction = DocumentItem & {
  item_id: string | null;
  document_id: string;
  batch_id: string | null;
  document_filename: string;
  document_status: string;
  document_uploaded_at: string;
};

export type ItemDetail = Item & { aliases: ItemAlias[]; transactions: ItemTransaction[] };

export type PeriodRow = {
  period_start: string;
  period_start_bs: string | null;
  currency: string;
  count: number;
  quantity_total: string;
  amount_total: string;
  debit_total: string;
  credit_total: string;
  net_total: string;
};

export type PeriodTotals = {
  currency: string;
  count: number;
  quantity_total: string;
  amount_total: string;
  debit_total: string;
  credit_total: string;
  net_total: string;
};

export type TotalsRow = {
  currency: string;
  count: number;
  quantity_total: string;
  debit_total: string;
  credit_total: string;
  net_total: string;
};

export type MonthlyReport = { granularity: string; rows: PeriodRow[]; totals: PeriodTotals[]; undated: TotalsRow[] };
export type ItemReportRow = TotalsRow & { item_id: string | null; name: string; normalized_name: string; unit_token: string | null; source_currencies: string[] };
export type ItemReport = { rows: ItemReportRow[]; undated: TotalsRow[]; display_currency: string | null; exchange_rate_provider: string | null };
export type LedgerRow = {
  id: string;
  txn_date: string;
  txn_date_bs: string | null;
  document_id: string;
  item_name: string;
  normalized_name: string;
  direction: string;
  quantity: string | null;
  unit_price: string | null;
  line_total: string | null;
  debit_amount: string;
  credit_amount: string;
  net_amount: string;
  balance: string;
  currency: string;
  needs_review: boolean;
  dup_status: string;
};
export type LedgerReport = { rows: LedgerRow[]; totals: TotalsRow[]; undated: TotalsRow[] };

export type UploadDocumentSummary = {
  document_id: string;
  original_filename: string;
  status: string;
  uploaded_at: string;
  document_date: string | null;
  document_total: string | null;
  vendor: string | null;
  external_ref: string | null;
  deleted_at: string | null;
  transaction_count: number;
  items: UploadDocumentItem[];
  row_totals: TotalsRow[];
};

export type UploadDocumentItem = {
  line_no: number;
  item_name: string;
  normalized_name: string;
  quantity: string | null;
  unit_price: string | null;
  line_total: string | null;
  currency: string;
  direction: string;
};

export type UploadFileReport = {
  batch_item_id: string;
  original_filename: string;
  status: string;
  size_bytes: number | null;
  sha256: string | null;
  error: string | null;
  duplicate_of_document_id: string | null;
  document: UploadDocumentSummary | null;
};

export type UploadBatchReport = {
  batch_id: string;
  status: string;
  file_count: number;
  created_at: string;
  finished_at: string | null;
  transaction_count: number;
  row_totals: TotalsRow[];
  files: UploadFileReport[];
};

export type UploadReport = {
  batches: UploadBatchReport[];
  unbatched_documents: UploadDocumentSummary[];
  document_count: number;
  transaction_count: number;
  totals: TotalsRow[];
};

export type PaginationMeta = {
  pagination: { page: number; page_size: number; total: number; pages: number; has_next: boolean; has_prev: boolean };
};
