"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { ApiResponse, DocumentItem, Item, ItemDetail, ItemTransaction } from "@/lib/types";
import { TransactionCard } from "@/components/transaction-card";
import { Button, Card, Empty, ErrorBox, Input, PageHeader } from "@/components/ui";

export default function ItemsFeaturePage() {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState<ItemDetail | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showDeleted, setShowDeleted] = useState(false);
  const [listView, setListView] = useState<"cards" | "table">("cards");
  const [alias, setAlias] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function load(query = q) {
    try {
      const res = await api.get<ApiResponse<Item[]>>(`/api/v1/items?q=${encodeURIComponent(query)}&page=1&page_size=100`);
      if (!res?.data) throw new Error("Items response is missing data");
      setItems(res.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load items");
    }
  }

  async function open(id: string, includeDeleted = showDeleted) {
    setError(null);
    try {
      const suffix = includeDeleted ? "?include_deleted=true" : "";
      const res = await api.get<ApiResponse<ItemDetail>>(`/api/v1/items/${id}${suffix}`);
      if (!res?.data) throw new Error("Item detail response is missing data");
      setSelected(res.data);
      setSelectedIds([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load item detail");
    }
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const itemsResponse = await api.get<ApiResponse<Item[]>>("/api/v1/items?q=&page=1&page_size=100");
        if (!itemsResponse?.data) throw new Error("Items response is missing data");
        if (!cancelled) setItems(itemsResponse.data);
        const itemId = new URLSearchParams(window.location.search).get("item_id");
        if (itemId) {
          const detail = await api.get<ApiResponse<ItemDetail>>(`/api/v1/items/${itemId}`);
          if (!detail?.data) throw new Error("Item detail response is missing data");
          if (!cancelled) setSelected(detail.data);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load items");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  async function addAlias() {
    if (!selected?.id || !alias.trim()) return;
    setBusy("alias");
    setError(null);
    try {
      await api.post(`/api/v1/items/${selected.id}/aliases`, { alias: alias.trim() });
      setAlias("");
      await open(selected.id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to add alias");
    } finally {
      setBusy(null);
    }
  }

  async function removeAlias(aliasId: string) {
    if (!selected?.id) return;
    setBusy(aliasId);
    setError(null);
    try {
      await api.delete(`/api/v1/items/${selected.id}/aliases/${aliasId}`);
      await open(selected.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to remove alias");
    } finally {
      setBusy(null);
    }
  }

  async function updateReview(item: DocumentItem) {
    if (!item?.id || !("document_id" in item) || typeof item.document_id !== "string") {
      setError("The transaction has no source document.");
      return;
    }
    setBusy(item.id);
    setError(null);
    try {
      await api.patch(`/api/v1/documents/${item.document_id}/transactions/${item.id}/review`, {
        needs_review: !item?.needs_review,
      });
      if (selected) await open(selected.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update review status");
    } finally {
      setBusy(null);
    }
  }

  async function deleteItem(item: DocumentItem) {
    if (!item?.id || !("document_id" in item) || typeof item.document_id !== "string") {
      setError("The transaction has no source document.");
      return;
    }
    setBusy(item.id);
    setError(null);
    try {
      await api.delete(`/api/v1/documents/${item.document_id}/transactions/${item.id}`);
      if (selected) await open(selected.id, showDeleted);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete transaction");
    } finally {
      setBusy(null);
    }
  }

  async function restoreItem(item: DocumentItem) {
    if (!item?.id || !("document_id" in item) || typeof item.document_id !== "string") {
      setError("The transaction has no source document.");
      return;
    }
    setBusy(item.id);
    setError(null);
    try {
      await api.post(`/api/v1/documents/${item.document_id}/transactions/${item.id}/restore`);
      if (selected) await open(selected.id, showDeleted);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to restore transaction");
    } finally {
      setBusy(null);
    }
  }

  function toggleSelected(id: string, checked: boolean) {
    setSelectedIds((ids) => checked ? [...new Set([...ids, id])] : ids.filter((value) => value !== id));
  }

  async function mergeSelected() {
    if (selectedIds.length < 2) return;
    setBusy("merge");
    setError(null);
    setNotice(null);
    try {
      await api.post("/api/v1/merges", {
        kind: "transaction",
        primary_id: selectedIds[0],
        member_ids: selectedIds.slice(1),
        combine_quantities: false,
      });
      setNotice("Rows merged across source documents. The first selected row is primary; undo the operation from Duplicates → Merge history.");
      if (selected) await open(selected.id, showDeleted);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to merge transactions");
    } finally {
      setBusy(null);
    }
  }

  const groupedTransactions = (selected?.transactions ?? []).reduce<Record<string, ItemTransaction[]>>(
    (groups, transaction) => {
      const documentId = transaction?.document_id;
      if (documentId) (groups[documentId] ??= []).push(transaction);
      return groups;
    },
    {},
  );

  return (
    <div>
      <PageHeader
        title="Items"
        subtitle="Canonical item cards combine matching rows across source documents. Select transaction cards to merge duplicates across uploads."
      />
      {error ? <div className="mb-4"><ErrorBox message={error} /></div> : null}
      {notice ? <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div> : null}
      <div className="grid gap-6 xl:grid-cols-[1fr_2fr]">
        <Card title="Canonical items">
          <div className="mb-4 flex gap-2">
            <Input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search name or alias" />
            <Button onClick={() => void load()} disabled={busy !== null}>Search</Button>
          </div>
          <div className="mb-3 flex justify-end">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1" role="group" aria-label="Choose item list view">
              <button type="button" onClick={() => setListView("cards")} aria-pressed={listView === "cards"} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${listView === "cards" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>Cards</button>
              <button type="button" onClick={() => setListView("table")} aria-pressed={listView === "table"} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${listView === "table" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>Table</button>
            </div>
          </div>
          {(items?.length ?? 0) === 0 ? <Empty>No items found.</Empty> : (
            listView === "cards" ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">{(items ?? []).map((item, index) => item ? (
              <button key={item?.id ?? index} type="button" disabled={!item?.id} onClick={() => item?.id && void open(item.id)} className={`rounded-xl border p-4 text-left transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md ${selected?.id === item?.id ? "border-indigo-300 bg-indigo-50/60 ring-1 ring-indigo-100" : "border-slate-200 bg-white"}`}>
                <div className="font-semibold text-slate-900">{item?.canonical_name}</div><div className="mt-1 break-all font-mono text-xs text-slate-500">{item?.normalized_name}</div><div className="mt-3 text-xs text-slate-600">Unit: {item?.unit_token ?? "unspecified"}</div>
              </button>
            ) : null)}</div> : <div className="overflow-auto rounded-xl border border-slate-200"><table className="w-full min-w-[460px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2">Canonical item</th><th className="px-3 py-2">Normalized name</th><th className="px-3 py-2">Unit</th></tr></thead><tbody>{(items ?? []).map((item, index) => item ? <tr key={item?.id ?? index} className={`border-t border-slate-100 transition hover:bg-indigo-50/50 ${selected?.id === item?.id ? "bg-indigo-50/70" : ""}`}><td className="px-3 py-3 font-semibold text-slate-900"><button type="button" className="text-left hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-500" onClick={() => item?.id && void open(item.id)}>{item?.canonical_name}</button></td><td className="px-3 py-3 font-mono text-xs text-slate-500">{item?.normalized_name}</td><td className="px-3 py-3 text-slate-600">{item?.unit_token ?? "Unspecified"}</td></tr> : null)}</tbody></table></div>
          )}
        </Card>

        <div className="space-y-6">
          <Card title={selected?.canonical_name ?? "Canonical item detail"}>
            {!selected ? <Empty>Select an item card.</Empty> : (
              <>
                <div className="mb-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg bg-slate-50 p-3 text-sm">
                    <div className="text-xs text-slate-500">Normalized</div>
                    <div className="break-all font-mono text-xs">{selected?.normalized_name}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 text-sm">
                    <div className="text-xs text-slate-500">Unit</div>
                    <div className="font-medium">{selected?.unit_token ?? "-"}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 text-sm">
                    <div className="text-xs text-slate-500">Source rows</div>
                    <div className="font-medium">{selected?.transactions?.length ?? 0}</div>
                  </div>
                </div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">Rows grouped by document</h3>
                  <label className="flex items-center gap-2 text-sm text-slate-600">
                    <input
                      type="checkbox"
                      checked={showDeleted}
                      onChange={(event) => {
                        setShowDeleted(event.target.checked);
                        if (selected?.id) void open(selected.id, event.target.checked);
                      }}
                    />
                    Show deleted rows
                  </label>
                </div>
                {selectedIds.length > 1 ? (
                  <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 p-3 text-sm">
                    <span>{selectedIds.length} selected across documents; the first selected row is primary.</span>
                    <Button tone="primary" disabled={busy !== null} onClick={() => void mergeSelected()}>
                      {busy === "merge" ? "Merging…" : "Merge selected rows"}
                    </Button>
                    <Button disabled={busy !== null} onClick={() => setSelectedIds([])}>Clear</Button>
                  </div>
                ) : null}
                {(selected?.transactions?.length ?? 0) === 0 ? <Empty>No current source rows for this item.</Empty> : (
                  <div className="space-y-6">
                    {Object.entries(groupedTransactions).map(([documentId, transactions]) => {
                      const first = transactions[0];
                      if (!first) return null;
                      return (
                        <section key={documentId}>
                          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2">
                            <a className="font-medium text-slate-800 hover:underline" href={`/documents?document_id=${documentId}`}>
                              {first.document_filename}
                            </a>
                            <span className="text-xs text-slate-500">
                              {first.batch_id ? `Batch ${first.batch_id.slice(0, 8)}` : "Unbatched"} · {new Date(first.document_uploaded_at).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                            {transactions.map((transaction) => (
                              <TransactionCard
                                key={transaction.id}
                                item={transaction}
                                busy={busy !== null}
                                selectable
                                selected={selectedIds.includes(transaction.id)}
                                onSelect={toggleSelected}
                                onReview={updateReview}
                                onDelete={deleteItem}
                                onRestore={restoreItem}
                              />
                            ))}
                          </div>
                        </section>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </Card>

          <Card title="Aliases">
            {!selected ? <Empty>Select an item to edit its aliases.</Empty> : (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input value={alias} onChange={(event) => setAlias(event.target.value)} placeholder="Add alias (e.g. Coke 500 ML)" />
                  <Button tone="primary" onClick={() => void addAlias()} disabled={busy !== null}>Add</Button>
                </div>
                {(selected?.aliases?.length ?? 0) === 0 ? <div className="text-sm text-slate-500">No aliases.</div> : (
                  <ul className="space-y-2">
                    {(selected?.aliases ?? []).map((itemAlias, index) => itemAlias ? (
                      <li key={itemAlias?.id ?? index} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
                        <span className="font-mono text-xs">{itemAlias?.alias_normalized}</span>
                        <Button tone="danger" onClick={() => itemAlias?.id && void removeAlias(itemAlias.id)} disabled={busy !== null}>Remove</Button>
                      </li>
                    ) : null)}
                  </ul>
                )}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
