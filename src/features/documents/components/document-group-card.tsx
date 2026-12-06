"use client";

import { TransactionCard, type TransactionDraft } from "@/components/transaction-card";
import Link from "next/link";
import { Badge, Button, Card, Empty, statusTone } from "@/components/ui";
import type { DocumentDetail, DocumentItem } from "@/lib/types";

type Props = {
  document: DocumentDetail;
  selectedIds: string[];
  busy: string | null;
  onReprocess: (documentId: string) => void;
  onDeleteDocument: (documentId: string) => void;
  onResolveDuplicate: (documentId: string, action: "replace" | "keep_both") => void;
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
  onResolveDuplicate,
  onMergeSelected,
  onClearSelection,
  onToggleSelected,
  onSaveItem,
  onReviewItem,
  onDeleteItem,
  onRestoreItem,
}: Props) {
  return (
    <section id={`document-${doc?.id ?? ""}`} className="scroll-mt-6">
      <Card>
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="break-all text-lg font-semibold text-slate-900">{doc?.original_filename}</h2>
              <Badge tone={statusTone(doc?.status ?? "unknown")}>{doc?.status}</Badge>
              {doc?.deleted_at ? <Badge tone="slate">deleted</Badge> : null}
            </div>
            <div className="mt-2 break-all font-mono text-xs text-slate-500">Document ID: {doc?.id}</div>
            <div className="mt-1 text-xs text-slate-500">
              {doc?.uploaded_at ? `Uploaded ${new Date(doc.uploaded_at).toLocaleString()}` : "Upload date unknown"}
              {doc?.batch_id ? ` · Batch ${doc.batch_id}` : ""}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {doc?.duplicate_of_document_id && !doc?.deleted_at ? (
              <div className="w-full rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 sm:min-w-[24rem]">
                <div className="font-semibold">Possible repeat bill detected</div>
                <p className="mt-1 text-amber-800">This file matches another document by vendor and reference. Choose how to keep your records.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button tone="primary" disabled={busy !== null || !doc?.id} onClick={() => doc?.id && onResolveDuplicate(doc.id, "replace")}>
                    {busy === `${doc?.id}-duplicate` ? "Resolving…" : "Replace earlier bill"}
                  </Button>
                  <Button disabled={busy !== null || !doc?.id} onClick={() => doc?.id && onResolveDuplicate(doc.id, "keep_both")}>Keep both</Button>
                </div>
                <Link className="mt-2 inline-block font-mono text-xs text-amber-800 underline decoration-amber-300 underline-offset-2" href={`/documents?document_id=${doc.duplicate_of_document_id}`}>Open matched document · {doc.duplicate_of_document_id.slice(0, 8)}</Link>
              </div>
            ) : null}
            {!doc?.deleted_at ? <>
              <Button disabled={busy !== null || !doc?.id} onClick={() => doc?.id && onReprocess(doc.id)}>
                {busy === `${doc?.id}-reprocess` ? "Queueing…" : "Reprocess"}
              </Button>
              <Button tone="danger" disabled={busy !== null || !doc?.id} onClick={() => doc?.id && onDeleteDocument(doc.id)}>Delete document</Button>
            </> : null}
          </div>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Vendor", doc?.vendor ?? "-"],
            ["Document date", doc?.document_date ?? "-"],
            ["Document total", doc?.document_total ?? "-"],
            ["Reference", doc?.external_ref ?? "-"],
            ["MIME type", doc?.mime_type ?? "-"],
            ["File size", doc?.size_bytes != null ? `${(doc.size_bytes / 1024).toFixed(1)} KB` : "-"],
            ["Currency / item totals", [...new Set((doc?.transactions ?? []).map((item) => item?.currency).filter(Boolean))].join(", ") || "-"],
            ["Error", doc?.error ?? "-"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg bg-slate-50 p-3 text-sm">
              <div className="text-xs text-slate-500">{label}</div>
              <div className="break-all font-medium text-slate-800">{value}</div>
            </div>
          ))}
        </div>

        {doc?.deleted_at ? <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">This document is in deleted records and is shown read-only.</div> : null}

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-800">
            Items in this file <span className="font-normal text-slate-500">({doc?.transactions?.length ?? 0})</span>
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
        {(doc?.transactions?.length ?? 0) === 0 ? (
          <Empty>No transaction rows have been extracted from this file.</Empty>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {(doc?.transactions ?? []).map((item, index) => item ? (
              <TransactionCard
                key={item?.id ?? index}
                item={item}
                documentDeleted={doc?.deleted_at != null}
                busy={busy !== null}
                selectable
                selected={selectedIds.includes(item?.id ?? "")}
                onSelect={(id, checked) => doc?.id && onToggleSelected(doc.id, id, checked)}
                onSave={(id, draft) => doc?.id && onSaveItem(doc.id, id, draft)}
                onReview={(row) => doc?.id && onReviewItem(doc.id, row)}
                onDelete={(row) => doc?.id && onDeleteItem(doc.id, row)}
                onRestore={(row) => doc?.id && onRestoreItem(doc.id, row)}
              />
            ) : null)}
          </div>
        )}
      </Card>
    </section>
  );
}
