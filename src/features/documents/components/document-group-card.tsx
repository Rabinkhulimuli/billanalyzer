"use client";

import { TransactionCard, type TransactionDraft } from "@/components/transaction-card";
import { Badge, Button, Card, Empty, statusTone } from "@/components/ui";
import type { DocumentDetail, DocumentItem } from "@/lib/types";

type Props = {
  document: DocumentDetail;
  selectedIds: string[];
  busy: string | null;
  onReprocess: (documentId: string) => void;
  onDeleteDocument: (documentId: string) => void;
  onMergeSelected: (documentId: string) => void;
  onClearSelection: (documentId: string) => void;
  onToggleSelected: (documentId: string, transactionId: string, checked: boolean) => void;
  onSaveItem: (documentId: string, transactionId: string, draft: TransactionDraft) => void;
  onReviewItem: (documentId: string, item: DocumentItem) => void;
  onDeleteItem: (documentId: string, item: DocumentItem) => void;
  onRestoreItem: (documentId: string, item: DocumentItem) => void;
};

export function DocumentGroupCard({
  document: doc,
  selectedIds,
  busy,
  onReprocess,
  onDeleteDocument,
  onMergeSelected,
  onClearSelection,
  onToggleSelected,
  onSaveItem,
  onReviewItem,
  onDeleteItem,
  onRestoreItem,
}: Props) {
  return (
    <section id={`document-${doc.id}`} className="scroll-mt-6">
      <Card>
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="break-all text-lg font-semibold text-slate-900">{doc.original_filename}</h2>
              <Badge tone={statusTone(doc.status)}>{doc.status}</Badge>
            </div>
            <div className="mt-2 break-all font-mono text-xs text-slate-500">Document ID: {doc.id}</div>
            <div className="mt-1 text-xs text-slate-500">
              Uploaded {new Date(doc.uploaded_at).toLocaleString()}
              {doc.batch_id ? ` · Batch ${doc.batch_id}` : ""}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy !== null} onClick={() => onReprocess(doc.id)}>
              {busy === `${doc.id}-reprocess` ? "Queueing…" : "Reprocess"}
            </Button>
            <Button tone="danger" disabled={busy !== null} onClick={() => onDeleteDocument(doc.id)}>Delete document</Button>
          </div>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Vendor", doc.vendor ?? "-"],
            ["Document date", doc.document_date ?? "-"],
            ["Document total", doc.document_total ?? "-"],
            ["Reference", doc.external_ref ?? "-"],
            ["MIME type", doc.mime_type],
            ["File size", `${(doc.size_bytes / 1024).toFixed(1)} KB`],
            ["Currency / item totals", [...new Set(doc.transactions.map((item) => item.currency))].join(", ") || "-"],
            ["Error", doc.error ?? "-"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg bg-slate-50 p-3 text-sm">
              <div className="text-xs text-slate-500">{label}</div>
              <div className="break-all font-medium text-slate-800">{value}</div>
            </div>
          ))}
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-800">
            Items in this file <span className="font-normal text-slate-500">({doc.transactions.length})</span>
          </h3>
          {selectedIds.length > 1 ? (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-slate-600">{selectedIds.length} selected; first row is primary.</span>
              <Button tone="primary" disabled={busy !== null} onClick={() => onMergeSelected(doc.id)}>
                {busy === `${doc.id}-merge` ? "Merging…" : "Merge selected rows"}
              </Button>
              <Button disabled={busy !== null} onClick={() => onClearSelection(doc.id)}>Clear</Button>
            </div>
          ) : null}
        </div>
        {doc.transactions.length === 0 ? (
          <Empty>No transaction rows have been extracted from this file.</Empty>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {doc.transactions.map((item) => (
              <TransactionCard
                key={item.id}
                item={item}
                busy={busy !== null}
                selectable
                selected={selectedIds.includes(item.id)}
                onSelect={(id, checked) => onToggleSelected(doc.id, id, checked)}
                onSave={(id, draft) => onSaveItem(doc.id, id, draft)}
                onReview={(row) => onReviewItem(doc.id, row)}
                onDelete={(row) => onDeleteItem(doc.id, row)}
                onRestore={(row) => onRestoreItem(doc.id, row)}
              />
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}
