"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { ApiResponse, ItemReport, LedgerReport, MonthlyReport, PaginationMeta, UploadDocumentSummary, UploadReport } from "@/lib/types";
import { Badge, Button, Card, Empty, ErrorBox, Field, Input, PageHeader, Select, statusTone } from "@/components/ui";

type Tab = "monthly" | "yearly" | "items" | "ledger" | "uploads";
type ItemView = "chart" | "cards" | "table";

export default function ReportsFeaturePage() {
  const [tab, setTab] = useState<Tab>("monthly");
  const [year, setYear] = useState("");
  const [itemMonth, setItemMonth] = useState("");
  const [itemLimit, setItemLimit] = useState("");
  const [ranking, setRanking] = useState<"most_spent" | "least_spent">("most_spent");
  const [displayCurrency, setDisplayCurrency] = useState("");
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
  const [loading, setLoading] = useState(false);
  const [periodView, setPeriodView] = useState<"chart" | "table">("chart");
  const [itemView, setItemView] = useState<ItemView>("chart");
  const [itemChartStyle, setItemChartStyle] = useState<"bars" | "share">("bars");
  const [itemChartCurrency, setItemChartCurrency] = useState("");

  function qs(extra?: Record<string, string>) {
    const p = new URLSearchParams();
    if (year && (tab === "monthly" || tab === "yearly")) p.set("year", year);
    if (tab === "items") {
      if (year && itemMonth) {
        p.set("year", year);
        p.set("month", itemMonth);
      } else if (year) {
        p.set("date_from", `${year}-01-01`);
        p.set("date_to", `${year}-12-31`);
      }
      if (itemLimit) p.set("limit", itemLimit);
      p.set("ranking", ranking);
      if (displayCurrency.trim()) p.set("display_currency", displayCurrency.trim().toUpperCase());
    }
    if (!(tab === "items" && year)) {
      if (dateFrom) p.set("date_from", dateFrom);
      if (dateTo) p.set("date_to", dateTo);
    }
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
      setLoading(true);
      setError(null);
      try {
        if (tab === "monthly") {
          const res = await api.get<ApiResponse<MonthlyReport>>(`/api/v1/reports/monthly${qs()}`);
          if (!res?.data) throw new Error("Monthly report response is missing data");
          if (!cancelled) setMonthly(res?.data ?? null);
        } else if (tab === "yearly") {
          const res = await api.get<ApiResponse<MonthlyReport>>(`/api/v1/reports/yearly${qs()}`);
          if (!res?.data) throw new Error("Yearly report response is missing data");
          if (!cancelled) setYearly(res?.data ?? null);
        } else if (tab === "items") {
          const res = await api.get<ApiResponse<ItemReport>>(`/api/v1/reports/items${qs()}`);
          if (!res?.data) throw new Error("Item report response is missing data");
          if (!cancelled) setItems(res?.data ?? null);
        } else if (tab === "ledger") {
          const res = await api.get<ApiResponse<LedgerReport> & { meta: PaginationMeta }>(`/api/v1/reports/ledger${qs({ page: String(page), page_size: "25" })}`);
          if (!res?.data) throw new Error("Ledger response is missing data");
          if (!cancelled) { setLedger(res?.data ?? null); setLedgerMeta(res?.meta?.pagination ?? null); }
        } else {
          const res = await api.get<ApiResponse<UploadReport> & { meta: PaginationMeta }>("/api/v1/reports/uploads?page=1&page_size=200");
          if (!res?.data) throw new Error("Upload report response is missing data");
          const pages = res?.meta?.pagination?.pages;
          if (typeof pages !== "number") throw new Error("Upload report pagination is missing");
          const remaining: ApiResponse<UploadReport>[] = [];
          for (let startPage = 2; startPage <= pages; startPage += 5) {
            const chunk = await Promise.all(Array.from({ length: Math.min(5, pages - startPage + 1) }, (_, index) =>
              api.get<ApiResponse<UploadReport>>(`/api/v1/reports/uploads?page=${startPage + index}&page_size=200`),
            ));
            for (const part of chunk) {
              if (!part?.data) throw new Error("Upload report page is missing data");
              remaining.push(part);
            }
          }
          if (!cancelled) {
            const data = res?.data;
            if (!data) throw new Error("Upload report response is missing data");
            setUploads({
              ...data,
              batches: [...(data?.batches ?? []), ...remaining.flatMap((part) => part?.data?.batches ?? [])],
            });
          }
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load report");
      } finally {
        if (!cancelled) setLoading(false);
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
              <Field label={tab === "items" ? "Calendar year" : "Year"} htmlFor="report-year"><Input id="report-year" value={year} onChange={(e) => setYear(e.target.value)} placeholder="2026" inputMode="numeric" /></Field>
              {tab === "items" ? <Field label="Month" htmlFor="report-month"><Select id="report-month" value={itemMonth} onChange={(e) => setItemMonth(e.target.value)} disabled={!year}><option value="">Full year</option>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{new Date(2000, i).toLocaleString(undefined, { month: "long" })}</option>)}</Select></Field> : null}
              <Field label="From" htmlFor="report-from"><Input id="report-from" type="date" value={dateFrom} disabled={tab === "items" && !!year} onChange={(e) => setDateFrom(e.target.value)} /></Field>
              <Field label="To" htmlFor="report-to"><Input id="report-to" type="date" value={dateTo} disabled={tab === "items" && !!year} onChange={(e) => setDateTo(e.target.value)} /></Field>
              <Field label="Currency" htmlFor="report-currency"><Input id="report-currency" value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="NPR" /></Field>
              <Field label="Direction" htmlFor="report-direction">
                <Select id="report-direction" value={direction} onChange={(e) => setDirection(e.target.value)}>
                  <option value="">(all)</option>
                  <option value="sold">sold</option>
                  <option value="bought">bought</option>
                  <option value="credit">credit</option>
                  <option value="debit">debit</option>
                </Select>
              </Field>
              {tab === "items" ? <>
                <Field label="Rank by spend" htmlFor="item-ranking"><Select id="item-ranking" value={ranking} onChange={(e) => setRanking(e.target.value as "most_spent" | "least_spent")}><option value="most_spent">Most spent</option><option value="least_spent">Least spent</option></Select></Field>
                <Field label="Items per currency" htmlFor="item-limit"><Select id="item-limit" value={itemLimit} onChange={(e) => setItemLimit(e.target.value)}><option value="">All items</option><option value="5">5 items</option><option value="10">10 items</option><option value="20">20 items</option></Select></Field>
                <Field label="Display currency" htmlFor="display-currency"><Input id="display-currency" value={displayCurrency} onChange={(e) => setDisplayCurrency(e.target.value)} placeholder="Keep source currencies" maxLength={3} /></Field>
              </> : null}
              <div className="flex items-end gap-2">
                <Button tone="primary" disabled={loading} onClick={() => { setPage(1); setRefresh((n) => n + 1); }}>{loading ? <><span className="mr-2 inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />Updating</> : "Apply filters"}</Button>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-700">
              <label className="flex items-center gap-2"><input className="h-4 w-4 rounded border-slate-300 accent-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600" type="checkbox" checked={includeDuplicates} onChange={(e) => setIncludeDuplicates(e.target.checked)} /> Include duplicates</label>
              <label className="flex items-center gap-2"><input className="h-4 w-4 rounded border-slate-300 accent-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600" type="checkbox" checked={includeMerged} onChange={(e) => setIncludeMerged(e.target.checked)} /> Include merged</label>
            </div>
          </>
        ) : <p className="mt-3 text-sm text-slate-600">Upload totals exclude duplicate uploads, soft-deleted rows/documents, and merged rows. Currency totals are kept separate.</p>}
      </Card>

      {tab === "monthly" && <PeriodTable title="Monthly performance" report={monthly} loading={loading} view={periodView} onViewChange={setPeriodView} />}
      {tab === "yearly" && <PeriodTable title="Yearly performance" report={yearly} loading={loading} view={periodView} onViewChange={setPeriodView} />}
      {tab === "items" && <ItemsTable report={items} loading={loading} view={itemView} onViewChange={setItemView} chartStyle={itemChartStyle} onChartStyleChange={setItemChartStyle} chartCurrency={itemChartCurrency} onChartCurrencyChange={setItemChartCurrency} ranking={ranking} itemLimit={itemLimit} />}
      {tab === "uploads" && <UploadReportView report={uploads} loading={loading} />}
      {tab === "ledger" && (
        <Card title="Ledger">
          {!ledger ? <Empty>No ledger data.</Empty> : (
            <>
              <div className="mb-4 grid gap-3 md:grid-cols-3">
                {(ledger?.totals ?? []).map((t, index) => t ? (
                  <div key={t?.currency ?? index} className="rounded-lg bg-slate-50 p-3 text-sm">
                    <div className="font-medium">{t?.currency} totals</div>
                    <div className="text-slate-600">Debit {t?.debit_total} · Credit {t?.credit_total} · Net {t?.net_total}</div>
                  </div>
                ) : null)}
              </div>
              <div className="overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-slate-500"><tr><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Item</th><th className="py-2 pr-3">Qty</th><th className="py-2 pr-3">Unit price</th><th className="py-2 pr-3">Total</th><th className="py-2 pr-3">Dir</th><th className="py-2 pr-3">Debit</th><th className="py-2 pr-3">Credit</th><th className="py-2 pr-3">Net</th><th className="py-2 pr-3">Balance</th><th className="py-2">Status</th></tr></thead>
                  <tbody>
                    {(ledger?.rows ?? []).map((r, index) => r ? (
                      <tr key={r?.id ?? index} className="border-t border-slate-100">
                        <td className="py-2 pr-3"><div>{r?.txn_date}</div><div className="text-xs text-slate-500">{r?.txn_date_bs ?? ""}</div></td>
                        <td className="py-2 pr-3">{r?.item_name || r?.normalized_name}</td>
                        <td className="py-2 pr-3">{r?.quantity ?? "-"}</td>
                        <td className="py-2 pr-3">{r?.unit_price ?? "-"}</td>
                        <td className="py-2 pr-3">{r?.line_total ?? "-"}</td>
                        <td className="py-2 pr-3">{r?.direction}</td>
                        <td className="py-2 pr-3">{r?.debit_amount}</td>
                        <td className="py-2 pr-3">{r?.credit_amount}</td>
                        <td className="py-2 pr-3">{r?.net_amount}</td>
                        <td className="py-2 pr-3 font-medium">{r?.balance}</td>
                        <td className="py-2"><div className="flex gap-1"><Badge tone={statusTone(r?.dup_status ?? "unknown")}>{r?.dup_status}</Badge>{r?.needs_review ? <Badge tone="amber">review</Badge> : null}</div></td>
                      </tr>
                    ) : null)}
                  </tbody>
                </table>
              </div>
              {(ledger?.undated?.length ?? 0) > 0 ? <div className="mt-4 text-sm text-slate-600">Undated: {(ledger?.undated ?? []).map((u) => `${u?.currency} count ${u?.count} net ${u?.net_total}`).join(" | ")}</div> : null}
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
  loading,
}: {
  report: UploadReport | null;
  loading: boolean;
}) {
  const [chartStyle, setChartStyle] = useState<"paired" | "stacked">("paired");
  const [chartLimit, setChartLimit] = useState("12");
  if (loading || !report) return <Card title="Upload batches"><div className="mb-4 text-xs font-medium uppercase tracking-wider text-slate-400">Loading every batch for complete charts</div><ChartSkeleton /></Card>;

  const batches = report?.batches ?? [];
  const unbatchedDocuments = report?.unbatched_documents ?? [];
  const chartDocuments = new Map<string, UploadDocumentSummary>();
  for (const batch of batches) {
    for (const file of batch?.files ?? []) {
      if (file?.duplicate_of_document_id || !file?.document || file.document?.deleted_at) continue;
      if (file.document?.document_id) chartDocuments.set(file.document.document_id, file.document);
    }
  }
  for (const document of unbatchedDocuments) {
    if (document?.document_id && !document?.deleted_at) chartDocuments.set(document.document_id, document);
  }
  const documentsByCurrency = new Map<string, Array<{
    document: UploadDocumentSummary;
    totals: UploadDocumentSummary["row_totals"][number];
  }>>();
  for (const document of chartDocuments.values()) {
    for (const totals of document?.row_totals ?? []) {
      if (!totals?.currency) continue;
      const entries = documentsByCurrency.get(totals.currency) ?? [];
      entries.push({ document, totals });
      documentsByCurrency.set(totals.currency, entries);
    }
  }

  function documentRow(document: UploadDocumentSummary) {
    return (
      <div key={document?.document_id ?? ""} className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link className="font-semibold text-slate-950 hover:underline" href={`/documents?document_id=${document?.document_id ?? ""}`}>
              {document?.original_filename}
            </Link>
            <div className="mt-1 text-xs leading-5 text-slate-600">
              <span>{document?.document_date ?? "Date unknown"}</span>
              <span> · {document?.vendor ?? "Vendor unknown"}</span>
              {document?.external_ref ? <span> · Reference {document.external_ref}</span> : null}
              <span className="block font-mono text-slate-400">Document ID: {document?.document_id}</span>
            </div>
          </div>
          <Badge tone={statusTone(document?.deleted_at ? "deleted" : document?.status ?? "unknown")}>
            {document?.deleted_at ? "deleted" : document?.status}
          </Badge>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Total stated on document</div>
            <div className="mt-1 font-mono text-lg font-semibold text-slate-950">
              {document?.document_total ? formatAmount(document.document_total) : "Not detected"}
            </div>
            <div className="mt-1 text-xs text-slate-500">As extracted from the source file; may differ from item-row calculations.</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Extracted item rows</div>
            <div className="mt-1 text-lg font-semibold text-slate-950">{document?.transaction_count}</div>
            <div className="mt-1 text-xs text-slate-500">Rows included in the calculated totals below.</div>
          </div>
        </div>
        {(document?.row_totals?.length ?? 0) ? (
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {(document?.row_totals ?? []).map((totals, index) => totals ? (
              <CurrencyTotalsCard key={totals?.currency ?? index} totals={totals} title="Calculated item totals" />
            ) : null)}
          </div>
        ) : <div className="mt-3 rounded-lg border border-dashed border-slate-300 p-3 text-sm text-slate-500">No active reportable transaction rows.</div>}
        {(document?.items?.length ?? 0) ? (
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
                  {(document?.items ?? []).map((item, index) => item ? (
                    <tr key={`${document?.document_id}-${item?.line_no}-${index}`} className="border-t border-slate-100">
                      <td className="px-4 py-2">
                        <div className="font-medium text-slate-900">{item?.item_name || item?.normalized_name || "Unnamed item"}</div>
                        {item?.normalized_name && item.normalized_name !== item?.item_name ? (
                          <div className="text-xs text-slate-500">{item.normalized_name}</div>
                        ) : null}
                      </td>
                      <td className="px-4 py-2 text-right font-mono text-slate-700">{item?.quantity ?? "—"}</td>
                      <td className="px-4 py-2 text-right font-mono text-slate-700">{item?.unit_price ? formatMoney(item?.currency ?? "", item.unit_price) : "—"}</td>
                      <td className="px-4 py-2 text-right font-mono font-semibold text-slate-950">{item?.line_total ? formatMoney(item?.currency ?? "", item.line_total) : "Not detected"}</td>
                      <td className="px-4 py-2"><span className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold">{item?.currency}</span></td>
                      <td className="px-4 py-2 text-slate-600">{item?.direction}</td>
                    </tr>
                  ) : null)}
                </tbody>
                {(document?.row_totals?.length ?? 0) ? (
                  <tfoot className="border-t-2 border-slate-300 bg-slate-50">
                    <tr>
                      <th colSpan={6} className="px-4 pt-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Receipt totals by currency</th>
                    </tr>
                    {(document?.row_totals ?? []).map((totals, index) => totals ? (
                      <tr key={totals?.currency ?? index} className="border-t border-slate-200">
                        <th colSpan={2} className="px-4 py-3 text-left font-semibold text-slate-900">{totals?.currency} total</th>
                        <td colSpan={4} className="px-4 py-3 text-right font-mono text-xs font-semibold text-slate-900">
                          Debit {formatMoney(totals?.currency ?? "", totals?.debit_total ?? "—")}
                          <span className="mx-2 text-slate-400">|</span>
                          Credit {formatMoney(totals?.currency ?? "", totals?.credit_total ?? "—")}
                          <span className="mx-2 text-slate-400">|</span>
                          Net {formatMoney(totals?.currency ?? "", totals?.net_total ?? "—")}
                        </td>
                      </tr>
                    ) : null)}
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
        {batches.length === 0 ? <Empty>No upload batches.</Empty> : (
          <div className="space-y-5">
            {batches.map((batch, index) => batch ? (
              <section key={batch?.batch_id ?? index} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-slate-950">Upload batch {(batch?.batch_id ?? "").slice(0, 8)}</div>
                    <div className="text-xs text-slate-500">{batch?.created_at ? new Date(batch.created_at).toLocaleString() : "Date unknown"} · {batch?.file_count ?? 0} file(s)</div>
                  </div>
                  <Badge tone={statusTone(batch?.status ?? "unknown")}>{batch?.status}</Badge>
                </div>
                <div className="mb-3">
                  <div className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                    Batch total · {batch?.transaction_count ?? 0} reportable item rows
                  </div>
                  {(batch?.row_totals?.length ?? 0) ? (
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {(batch?.row_totals ?? []).map((totals, index) => totals ? (
                        <CurrencyTotalsCard key={totals?.currency ?? index} totals={totals} title="Batch total" />
                      ) : null)}
                    </div>
                  ) : <div className="rounded-lg bg-white p-3 text-sm text-slate-500">No reportable totals in this batch.</div>}
                </div>
                {(batch?.files?.length ?? 0) === 0 ? <Empty>No file details for this batch.</Empty> : (
                  <div className="space-y-3">
                    {(batch?.files ?? []).map((file, index) => file ? (
                      <div key={file?.batch_item_id ?? index} className="rounded-lg border border-slate-100 p-3">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <div className="font-medium">{file?.original_filename}</div>
                          <Badge tone={statusTone(file?.status ?? "unknown")}>{file?.status}</Badge>
                        </div>
                        {file?.duplicate_of_document_id ? (
                          <div className="mb-2 text-xs text-slate-600">
                            Duplicate upload; excluded from this batch total.{" "}
                            <Link className="underline" href={`/documents?document_id=${file.duplicate_of_document_id}`}>Open existing document</Link>
                          </div>
                        ) : null}
                        {file?.document ? documentRow(file.document) : (
                          <div className="text-sm text-slate-600">{file?.error ?? "No document was created for this file."}</div>
                        )}
                        {file?.error && file?.document ? <div className="mt-2 text-xs text-red-700">{file.error}</div> : null}
                      </div>
                    ) : null)}
                  </div>
                )}
              </section>
            ) : null)}
          </div>
        )}
        <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">All {batches.length} upload batches are included in this view.</div>
      </Card>

      {unbatchedDocuments.length ? (
        <Card title="Unbatched documents">
          <div className="grid gap-3 md:grid-cols-2">{unbatchedDocuments.map((document) => document ? documentRow(document) : null)}</div>
        </Card>
      ) : null}

      <Card title="All current document totals">
        <div className="mb-3 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-950">
          Grand total across <strong>{report?.document_count ?? "—"} active documents</strong> and{" "}
          <strong>{report?.transaction_count ?? "—"} reportable item rows</strong>. Values are grouped by currency and are never added across currencies.
        </div>
        {(report?.totals?.length ?? 0) === 0 ? <Empty>No reportable rows.</Empty> : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {(report?.totals ?? []).map((totals, index) => totals ? (
              <CurrencyTotalsCard key={totals?.currency ?? index} totals={totals} title="Grand total" />
            ) : null)}
          </div>
        )}
      </Card>

      <Card title="Document totals charts">
        <p className="mb-4 text-sm text-slate-600">
          Full upload history plus unbatched documents. Currency totals stay isolated so unlike currencies are never compared on the same scale.
        </p>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-medium text-slate-700">{new Set(Array.from(documentsByCurrency.values()).flatMap((entries) => entries.map((entry) => entry.document?.document_id).filter(Boolean))).size} documents with totals</div>
          <div className="flex flex-wrap items-center gap-3">
            <ViewToggle options={[{ value: "paired", label: "Paired bars" }, { value: "stacked", label: "Stacked bars" }]} value={chartStyle} onChange={(value) => setChartStyle(value as "paired" | "stacked")} />
            <label className="flex items-center gap-2 text-xs font-medium text-slate-500">Show <Select className="min-w-24" value={chartLimit} onChange={(event) => setChartLimit(event.target.value)}><option value="12">Top 12</option><option value="24">Top 24</option><option value="all">All</option></Select></label>
          </div>
        </div>
        {documentsByCurrency.size === 0 ? <Empty>No document totals to chart.</Empty> : (
          <div className="grid gap-4 xl:grid-cols-2">
            {Array.from(documentsByCurrency.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([currencyCode, entries]) => {
              const sorted = [...entries].sort((a, b) => (
                Number(b?.totals?.debit_total) + Number(b?.totals?.credit_total)
                - Number(a?.totals?.debit_total) - Number(a?.totals?.credit_total)
              ));
              const chartEntries = chartLimit === "all" ? sorted : sorted.slice(0, Number(chartLimit));
              const maxAmount = Math.max(
                1,
                ...chartEntries.map(({ totals }) => chartStyle === "stacked"
                  ? Number(totals?.debit_total) + Number(totals?.credit_total)
                  : Math.max(Number(totals?.debit_total), Number(totals?.credit_total)))
              );
              return (
                <section key={currencyCode} className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/70 p-4 sm:p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-950">{currencyCode} · debit vs credit</h3>
                    <div className="flex gap-3 text-xs text-slate-600">
                      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" /> Debit</span>
                      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" /> Credit</span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    {chartEntries.map(({ document, totals }, index) => (
                      <div key={document?.document_id ?? index}>
                        <Link className="block truncate text-sm font-medium text-slate-800 hover:underline" href={`/documents?document_id=${document?.document_id ?? ""}`}>
                          {document?.original_filename}
                        </Link>
                        {chartStyle === "paired" ? <>
                          <div className="mt-1 grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-2 text-xs"><span className="font-medium text-indigo-700">Out</span><div className="h-2.5 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${currencyCode} debit ${formatAmount(totals?.debit_total)}`}><div className="chart-column h-full rounded-full bg-gradient-to-r from-indigo-400 to-indigo-600" style={{ width: `${Math.min(100, Math.abs(Number(totals?.debit_total)) / maxAmount * 100)}%` }} /></div><span className="min-w-24 text-right font-mono text-slate-700">{formatMoney(currencyCode, totals?.debit_total)}</span></div>
                          <div className="mt-1 grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-2 text-xs"><span className="font-medium text-emerald-700">In</span><div className="h-2.5 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${currencyCode} credit ${formatAmount(totals?.credit_total)}`}><div className="chart-column h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600" style={{ width: `${Math.min(100, Math.abs(Number(totals?.credit_total)) / maxAmount * 100)}%` }} /></div><span className="min-w-24 text-right font-mono text-slate-700">{formatMoney(currencyCode, totals?.credit_total)}</span></div>
                        </> : <div className="mt-2 grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-2 text-xs"><span className="font-medium text-slate-500">Flow</span><div className="flex h-3 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${currencyCode}: ${formatAmount(totals?.debit_total)} money out, ${formatAmount(totals?.credit_total)} money in`}><div className="chart-column h-full bg-gradient-to-r from-indigo-400 to-indigo-600" style={{ width: `${Math.min(100, Number(totals?.debit_total) / maxAmount * 100)}%` }} /><div className="chart-column h-full bg-gradient-to-r from-emerald-400 to-emerald-600" style={{ width: `${Math.min(100, Number(totals?.credit_total) / maxAmount * 100)}%` }} /></div><span className="min-w-24 text-right font-mono text-slate-700">{formatMoney(currencyCode, String(Number(totals?.debit_total) + Number(totals?.credit_total)))}</span></div>}
                      </div>
                    ))}
                  </div>
                  {sorted.length > chartEntries.length ? (
                    <p className="mt-3 border-t border-slate-100 pt-2 text-xs text-slate-500">
                      Showing {chartEntries.length} documents with the largest combined money flow out of {sorted.length}.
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
        <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-800">{totals?.currency ?? "—"}</span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2">
        <span className="text-slate-500">Rows</span><span className="text-right font-medium text-slate-900">{totals?.count ?? "—"}</span>
        <span className="text-slate-500">Quantity</span><span className="text-right font-mono text-slate-900">{totals?.quantity_total ?? "—"}</span>
        <span className="text-indigo-700">Debit · money out</span><span className="text-right font-mono font-semibold text-indigo-800">{formatMoney(totals?.currency, totals?.debit_total)}</span>
        <span className="text-emerald-700">Credit · money in</span><span className="text-right font-mono font-semibold text-emerald-800">{formatMoney(totals?.currency, totals?.credit_total)}</span>
        <span className="border-t border-slate-100 pt-2 font-semibold text-slate-700">Net · credit − debit</span><span className="border-t border-slate-100 pt-2 text-right font-mono font-bold text-slate-950">{formatMoney(totals?.currency, totals?.net_total)}</span>
      </div>
    </div>
  );
}

function formatAmount(value?: string | null) {
  if (value == null) return "—";
  const [whole, fraction] = value.split(".");
  const negative = whole.startsWith("-");
  const digits = negative ? whole.slice(1) : whole;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}${grouped}${fraction ? `.${fraction}` : ""}`;
}

function formatMoney(currencyCode?: string | null, value?: string | null) {
  return `${currencyCode ?? ""} ${formatAmount(value)}`.trim();
}

function formatOptionalMoney(currencyCode?: string | null, value?: string | null) {
  if (value == null) return "—";
  return Number(value) === 0 ? "—" : formatMoney(currencyCode, value);
}

function ViewToggle({ options, value, onChange }: { options: Array<{ value: string; label: string }>; value: string; onChange: (value: string) => void }) {
  return <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1" role="group" aria-label="Choose report view">
    {options.map((option) => <button key={option.value} type="button" onClick={() => onChange(option.value)} aria-pressed={value === option.value} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${value === option.value ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>{option.label}</button>)}
  </div>;
}

function PeriodChart({ rows, granularity }: { rows: MonthlyReport["rows"]; granularity: string }) {
  const safeRows = rows ?? [];
  const currencies = Array.from(new Set(safeRows.map((row) => row?.currency).filter((currency): currency is string => Boolean(currency)))).sort();
  return <div className="space-y-5">{currencies.map((currencyCode) => {
    const currencyRows = safeRows.filter((row) => row?.currency === currencyCode);
    const width = Math.max(760, currencyRows.length * 82);
    const height = 310;
    const left = 62;
    const right = 22;
    const top = 24;
    const bottom = 54;
    const chartHeight = height - top - bottom;
    const chartWidth = width - left - right;
    const maxValue = Math.max(1, ...currencyRows.flatMap((row) => [Number(row?.debit_total), Number(row?.credit_total)]));
    const groupWidth = chartWidth / Math.max(1, currencyRows.length);
    const barWidth = Math.min(22, groupWidth * 0.3);
    return <section key={currencyCode} className="overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/70 p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold text-slate-950">{currencyCode} cash flow</h3><p className="mt-0.5 text-xs text-slate-500">{currencyRows.length} reporting periods</p></div><div className="flex gap-4 text-xs"><span className="flex items-center gap-2 text-slate-600"><i className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> Money out</span><span className="flex items-center gap-2 text-slate-600"><i className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Money in</span></div></div>
      <div className="overflow-x-auto"><svg role="img" aria-label={`${currencyCode} money out and money in by period`} viewBox={`0 0 ${width} ${height}`} className="h-auto w-full min-w-[760px] overflow-visible">
        <defs><linearGradient id={`debit-${currencyCode}`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#818cf8" /><stop offset="1" stopColor="#4f46e5" /></linearGradient><linearGradient id={`credit-${currencyCode}`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#6ee7b7" /><stop offset="1" stopColor="#059669" /></linearGradient></defs>
        {Array.from({ length: 5 }, (_, index) => { const y = top + chartHeight * index / 4; const value = maxValue * (1 - index / 4); return <g key={index}><line x1={left} x2={width - right} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray={index === 4 ? "0" : "4 5"} /><text x={left - 10} y={y + 4} textAnchor="end" className="fill-slate-400" fontSize="10">{formatCompact(value)}</text></g>; })}
        {currencyRows.map((row, index) => { const center = left + groupWidth * (index + 0.5); const debitHeight = Number(row?.debit_total) / maxValue * chartHeight; const creditHeight = Number(row?.credit_total) / maxValue * chartHeight; const periodStart = row?.period_start ?? ""; return <g key={`${periodStart}-${index}`}>
          <rect className="chart-column" x={center - barWidth - 2} y={top + chartHeight - debitHeight} width={barWidth} height={debitHeight} rx="5" fill={`url(#debit-${currencyCode})`}><title>{periodStart}: money out {formatMoney(currencyCode, row?.debit_total)}</title></rect>
          <rect className="chart-column" x={center + 2} y={top + chartHeight - creditHeight} width={barWidth} height={creditHeight} rx="5" fill={`url(#credit-${currencyCode})`}><title>{periodStart}: money in {formatMoney(currencyCode, row?.credit_total)}</title></rect>
          <text x={center} y={height - 27} textAnchor="middle" className="fill-slate-500" fontSize="10">{granularity === "year" ? periodStart.slice(0, 4) : periodStart.slice(0, 7)}</text>
          <text x={center} y={height - 10} textAnchor="middle" className="fill-slate-400" fontSize="9">{row?.count ?? "—"} rows</text>
        </g>; })}
      </svg></div>
    </section>;
  })}</div>;
}

function formatCompact(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}m`;
  if (value >= 10_000) return `${(value / 1_000).toFixed(0)}k`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return value.toFixed(0);
}

function PeriodTable({ title, report, loading, view, onViewChange }: { title: string; report: MonthlyReport | null; loading: boolean; view: "chart" | "table"; onViewChange: (view: "chart" | "table") => void }) {
  const rows = report?.rows ?? [];
  const totalsRows = report?.totals ?? [];
  const undatedRows = report?.undated ?? [];
  return (
    <Card title={title}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><div className="text-sm font-semibold text-slate-900">Cash flow over time</div><p className="mt-0.5 text-xs text-slate-500">Compare money out and money in for each period. Currency totals stay separate.</p></div>
        <ViewToggle options={[{ value: "chart", label: "Chart" }, { value: "table", label: "Table" }]} value={view} onChange={(value) => onViewChange(value as "chart" | "table")} />
      </div>
      {loading ? view === "chart" ? <ChartSkeleton /> : <ReportSkeleton /> : !report || rows.length === 0 ? <Empty>No rows for the selected filters.</Empty> : (
        view === "chart" ? <><div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{totalsRows.map((totals, index) => totals ? <div key={totals?.currency ?? index} className="rounded-xl border border-slate-200/80 bg-white px-4 py-3"><div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wider text-slate-500">{totals?.currency ?? "—"} · period total</span><Badge tone="blue">{totals?.count ?? "—"} rows</Badge></div><div className="mt-3 grid grid-cols-3 gap-2"><div><div className="text-[10px] uppercase tracking-wide text-indigo-500">Out</div><div className="mt-1 truncate font-mono text-sm font-semibold text-indigo-900">{formatMoney(totals?.currency, totals?.debit_total)}</div></div><div><div className="text-[10px] uppercase tracking-wide text-emerald-600">In</div><div className="mt-1 truncate font-mono text-sm font-semibold text-emerald-900">{formatMoney(totals?.currency, totals?.credit_total)}</div></div><div><div className="text-[10px] uppercase tracking-wide text-slate-400">Net</div><div className="mt-1 truncate font-mono text-sm font-semibold text-slate-800">{formatMoney(totals?.currency, totals?.net_total)}</div></div></div></div> : null)}</div><PeriodChart rows={rows} granularity={report?.granularity ?? ""} /></> : <div className="overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-slate-500"><tr><th className="py-2 pr-3">Period</th><th className="py-2 pr-3">BS</th><th className="py-2 pr-3">Cur</th><th className="py-2 pr-3">Count</th><th className="py-2 pr-3">Qty</th><th className="py-2 pr-3">Amount total</th><th className="py-2 pr-3">Debit / Buy</th><th className="py-2 pr-3">Credit / Sell</th><th className="py-2">Net</th></tr></thead>
            <tbody>
              {rows.map((r, i) => r ? (
                <tr key={`${r?.period_start ?? "unknown"}-${r?.currency ?? "unknown"}-${i}`} className="border-t border-slate-100">
                  <td className="py-2 pr-3 font-medium">{r?.period_start ?? "—"}</td>
                  <td className="py-2 pr-3 text-slate-600">{r?.period_start_bs ?? "-"}</td>
                  <td className="py-2 pr-3">{r?.currency ?? "—"}</td>
                  <td className="py-2 pr-3">{r?.count ?? "—"}</td>
                  <td className="py-2 pr-3">{r?.quantity_total ?? "—"}</td>
                  <td className="py-2 pr-3 font-mono font-semibold">{formatMoney(r?.currency, r?.amount_total)}</td>
                  <td className="py-2 pr-3">{formatOptionalMoney(r?.currency, r?.debit_total)}</td>
                  <td className="py-2 pr-3">{formatOptionalMoney(r?.currency, r?.credit_total)}</td>
                  <td className="py-2 font-medium">{formatMoney(r?.currency, r?.net_total)}</td>
                </tr>
              ) : null)}
              {totalsRows.map((totals, index) => totals ? (
                <tr key={`total-${totals?.currency ?? index}`} className="border-t-2 border-slate-300 bg-slate-50 font-semibold">
                  <td className="py-2 pr-3" colSpan={2}>Total</td>
                  <td className="py-2 pr-3">{totals?.currency ?? "—"}</td>
                  <td className="py-2 pr-3">{totals?.count ?? "—"}</td>
                  <td className="py-2 pr-3">{totals?.quantity_total ?? "—"}</td>
                  <td className="py-2 pr-3 font-mono">{formatMoney(totals?.currency, totals?.amount_total)}</td>
                  <td className="py-2 pr-3">{formatOptionalMoney(totals?.currency, totals?.debit_total)}</td>
                  <td className="py-2 pr-3">{formatOptionalMoney(totals?.currency, totals?.credit_total)}</td>
                  <td className="py-2 font-mono">{formatMoney(totals?.currency, totals?.net_total)}</td>
                </tr>
              ) : null)}
            </tbody>
          </table>
        </div>
      )}
      {undatedRows.length > 0 ? <div className="mt-4 text-sm text-slate-600">Undated: {undatedRows.map((u) => `${u?.currency} count ${u?.count} net ${u?.net_total}`).join(" | ")}</div> : null}
    </Card>
  );
}

function ItemsTable({ report, loading, view, onViewChange, chartStyle, onChartStyleChange, chartCurrency, onChartCurrencyChange, ranking, itemLimit }: {
  report: ItemReport | null;
  loading: boolean;
  view: ItemView;
  onViewChange: (view: ItemView) => void;
  chartStyle: "bars" | "share";
  onChartStyleChange: (style: "bars" | "share") => void;
  chartCurrency: string;
  onChartCurrencyChange: (currency: string) => void;
  ranking: "most_spent" | "least_spent";
  itemLimit: string;
}) {
  const reportRows = (report?.rows ?? []).filter((row) => row != null);
  const undatedRows = (report?.undated ?? []).filter((row) => row != null);
  const currencies = Array.from(new Set(reportRows.map((row) => row?.currency).filter((currency): currency is string => Boolean(currency)))).sort();
  const activeChartCurrency = currencies.includes(chartCurrency) ? chartCurrency : "all";
  const chartRows = activeChartCurrency === "all"
    ? reportRows
    : reportRows.filter((row) => row?.currency === activeChartCurrency);
  return (
    <Card title="Item spend ranking">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-slate-950">{reportRows.length} ranked items</div>
          <p className="mt-0.5 text-xs text-slate-500">Ranked by purchase value, grouped by currency where conversion is not selected.</p>
        </div>
        <ViewToggle options={[{ value: "chart", label: "Chart" }, { value: "cards", label: "Cards" }, { value: "table", label: "Table" }]} value={view} onChange={(value) => onViewChange(value as ItemView)} />
      </div>
      {report?.display_currency ? <div className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-950"><span className="font-semibold">Converted to {report?.display_currency}</span><span className="text-indigo-800">Historical rates from {report?.exchange_rate_provider ?? "exchange rate provider"}</span></div> : null}
      {loading ? view === "chart" ? <ChartSkeleton /> : <ReportSkeleton /> : reportRows.length === 0 ? <Empty>No item rows for the selected filters.</Empty> : (
        view === "chart" ? <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1"><button type="button" onClick={() => onChartStyleChange("bars")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${chartStyle === "bars" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500"}`}>Ranked bars</button><button type="button" onClick={() => onChartStyleChange("share")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${chartStyle === "share" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500"}`}>Spend share</button></div>
            {currencies.length > 1 ? <label className="flex items-center gap-2 text-xs font-medium text-slate-500">Currency <Select className="min-w-28" value={activeChartCurrency} onChange={(event) => onChartCurrencyChange(event.target.value)}><option value="all">All currencies</option>{currencies.map((code) => <option key={code}>{code}</option>)}</Select></label> : null}
          </div>
          <ItemCharts rows={chartRows} style={chartStyle} ranking={ranking} itemLimit={itemLimit} />
        </> : view === "cards" ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{reportRows.map((row, index) => <ItemSpendCard key={`${row?.item_id ?? row?.normalized_name}-${row?.currency}-${index}`} row={row} rank={index + 1} converted={Boolean(report?.display_currency)} />)}</div> : <div className="overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-slate-500"><tr><th className="py-2 pr-3">Item</th><th className="py-2 pr-3">Cur</th><th className="py-2 pr-3">Count</th><th className="py-2 pr-3">Qty</th><th className="py-2 pr-3">Money out</th><th className="py-2 pr-3">Money in</th><th className="py-2">Net</th></tr></thead>
            <tbody>
              {reportRows.map((r, i) => (
                <tr key={`${r?.item_id ?? r?.normalized_name}-${r?.currency}-${i}`} className="border-t border-slate-100">
                  <td className="py-2 pr-3">
                    <div className="font-medium">
                      {r?.item_id ? <Link className="hover:underline" href={`/items?item_id=${r.item_id}`}>{r?.name}</Link> : r?.name}
                    </div>
                    <div className="text-xs text-slate-500">{r?.normalized_name}{r?.unit_token ? ` · ${r.unit_token}` : ""}{report?.display_currency && r?.source_currencies?.length ? ` · from ${r.source_currencies.join(", ")}` : ""}</div>
                  </td>
                  <td className="py-2 pr-3">{r?.currency ?? "—"}</td>
                  <td className="py-2 pr-3">{r?.count ?? "—"}</td>
                  <td className="py-2 pr-3">{r?.quantity_total ?? "—"}</td>
                  <td className="py-2 pr-3 font-mono font-semibold">{formatMoney(r?.currency, r?.debit_total)}</td>
                  <td className="py-2 pr-3 font-mono">{formatMoney(r?.currency, r?.credit_total)}</td>
                  <td className="py-2 font-mono font-medium">{formatMoney(r?.currency, r?.net_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {undatedRows.length > 0 ? <div className="mt-4 text-sm text-slate-600">Undated: {undatedRows.map((u) => `${u?.currency} count ${u?.count} net ${u?.net_total}`).join(" | ")}</div> : null}
    </Card>
  );
}

function ItemCharts({ rows, style, ranking, itemLimit }: { rows: ItemReport["rows"]; style: "bars" | "share"; ranking: "most_spent" | "least_spent"; itemLimit: string }) {
  const safeRows = rows ?? [];
  const currencies = Array.from(new Set(safeRows.map((row) => row?.currency).filter((currency): currency is string => Boolean(currency)))).sort();
  return <div className="space-y-5">{currencies.map((currencyCode) => {
    const currencyRows = safeRows.filter((row) => row?.currency === currencyCode).sort((a, b) => ranking === "least_spent" ? Number(a?.debit_total) - Number(b?.debit_total) : Number(b?.debit_total) - Number(a?.debit_total));
    const top = currencyRows.slice(0, itemLimit ? Number(itemLimit) : style === "share" ? 7 : 12);
    const total = currencyRows.reduce((sum, row) => sum + Math.max(0, Number(row?.debit_total)), 0);
    if (style === "share") {
      const palette = ["#4f46e5", "#0f766e", "#f59e0b", "#ec4899", "#06b6d4", "#84cc16", "#8b5cf6"];
      let progress = 0;
      const stops = top.map((row, index) => { const start = progress; progress += total ? Math.max(0, Number(row?.debit_total)) / total * 100 : 0; return `${palette[index % palette.length]} ${start}% ${progress}%`; });
      if (currencyRows.length > top.length && total) stops.push(`#cbd5e1 ${progress}% 100%`);
      return <section key={currencyCode} className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/70 p-5">
        <div className="mb-5"><h3 className="font-semibold text-slate-950">{currencyCode} spending mix</h3><p className="mt-0.5 text-xs text-slate-500">Share of purchase value across {currencyRows.length} items</p></div>
        <div className="flex flex-col items-center gap-7 md:flex-row">
          <div className="relative h-52 w-52 shrink-0 rounded-full shadow-inner" style={{ background: `conic-gradient(${stops.join(", ") || "#e2e8f0 0% 100%"})` }} role="img" aria-label={`${currencyCode} purchase value share by item`}>
            <div className="absolute inset-[22%] flex flex-col items-center justify-center rounded-full bg-white text-center shadow-sm"><span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Total spend</span><span className="mt-1 max-w-full px-2 text-sm font-bold text-slate-950">{formatMoney(currencyCode, String(total))}</span></div>
          </div>
          <div className="grid w-full gap-x-6 gap-y-3 sm:grid-cols-2">{top.map((row, index) => <div key={`${row?.normalized_name}-${index}`} className="flex min-w-0 items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: palette[index % palette.length] }} /><div className="min-w-0 flex-1"><div className="truncate text-sm font-medium text-slate-800">{row?.name}</div><div className="text-xs text-slate-500">{total ? (Number(row?.debit_total) / total * 100).toFixed(1) : "0.0"}% of spend</div></div><span className="shrink-0 font-mono text-xs font-semibold text-slate-700">{formatMoney(currencyCode, row?.debit_total)}</span></div>)}{currencyRows.length > top.length ? <div className="text-xs text-slate-500">Other {currencyRows.length - top.length} items account for {((1 - top.reduce((sum, row) => sum + Number(row?.debit_total), 0) / (total || 1)) * 100).toFixed(1)}%.</div> : null}</div>
        </div>
      </section>;
    }
    const width = 900;
    const rowHeight = 43;
    const height = Math.max(170, top.length * rowHeight + 44);
    const labelWidth = 190;
    const amountWidth = 104;
    const chartWidth = width - labelWidth - amountWidth - 20;
    const maxValue = Math.max(1, ...top.map((row) => Number(row?.debit_total)));
    return <section key={currencyCode} className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/70 p-4 sm:p-5">
      <div className="mb-2"><h3 className="font-semibold text-slate-950">{currencyCode} · item spend</h3><p className="mt-0.5 text-xs text-slate-500">{ranking === "least_spent" ? "Lowest" : "Top"} {top.length} of {currencyRows.length} items by money out</p></div>
      <div className="overflow-x-auto"><svg role="img" aria-label={`Top items by ${currencyCode} spending`} viewBox={`0 0 ${width} ${height}`} className="h-auto w-full min-w-[700px]">
        <defs><linearGradient id={`item-bar-${currencyCode}`} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#6366f1" /><stop offset="1" stopColor="#8b5cf6" /></linearGradient></defs>
        {top.map((row, index) => { const y = 24 + index * rowHeight; const barWidth = Math.max(2, Number(row?.debit_total) / maxValue * chartWidth); const itemName = row?.name ?? ""; return <g key={`${row?.normalized_name}-${index}`}>
          <text x={labelWidth - 12} y={y + 15} textAnchor="end" className="fill-slate-700" fontSize="12">{itemName.length > 25 ? `${itemName.slice(0, 24)}…` : itemName}<title>{itemName}</title></text>
          <rect x={labelWidth} y={y} width={chartWidth} height="21" rx="10.5" fill="#f1f5f9" />
          <rect className="chart-column" x={labelWidth} y={y} width={barWidth} height="21" rx="10.5" fill={`url(#item-bar-${currencyCode})`}><title>{itemName}: {formatMoney(currencyCode, row?.debit_total)}</title></rect>
          <text x={labelWidth + chartWidth + 12} y={y + 15} className="fill-slate-600" fontSize="11">{formatAmount(row?.debit_total)}</text>
        </g>; })}
      </svg></div>
    </section>;
  })}</div>;
}

function ItemSpendCard({ row, rank, converted }: { row: ItemReport["rows"][number]; rank: number; converted: boolean }) {
  return <article className="group rounded-2xl border border-slate-200/80 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-950/5">
    <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-start gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-indigo-50 text-xs font-bold text-indigo-700">{String(rank).padStart(2, "0")}</span><div className="min-w-0"><div className="truncate font-semibold text-slate-950">{row?.item_id ? <Link className="hover:text-indigo-700" href={`/items?item_id=${row.item_id}`}>{row?.name}</Link> : row?.name}</div><div className="mt-0.5 truncate text-xs text-slate-500">{row?.normalized_name}{row?.unit_token ? ` · ${row.unit_token}` : ""}</div></div></div><Badge tone="blue">{row?.currency ?? "—"}</Badge></div>
    <div className="mt-4 rounded-xl bg-gradient-to-r from-indigo-50 to-violet-50 p-3"><div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-500">Money out</div><div className="mt-1 text-xl font-bold tracking-tight text-indigo-950">{formatMoney(row?.currency, row?.debit_total)}</div></div>
    <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4"><div><div className="text-slate-400">Transactions</div><div className="mt-1 font-semibold text-slate-700">{row?.count ?? "—"}</div></div><div><div className="text-slate-400">Quantity</div><div className="mt-1 font-semibold text-slate-700">{row?.quantity_total ?? "—"}</div></div><div><div className="text-slate-400">Money in</div><div className="mt-1 font-mono font-semibold text-emerald-700">{formatAmount(row?.credit_total)}</div></div><div><div className="text-slate-400">Net</div><div className="mt-1 font-mono font-semibold text-slate-700">{formatAmount(row?.net_total)}</div></div></div>
    {converted && row?.source_currencies?.length ? <div className="mt-3 border-t border-slate-100 pt-2 text-[11px] text-slate-400">Converted from {row.source_currencies.join(", ")} using historical rates</div> : null}
  </article>;
}

function ReportSkeleton() {
  return <div aria-label="Loading report" className="animate-pulse space-y-3">{[0, 1, 2, 3, 4].map((row) => <div key={row} className="h-12 rounded-lg bg-slate-100" />)}</div>;
}

function ChartSkeleton() {
  return <div aria-label="Loading charts" className="grid animate-pulse gap-4 xl:grid-cols-2">{[0, 1].map((panel) => <div key={panel} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="h-5 w-40 rounded bg-slate-100" /><div className="mt-2 h-3 w-56 rounded bg-slate-50" /><div className="mt-6 flex h-52 items-end gap-3 border-b border-slate-100 px-5">{[42, 68, 54, 82, 61, 92, 73, 48].map((height, index) => <div key={index} className="flex flex-1 items-end gap-1"><div className="w-1/2 rounded-t-md bg-indigo-100" style={{ height: `${height}%` }} /><div className="w-1/2 rounded-t-md bg-emerald-100" style={{ height: `${Math.max(20, height - 18)}%` }} /></div>)}</div></div>)}</div>;
}
