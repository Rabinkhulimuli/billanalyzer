"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { ApiResponse, ItemReport, LedgerReport, MonthlyReport, PaginationMeta, UploadDocumentSummary, UploadReport } from "@/lib/types";
import { Badge, Button, Card, Empty, ErrorBox, Input, PageHeader, Select, statusTone } from "@/components/ui";

type Tab = "monthly" | "yearly" | "items" | "ledger" | "uploads";

export default function ReportsFeaturePage() {
  const [tab, setTab] = useState<Tab>("monthly");
  const [year, setYear] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [currency, setCurrency] = useState("");
  const [direction, setDirection] = useState("");
  const [includeDuplicates, setIncludeDuplicates] = useState(false);
  const [includeMerged, setIncludeMerged] = useState(false);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [monthly, setMonthly] = useState<MonthlyReport | null>(null);
  const [yearly, setYearly] = useState<MonthlyReport | null>(null);
  const [items, setItems] = useState<ItemReport | null>(null);
  const [ledger, setLedger] = useState<LedgerReport | null>(null);
  const [ledgerMeta, setLedgerMeta] = useState<PaginationMeta["pagination"] | null>(null);
  const [uploads, setUploads] = useState<UploadReport | null>(null);
  const [uploadMeta, setUploadMeta] = useState<PaginationMeta["pagination"] | null>(null);

  function qs(extra?: Record<string, string>) {
    const p = new URLSearchParams();
    if (year && (tab === "monthly" || tab === "yearly")) p.set("year", year);
    if (dateFrom) p.set("date_from", dateFrom);
    if (dateTo) p.set("date_to", dateTo);
    if (currency) p.set("currency", currency);
    if (direction) p.set("direction", direction);
    if (includeDuplicates) p.set("include_duplicates", "true");
    if (includeMerged) p.set("include_merged", "true");
    for (const [k, v] of Object.entries(extra ?? {})) p.set(k, v);
    const s = p.toString();
    return s ? `?${s}` : "";
  }

  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (tab === "monthly") {
          const res = await api.get<ApiResponse<MonthlyReport>>(`/api/v1/reports/monthly${qs()}`);
          if (!cancelled) setMonthly(res.data);
        } else if (tab === "yearly") {
          const res = await api.get<ApiResponse<MonthlyReport>>(`/api/v1/reports/yearly${qs()}`);
          if (!cancelled) setYearly(res.data);
        } else if (tab === "items") {
          const res = await api.get<ApiResponse<ItemReport>>(`/api/v1/reports/items${qs()}`);
          if (!cancelled) setItems(res.data);
        } else if (tab === "ledger") {
          const res = await api.get<ApiResponse<LedgerReport> & { meta: PaginationMeta }>(`/api/v1/reports/ledger${qs({ page: String(page), page_size: "25" })}`);
          if (!cancelled) { setLedger(res.data); setLedgerMeta(res.meta.pagination); }
        } else {
          const res = await api.get<ApiResponse<UploadReport> & { meta: PaginationMeta }>(`/api/v1/reports/uploads?page=${page}&page_size=25`);
          if (!cancelled) { setUploads(res.data); setUploadMeta(res.meta.pagination); }
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load report");
      }
    })();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, page, refresh]);

  return (
    <div>
      <PageHeader title="Reports" subtitle="Review monthly, item, ledger, and upload-batch totals. Upload reports group each file under its batch and show document-level transaction totals." />
      {error ? <div className="mb-4"><ErrorBox message={error} /></div> : null}

      <Card className="mb-6">
        <div className="flex flex-wrap gap-2">
          {(["monthly", "yearly", "items", "ledger", "uploads"] as Tab[]).map((t) => (
            <Button key={t} tone={tab === t ? "primary" : "secondary"} onClick={() => { setTab(t); setPage(1); }}>{t}</Button>
          ))}
        </div>
        {tab !== "uploads" ? (
          <>
            <div className="mt-4 grid gap-3 md:grid-cols-3 xl:grid-cols-6">
              <div><label className="mb-1 block text-xs text-slate-500">Year</label><Input value={year} onChange={(e) => setYear(e.target.value)} placeholder="2024" /></div>
              <div><label className="mb-1 block text-xs text-slate-500">From</label><Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} /></div>
              <div><label className="mb-1 block text-xs text-slate-500">To</label><Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} /></div>
              <div><label className="mb-1 block text-xs text-slate-500">Currency</label><Input value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="NPR" /></div>
              <div><label className="mb-1 block text-xs text-slate-500">Direction</label>
                <Select value={direction} onChange={(e) => setDirection(e.target.value)}>
                  <option value="">(all)</option>
                  <option value="sold">sold</option>
                  <option value="bought">bought</option>
                  <option value="credit">credit</option>
                  <option value="debit">debit</option>
                </Select>
              </div>
              <div className="flex items-end gap-2">
                <Button tone="primary" onClick={() => { setPage(1); setRefresh((n) => n + 1); }}>Apply</Button>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-700">
              <label className="flex items-center gap-2"><input type="checkbox" checked={includeDuplicates} onChange={(e) => setIncludeDuplicates(e.target.checked)} /> Include duplicates</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={includeMerged} onChange={(e) => setIncludeMerged(e.target.checked)} /> Include merged</label>
            </div>
          </>
        ) : <p className="mt-3 text-sm text-slate-600">Upload totals exclude duplicate uploads, soft-deleted rows/documents, and merged rows. Currency totals are kept separate.</p>}
      </Card>

      {tab === "monthly" && <PeriodTable title="Monthly totals" report={monthly} />}
      {tab === "yearly" && <PeriodTable title="Yearly totals" report={yearly} />}
      {tab === "items" && <ItemsTable report={items} />}
      {tab === "uploads" && <UploadReportView report={uploads} meta={uploadMeta} onPageChange={setPage} />}
      {tab === "ledger" && (
        <Card title="Ledger">
          {!ledger ? <Empty>No ledger data.</Empty> : (
            <>
              <div className="mb-4 grid gap-3 md:grid-cols-3">
                {ledger.totals.map((t) => (
                  <div key={t.currency} className="rounded-lg bg-slate-50 p-3 text-sm">
                    <div className="font-medium">{t.currency} totals</div>
                    <div className="text-slate-600">Debit {t.debit_total} · Credit {t.credit_total} · Net {t.net_total}</div>
                  </div>
                ))}
              </div>
              <div className="overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-slate-500"><tr><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Item</th><th className="py-2 pr-3">Qty</th><th className="py-2 pr-3">Unit price</th><th className="py-2 pr-3">Total</th><th className="py-2 pr-3">Dir</th><th className="py-2 pr-3">Debit</th><th className="py-2 pr-3">Credit</th><th className="py-2 pr-3">Net</th><th className="py-2 pr-3">Balance</th><th className="py-2">Status</th></tr></thead>
                  <tbody>
                    {ledger.rows.map((r) => (
                      <tr key={r.id} className="border-t border-slate-100">
                        <td className="py-2 pr-3"><div>{r.txn_date}</div><div className="text-xs text-slate-500">{r.txn_date_bs ?? ""}</div></td>
                        <td className="py-2 pr-3">{r.item_name || r.normalized_name}</td>
                        <td className="py-2 pr-3">{r.quantity ?? "-"}</td>
                        <td className="py-2 pr-3">{r.unit_price ?? "-"}</td>
                        <td className="py-2 pr-3">{r.line_total ?? "-"}</td>
                        <td className="py-2 pr-3">{r.direction}</td>
                        <td className="py-2 pr-3">{r.debit_amount}</td>
                        <td className="py-2 pr-3">{r.credit_amount}</td>
                        <td className="py-2 pr-3">{r.net_amount}</td>
                        <td className="py-2 pr-3 font-medium">{r.balance}</td>
                        <td className="py-2"><div className="flex gap-1"><Badge tone={statusTone(r.dup_status)}>{r.dup_status}</Badge>{r.needs_review ? <Badge tone="amber">review</Badge> : null}</div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {ledger.undated.length > 0 ? <div className="mt-4 text-sm text-slate-600">Undated: {ledger.undated.map((u) => `${u.currency} count ${u.count} net ${u.net_total}`).join(" | ")}</div> : null}
              <div className="mt-4 flex items-center gap-3 text-sm">
                <Button disabled={!ledgerMeta?.has_prev} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</Button>
                <span className="text-slate-600">Page {ledgerMeta?.page ?? page} / {ledgerMeta?.pages ?? "?"} (total {ledgerMeta?.total ?? 0})</span>
                <Button disabled={!ledgerMeta?.has_next} onClick={() => setPage((p) => p + 1)}>Next</Button>
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );
}

function UploadReportView({
  report,
  meta,
  onPageChange,
}: {
  report: UploadReport | null;
  meta: PaginationMeta["pagination"] | null;
  onPageChange: (page: number) => void;
}) {
  if (!report) return <Card title="Upload batches"><Empty>Loading upload report…</Empty></Card>;

  const chartDocuments = new Map<string, UploadDocumentSummary>();
  for (const batch of report.batches) {
    for (const file of batch.files) {
      if (file.duplicate_of_document_id || !file.document || file.document.deleted_at) continue;
      chartDocuments.set(file.document.document_id, file.document);
    }
  }
  for (const document of report.unbatched_documents) {
    if (!document.deleted_at) chartDocuments.set(document.document_id, document);
  }
  const documentsByCurrency = new Map<string, Array<{
    document: UploadDocumentSummary;
    totals: UploadDocumentSummary["row_totals"][number];
  }>>();
  for (const document of chartDocuments.values()) {
    for (const totals of document.row_totals) {
      const entries = documentsByCurrency.get(totals.currency) ?? [];
      entries.push({ document, totals });
      documentsByCurrency.set(totals.currency, entries);
    }
  }

  function documentRow(document: UploadDocumentSummary) {
    return (
      <div key={document.document_id} className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link className="font-semibold text-slate-950 hover:underline" href={`/documents?document_id=${document.document_id}`}>
              {document.original_filename}
            </Link>
            <div className="mt-1 text-xs leading-5 text-slate-600">
              <span>{document.document_date ?? "Date unknown"}</span>
              <span> · {document.vendor ?? "Vendor unknown"}</span>
              {document.external_ref ? <span> · Reference {document.external_ref}</span> : null}
              <span className="block font-mono text-slate-400">Document ID: {document.document_id}</span>
            </div>
          </div>
          <Badge tone={statusTone(document.deleted_at ? "deleted" : document.status)}>
            {document.deleted_at ? "deleted" : document.status}
          </Badge>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Total stated on document</div>
            <div className="mt-1 font-mono text-lg font-semibold text-slate-950">
              {document.document_total ? formatAmount(document.document_total) : "Not detected"}
            </div>
            <div className="mt-1 text-xs text-slate-500">As extracted from the source file; may differ from item-row calculations.</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Extracted item rows</div>
            <div className="mt-1 text-lg font-semibold text-slate-950">{document.transaction_count}</div>
            <div className="mt-1 text-xs text-slate-500">Rows included in the calculated totals below.</div>
          </div>
        </div>
        {document.row_totals.length ? (
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {document.row_totals.map((totals) => (
              <CurrencyTotalsCard key={totals.currency} totals={totals} title="Calculated item totals" />
            ))}
          </div>
        ) : <div className="mt-3 rounded-lg border border-dashed border-slate-300 p-3 text-sm text-slate-500">No active reportable transaction rows.</div>}
        {document.items.length ? (
          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
              <h3 className="font-semibold text-slate-900">Itemized receipt</h3>
              <p className="mt-0.5 text-xs text-slate-500">Each line shows its extracted quantity, unit price, and line total.</p>
            </div>
            <div className="overflow-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-white text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-2">Item</th>
                    <th className="px-4 py-2 text-right">Quantity</th>
                    <th className="px-4 py-2 text-right">Unit price</th>
                    <th className="px-4 py-2 text-right">Line total</th>
                    <th className="px-4 py-2">Currency</th>
                    <th className="px-4 py-2">Type</th>
                  </tr>
                </thead>
                <tbody>
                  {document.items.map((item, index) => (
                    <tr key={`${document.document_id}-${item.line_no}-${index}`} className="border-t border-slate-100">
                      <td className="px-4 py-2">
                        <div className="font-medium text-slate-900">{item.item_name || item.normalized_name || "Unnamed item"}</div>
                        {item.normalized_name && item.normalized_name !== item.item_name ? (
                          <div className="text-xs text-slate-500">{item.normalized_name}</div>
                        ) : null}
                      </td>
                      <td className="px-4 py-2 text-right font-mono text-slate-700">{item.quantity ?? "—"}</td>
                      <td className="px-4 py-2 text-right font-mono text-slate-700">{item.unit_price ? formatMoney(item.currency, item.unit_price) : "—"}</td>
                      <td className="px-4 py-2 text-right font-mono font-semibold text-slate-950">{item.line_total ? formatMoney(item.currency, item.line_total) : "Not detected"}</td>
                      <td className="px-4 py-2"><span className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold">{item.currency}</span></td>
                      <td className="px-4 py-2 text-slate-600">{item.direction}</td>
                    </tr>
                  ))}
                </tbody>
                {document.row_totals.length ? (
                  <tfoot className="border-t-2 border-slate-300 bg-slate-50">
                    <tr>
                      <th colSpan={6} className="px-4 pt-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Receipt totals by currency</th>
                    </tr>
                    {document.row_totals.map((totals) => (
                      <tr key={totals.currency} className="border-t border-slate-200">
                        <th colSpan={2} className="px-4 py-3 text-left font-semibold text-slate-900">{totals.currency} total</th>
                        <td colSpan={4} className="px-4 py-3 text-right font-mono text-xs font-semibold text-slate-900">
                          Debit {formatMoney(totals.currency, totals.debit_total)}
                          <span className="mx-2 text-slate-400">|</span>
                          Credit {formatMoney(totals.currency, totals.credit_total)}
                          <span className="mx-2 text-slate-400">|</span>
                          Net {formatMoney(totals.currency, totals.net_total)}
                        </td>
                      </tr>
                    ))}
                  </tfoot>
                ) : null}
              </table>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card title="Upload batches">
        {report.batches.length === 0 ? <Empty>No upload batches.</Empty> : (
          <div className="space-y-5">
            {report.batches.map((batch) => (
              <section key={batch.batch_id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-slate-950">Upload batch {batch.batch_id.slice(0, 8)}</div>
                    <div className="text-xs text-slate-500">{new Date(batch.created_at).toLocaleString()} · {batch.file_count} file(s)</div>
                  </div>
                  <Badge tone={statusTone(batch.status)}>{batch.status}</Badge>
                </div>
                <div className="mb-3">
                  <div className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                    Batch total · {batch.transaction_count} reportable item rows
                  </div>
                  {batch.row_totals.length ? (
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {batch.row_totals.map((totals) => (
                        <CurrencyTotalsCard key={totals.currency} totals={totals} title="Batch total" />
                      ))}
                    </div>
                  ) : <div className="rounded-lg bg-white p-3 text-sm text-slate-500">No reportable totals in this batch.</div>}
                </div>
                {batch.files.length === 0 ? <Empty>No file details for this batch.</Empty> : (
                  <div className="space-y-3">
                    {batch.files.map((file) => (
                      <div key={file.batch_item_id} className="rounded-lg border border-slate-100 p-3">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <div className="font-medium">{file.original_filename}</div>
                          <Badge tone={statusTone(file.status)}>{file.status}</Badge>
                        </div>
                        {file.duplicate_of_document_id ? (
                          <div className="mb-2 text-xs text-slate-600">
                            Duplicate upload; excluded from this batch total.{" "}
                            <Link className="underline" href={`/documents?document_id=${file.duplicate_of_document_id}`}>Open existing document</Link>
                          </div>
                        ) : null}
                        {file.document ? documentRow(file.document) : (
                          <div className="text-sm text-slate-600">{file.error ?? "No document was created for this file."}</div>
                        )}
                        {file.error && file.document ? <div className="mt-2 text-xs text-red-700">{file.error}</div> : null}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>
        )}
        {meta ? (
          <div className="mt-4 flex items-center gap-3 text-sm">
            <Button disabled={!meta.has_prev} onClick={() => onPageChange(Math.max(1, meta.page - 1))}>Prev</Button>
            <span className="text-slate-600">Page {meta.page} / {meta.pages} (batches {meta.total})</span>
            <Button disabled={!meta.has_next} onClick={() => onPageChange(meta.page + 1)}>Next</Button>
          </div>
        ) : null}
      </Card>

      {report.unbatched_documents.length ? (
        <Card title="Unbatched documents">
          <div className="grid gap-3 md:grid-cols-2">{report.unbatched_documents.map(documentRow)}</div>
        </Card>
      ) : null}

      <Card title="All current document totals">
        <div className="mb-3 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-950">
          Grand total across <strong>{report.document_count} active documents</strong> and{" "}
          <strong>{report.transaction_count} reportable item rows</strong>. Values are grouped by currency and are never added across currencies.
        </div>
        {report.totals.length === 0 ? <Empty>No reportable rows.</Empty> : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {report.totals.map((totals) => (
              <CurrencyTotalsCard key={totals.currency} totals={totals} title="Grand total" />
            ))}
          </div>
        )}
      </Card>

      <Card title="Document totals charts">
        <p className="mb-4 text-sm text-slate-600">
          Debit and credit are shown as separate bars and compared only within the same currency. These charts cover the displayed batch page and all unbatched documents; the grand totals above cover all active documents.
        </p>
        {documentsByCurrency.size === 0 ? <Empty>No document totals to chart.</Empty> : (
          <div className="grid gap-4 xl:grid-cols-2">
            {Array.from(documentsByCurrency.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([currencyCode, entries]) => {
              const sorted = [...entries].sort((a, b) => (
                Number(b.totals.debit_total) + Number(b.totals.credit_total)
                - Number(a.totals.debit_total) - Number(a.totals.credit_total)
              ));
              const chartEntries = sorted.slice(0, 10);
              const maxAmount = Math.max(
                1,
                ...chartEntries.flatMap(({ totals }) => [Number(totals.debit_total), Number(totals.credit_total)])
              );
              return (
                <section key={currencyCode} className="rounded-xl border border-slate-200 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-950">{currencyCode} · debit vs credit</h3>
                    <div className="flex gap-3 text-xs text-slate-600">
                      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" /> Debit</span>
                      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" /> Credit</span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    {chartEntries.map(({ document, totals }) => (
                      <div key={document.document_id}>
                        <Link className="block truncate text-sm font-medium text-slate-800 hover:underline" href={`/documents?document_id=${document.document_id}`}>
                          {document.original_filename}
                        </Link>
                        <div className="mt-1 grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-2 text-xs">
                          <span className="font-medium text-indigo-700">Debit</span>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${currencyCode} debit ${formatAmount(totals.debit_total)}`}>
                            <div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.min(100, Math.abs(Number(totals.debit_total)) / maxAmount * 100)}%` }} />
                          </div>
                          <span className="min-w-24 text-right font-mono text-slate-700">{formatMoney(currencyCode, totals.debit_total)}</span>
                        </div>
                        <div className="mt-1 grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-2 text-xs">
                          <span className="font-medium text-emerald-700">Credit</span>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${currencyCode} credit ${formatAmount(totals.credit_total)}`}>
                            <div className="h-full rounded-full bg-emerald-600" style={{ width: `${Math.min(100, Math.abs(Number(totals.credit_total)) / maxAmount * 100)}%` }} />
                          </div>
                          <span className="min-w-24 text-right font-mono text-slate-700">{formatMoney(currencyCode, totals.credit_total)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  {sorted.length > chartEntries.length ? (
                    <p className="mt-3 border-t border-slate-100 pt-2 text-xs text-slate-500">
                      Showing the {chartEntries.length} documents with the largest combined debit and credit totals out of {sorted.length}.
                    </p>
                  ) : null}
                </section>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

function CurrencyTotalsCard({
  totals,
  title,
}: {
  totals: UploadDocumentSummary["row_totals"][number];
  title: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-500">{title}</span>
        <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-800">{totals.currency}</span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2">
        <span className="text-slate-500">Rows</span><span className="text-right font-medium text-slate-900">{totals.count}</span>
        <span className="text-slate-500">Quantity</span><span className="text-right font-mono text-slate-900">{totals.quantity_total}</span>
        <span className="text-indigo-700">Debit · money out</span><span className="text-right font-mono font-semibold text-indigo-800">{formatMoney(totals.currency, totals.debit_total)}</span>
        <span className="text-emerald-700">Credit · money in</span><span className="text-right font-mono font-semibold text-emerald-800">{formatMoney(totals.currency, totals.credit_total)}</span>
        <span className="border-t border-slate-100 pt-2 font-semibold text-slate-700">Net · credit − debit</span><span className="border-t border-slate-100 pt-2 text-right font-mono font-bold text-slate-950">{formatMoney(totals.currency, totals.net_total)}</span>
      </div>
    </div>
  );
}

function formatAmount(value: string) {
  const [whole, fraction] = value.split(".");
  const negative = whole.startsWith("-");
  const digits = negative ? whole.slice(1) : whole;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}${grouped}${fraction ? `.${fraction}` : ""}`;
}

function formatMoney(currencyCode: string, value: string) {
  return `${currencyCode} ${formatAmount(value)}`;
}

function formatOptionalMoney(currencyCode: string, value: string) {
  return Number(value) === 0 ? "—" : formatMoney(currencyCode, value);
}

function PeriodTable({ title, report }: { title: string; report: MonthlyReport | null }) {
  return (
    <Card title={title}>
      {!report || report.rows.length === 0 ? <Empty>No rows for the selected filters.</Empty> : (
        <div className="overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-slate-500"><tr><th className="py-2 pr-3">Period</th><th className="py-2 pr-3">BS</th><th className="py-2 pr-3">Cur</th><th className="py-2 pr-3">Count</th><th className="py-2 pr-3">Qty</th><th className="py-2 pr-3">Amount total</th><th className="py-2 pr-3">Debit / Buy</th><th className="py-2 pr-3">Credit / Sell</th><th className="py-2">Net</th></tr></thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={`${r.period_start}-${r.currency}-${i}`} className="border-t border-slate-100">
                  <td className="py-2 pr-3 font-medium">{r.period_start}</td>
                  <td className="py-2 pr-3 text-slate-600">{r.period_start_bs ?? "-"}</td>
                  <td className="py-2 pr-3">{r.currency}</td>
                  <td className="py-2 pr-3">{r.count}</td>
                  <td className="py-2 pr-3">{r.quantity_total}</td>
                  <td className="py-2 pr-3 font-mono font-semibold">{formatMoney(r.currency, r.amount_total)}</td>
                  <td className="py-2 pr-3">{formatOptionalMoney(r.currency, r.debit_total)}</td>
                  <td className="py-2 pr-3">{formatOptionalMoney(r.currency, r.credit_total)}</td>
                  <td className="py-2 font-medium">{formatMoney(r.currency, r.net_total)}</td>
                </tr>
              ))}
              {report.totals.map((totals) => (
                <tr key={`total-${totals.currency}`} className="border-t-2 border-slate-300 bg-slate-50 font-semibold">
                  <td className="py-2 pr-3" colSpan={2}>Total</td>
                  <td className="py-2 pr-3">{totals.currency}</td>
                  <td className="py-2 pr-3">{totals.count}</td>
                  <td className="py-2 pr-3">{totals.quantity_total}</td>
                  <td className="py-2 pr-3 font-mono">{formatMoney(totals.currency, totals.amount_total)}</td>
                  <td className="py-2 pr-3">{formatOptionalMoney(totals.currency, totals.debit_total)}</td>
                  <td className="py-2 pr-3">{formatOptionalMoney(totals.currency, totals.credit_total)}</td>
                  <td className="py-2 font-mono">{formatMoney(totals.currency, totals.net_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {report && report.undated.length > 0 ? <div className="mt-4 text-sm text-slate-600">Undated: {report.undated.map((u) => `${u.currency} count ${u.count} net ${u.net_total}`).join(" | ")}</div> : null}
    </Card>
  );
}

function ItemsTable({ report }: { report: ItemReport | null }) {
  return (
    <Card title="Item totals">
      {!report || report.rows.length === 0 ? <Empty>No item rows for the selected filters.</Empty> : (
        <div className="overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-slate-500"><tr><th className="py-2 pr-3">Item</th><th className="py-2 pr-3">Cur</th><th className="py-2 pr-3">Count</th><th className="py-2 pr-3">Qty</th><th className="py-2 pr-3">Debit</th><th className="py-2 pr-3">Credit</th><th className="py-2">Net</th></tr></thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={`${r.item_id ?? r.normalized_name}-${r.currency}-${i}`} className="border-t border-slate-100">
                  <td className="py-2 pr-3">
                    <div className="font-medium">
                      {r.item_id ? <Link className="hover:underline" href={`/items?item_id=${r.item_id}`}>{r.name}</Link> : r.name}
                    </div>
                    <div className="text-xs text-slate-500">{r.normalized_name}{r.unit_token ? ` · ${r.unit_token}` : ""}</div>
                  </td>
                  <td className="py-2 pr-3">{r.currency}</td>
                  <td className="py-2 pr-3">{r.count}</td>
                  <td className="py-2 pr-3">{r.quantity_total}</td>
                  <td className="py-2 pr-3">{r.debit_total}</td>
                  <td className="py-2 pr-3">{r.credit_total}</td>
                  <td className="py-2 font-medium">{r.net_total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {report && report.undated.length > 0 ? <div className="mt-4 text-sm text-slate-600">Undated: {report.undated.map((u) => `${u.currency} count ${u.count} net ${u.net_total}`).join(" | ")}</div> : null}
    </Card>
  );
}
