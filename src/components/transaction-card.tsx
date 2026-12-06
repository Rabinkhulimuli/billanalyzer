"use client";

import { useState } from "react";
import { Badge, Button, Input, statusTone } from "@/components/ui";
import type { DocumentItem } from "@/lib/types";

export type TransactionDraft = {
  item_name: string;
  quantity: string;
  unit_price: string;
  line_total: string;
};

type Props = {
  item: DocumentItem;
  busy?: boolean;
  documentLabel?: string;
  documentHref?: string;
  documentDeleted?: boolean;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: (id: string, selected: boolean) => void;
  onSave?: (id: string, draft: TransactionDraft) => void;
  onReview?: (item: DocumentItem) => void;
  onDelete?: (item: DocumentItem) => void;
  onRestore?: (item: DocumentItem) => void;
};

export function TransactionCard({
  item,
  busy = false,
  documentLabel,
  documentHref,
  documentDeleted = false,
  selectable = false,
  selected = false,
  onSelect,
  onSave,
  onReview,
  onDelete,
  onRestore,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<TransactionDraft>({
    item_name: item?.item_name ?? "",
    quantity: item?.quantity ?? "",
    unit_price: item?.unit_price ?? "",
    line_total: item?.line_total ?? "",
  });
  const deleted = item?.deleted_at != null;
  const merged = item?.status === "merged";
  const editable = !documentDeleted && !deleted && !merged && Boolean(item?.is_current);

  function startEditing() {
    setDraft({
      item_name: item?.item_name ?? "",
      quantity: item?.quantity ?? "",
      unit_price: item?.unit_price ?? "",
      line_total: item?.line_total ?? "",
    });
    setEditing(true);
  }

  function save() {
    if (!draft.item_name.trim() || !onSave || !item?.id) return;
    onSave(item.id, draft);
    setEditing(false);
  }

  return (
    <article className={`rounded-xl border p-4 ${deleted ? "border-slate-200 bg-slate-50 opacity-80" : "border-slate-200 bg-white"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {documentLabel ? (
            <div className="mb-1 truncate text-xs text-slate-500">
              {documentHref ? <a className="hover:underline" href={documentHref}>{documentLabel}</a> : documentLabel}
            </div>
          ) : null}
          {editing ? (
            <Input
              aria-label="Item name"
              value={draft.item_name}
              onChange={(event) => setDraft({ ...draft, item_name: event.target.value })}
            />
          ) : (
            <h4 className="break-words font-semibold text-slate-900">
              {item?.item_name || item?.normalized_name || "Unnamed item"}
            </h4>
          )}
          {item?.external_ref ? <div className="mt-1 text-xs text-slate-500">Ref: {item.external_ref}</div> : null}
        </div>
        {selectable && editable ? (
          <input
            type="checkbox"
            aria-label={`Select ${item?.item_name || "transaction"} for merge`}
            checked={selected}
            onChange={(event) => item?.id && onSelect?.(item.id, event.target.checked)}
            className="mt-1 h-4 w-4 shrink-0"
          />
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Badge tone={statusTone(item?.status ?? "unknown")}>{item?.status}</Badge>
        {deleted ? <Badge tone="slate">deleted</Badge> : null}
        {item?.needs_review ? <Badge tone="amber">review needed</Badge> : <Badge tone="green">reviewed</Badge>}
        {item?.dup_status && item.dup_status !== "unique" ? <Badge tone={statusTone(item.dup_status)}>{item.dup_status}</Badge> : null}
        {merged && item?.merged_into_id ? <span className="self-center text-xs text-slate-500">Into {item.merged_into_id.slice(0, 8)}</span> : null}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <div className="text-xs text-slate-500">Quantity</div>
          {editing ? (
            <Input type="number" step="any" value={draft.quantity} onChange={(event) => setDraft({ ...draft, quantity: event.target.value })} />
          ) : <div className="font-medium">{item?.quantity ?? "-"}</div>}
        </div>
        <div>
          <div className="text-xs text-slate-500">Unit price</div>
          {editing ? (
            <Input type="number" step="any" value={draft.unit_price} onChange={(event) => setDraft({ ...draft, unit_price: event.target.value })} />
          ) : <div className="font-medium">{item?.unit_price ?? "-"}</div>}
        </div>
        <div>
          <div className="text-xs text-slate-500">Line total</div>
          {editing ? (
            <Input type="number" step="any" value={draft.line_total} onChange={(event) => setDraft({ ...draft, line_total: event.target.value })} />
          ) : <div className="font-semibold">{item?.line_total ?? "-"} {item?.currency ?? ""}</div>}
        </div>
        <div>
          <div className="text-xs text-slate-500">Direction</div>
          <div className="font-medium">{item?.direction}</div>
        </div>
      </div>
      <div className="mt-3 text-xs text-slate-500">
        Line {item?.line_no ?? "—"} · Date {item?.txn_date ?? "unknown"} · {item?.currency ?? ""}
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
        {editing ? (
          <>
            <Button tone="primary" disabled={busy || !draft.item_name.trim()} onClick={save}>Save</Button>
            <Button disabled={busy} onClick={() => setEditing(false)}>Cancel</Button>
          </>
        ) : (
          <>
            {onSave && editable ? <Button disabled={busy} onClick={startEditing}>Edit</Button> : null}
            {onReview && editable ? (
              <Button disabled={busy || !item?.id} onClick={() => item?.id && onReview(item)}>
                {item?.needs_review ? "Mark reviewed" : "Needs review"}
              </Button>
            ) : null}
            {onDelete && editable ? <Button tone="danger" disabled={busy || !item?.id} onClick={() => item?.id && onDelete(item)}>Delete row</Button> : null}
            {onRestore && deleted && !documentDeleted ? <Button tone="primary" disabled={busy || !item?.id} onClick={() => item?.id && onRestore(item)}>Restore</Button> : null}
            {merged ? <span className="self-center text-xs text-slate-500">Undo this merge from Duplicates → Merge history.</span> : null}
          </>
        )}
      </div>
    </article>
  );
}
