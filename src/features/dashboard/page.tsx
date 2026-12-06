"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { ApiResponse, ItemReport, ItemReportRow, MonthlyReport, Settings } from "@/lib/types";
import { Card, Empty, ErrorBox, PageHeader, Select, Stat } from "@/components/ui";

type Health = {
  status: string;
  database: string;
  version: string;
  environment: string;
  auth_enabled: boolean;
  timestamp: string;
};

type SpendResult =
  | { limit: string; data: { mostSpent: ItemReport; leastSpent: ItemReport } }
  | { limit: string; error: string };

export default function DashboardFeaturePage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [monthly, setMonthly] = useState<MonthlyReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [itemLimit, setItemLimit] = useState("5");
  const [showLeastSpent, setShowLeastSpent] = useState(true);
  const [spendResult, setSpendResult] = useState<SpendResult | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [h, s, m] = await Promise.all([
          api.get<Health>("/health"),
          api.get<ApiResponse<Settings>>("/api/v1/settings"),
          api.get<ApiResponse<MonthlyReport>>("/api/v1/reports/monthly").catch(() => null),
        ]);
        if (!h || !s?.data) throw new Error("Dashboard response is missing health or settings data");
        setHealth(h ?? null);
        setSettings(s.data);
        setMonthly(m?.data ?? null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load dashboard");
      }
    })();
  }, []);

  useEffect(() => {
    let cancelled = false;

    void Promise.all([
      api.get<ApiResponse<ItemReport>>(`/api/v1/reports/items?limit=${itemLimit}&ranking=most_spent`),
      api.get<ApiResponse<ItemReport>>(`/api/v1/reports/items?limit=${itemLimit}&ranking=least_spent`),
    ])
      .then(([most, least]) => {
        if (cancelled) return;
        if (!most?.data || !least?.data) throw new Error("Item spending response is missing report data");
        setSpendResult({ limit: itemLimit, data: { mostSpent: most?.data, leastSpent: least?.data } });
      })
      .catch((cause: unknown) => {
        if (!cancelled) setSpendResult({ limit: itemLimit, error: cause instanceof Error ? cause.message : "Failed to load item spending" });
      });

    return () => { cancelled = true; };
  }, [itemLimit]);

  const currentSpendResult = spendResult?.limit === itemLimit ? spendResult : null;
  const spendLoading = currentSpendResult === null;
  const spendError = currentSpendResult && "error" in currentSpendResult ? currentSpendResult.error : null;
  const mostSpent = currentSpendResult && "data" in currentSpendResult ? currentSpendResult.data?.mostSpent ?? null : null;
  const leastSpent = currentSpendResult && "data" in currentSpendResult ? currentSpendResult.data?.leastSpent ?? null : null;

  const totals = monthly?.rows?.reduce(
    (acc, row) => {
      acc.debit += Number(row?.debit_total);
      acc.credit += Number(row?.credit_total);
      acc.net += Number(row?.net_total);
      return acc;
    },
    { debit: 0, credit: 0, net: 0 },
  );

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Overview of your workspace." />
      {error ? <ErrorBox message={error} /> : null}

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Stat label="API status" value={health?.status ?? "…"} />
        <Stat label="Database" value={health?.database ?? "…"} />
        <Stat label="Environment" value={health?.environment ?? "…"} />
        <Stat label="Auto-merge exact" value={settings ? (settings?.auto_merge_exact ? "On" : "Off") : "…"} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Monthly snapshot (all time)">
          {!monthly ? (
            <div className="text-sm text-slate-500">No report data yet.</div>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-3 gap-3">
                <div><div className="text-slate-500">Debit</div><div className="font-semibold">{totals?.debit.toFixed(2)}</div></div>
                <div><div className="text-slate-500">Credit</div><div className="font-semibold">{totals?.credit.toFixed(2)}</div></div>
                <div><div className="text-slate-500">Net</div><div className="font-semibold">{totals?.net.toFixed(2)}</div></div>
              </div>
              <div className="text-slate-500">Periods: {monthly?.rows?.length ?? 0} · Undated buckets: {monthly?.undated?.length ?? 0}</div>
            </div>
          )}
        </Card>

        <Card title="Workspace settings">
          {!settings ? (
            <div className="text-sm text-slate-500">Loading…</div>
          ) : (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div><dt className="text-slate-500">Workspace email</dt><dd className="font-medium">{settings?.email}</dd></div>
              <div><dt className="text-slate-500">Authentication</dt><dd className="font-medium">{settings?.auth_enabled ? "Enabled" : "Disabled"}</dd></div>
              <div><dt className="text-slate-500">Auto-merge exact</dt><dd className="font-medium">{settings?.auto_merge_exact ? "On" : "Off"}</dd></div>
              <div><dt className="text-slate-500">Workspace user ID</dt><dd className="font-medium">{settings?.user_id}</dd></div>
            </dl>
          )}
        </Card>
      </div>

      <Card className="mt-6" title="Monthly spending activity">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-500">Money out over time, shown separately for each currency.</p>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">Last 12 periods</span>
        </div>
        <MonthlySpendTrend report={monthly} />
      </Card>

      <Card className="mt-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-950">Spending by item</h2>
            <p className="mt-1 text-sm text-slate-500">Compare purchase totals across your highest and lowest spend items.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-600" htmlFor="dashboard-item-limit">
              Items per chart
              <Select id="dashboard-item-limit" className="w-28" value={itemLimit} onChange={(event) => setItemLimit(event.target.value)}>
                <option value="5">5 items</option>
                <option value="10">10 items</option>
                <option value="20">20 items</option>
              </Select>
            </label>
            <button
              type="button"
              role="switch"
              aria-checked={showLeastSpent}
              onClick={() => setShowLeastSpent((visible) => !visible)}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              Least spent
              <span aria-hidden="true" className={`inline-flex h-6 w-11 items-center rounded-full transition-colors ${showLeastSpent ? "bg-indigo-600" : "bg-slate-300"}`}>
                <span className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${showLeastSpent ? "translate-x-5" : "translate-x-0.5"}`} />
              </span>
            </button>
          </div>
        </div>
        {spendError ? <div className="mb-4"><ErrorBox message={spendError} /></div> : null}
        {spendLoading ? (
          <div aria-label="Loading item spending charts" className="grid animate-pulse gap-4 xl:grid-cols-2">
            {[0, 1].map((panel) => <div key={panel} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5"><div className="h-5 w-36 rounded bg-slate-200" /><div className="mt-5 space-y-4">{[0, 1, 2, 3, 4].map((row) => <div key={row} className="h-8 rounded bg-slate-100" />)}</div></div>)}
          </div>
        ) : !spendError ? (
          <div className={`grid gap-4 ${showLeastSpent ? "xl:grid-cols-2" : ""}`}>
            <ItemSpendChart title="Most spent" report={mostSpent} ranking="most_spent" />
            {showLeastSpent ? <ItemSpendChart title="Least spent" report={leastSpent} ranking="least_spent" /> : null}
          </div>
        ) : null}
        <div className="mt-4 text-xs text-slate-400">Amounts are grouped by currency; only purchase totals are ranked.</div>
      </Card>
    </div>
  );
}

function MonthlySpendTrend({ report }: { report: MonthlyReport | null }) {
  const rows = report?.rows ?? [];
  if (rows.length === 0) {
    return <Empty>No monthly spending data available yet.</Empty>;
  }

  const currencies = Array.from(new Set(rows.map((row) => row?.currency).filter((currency): currency is string => Boolean(currency)))).sort();
  const colors = ["#4f46e5", "#0f766e", "#db2777", "#d97706"];

  return (
    <div className="space-y-5">
      {currencies.map((currency, currencyIndex) => {
        const currencyRows = rows
          .filter((row) => row?.currency === currency)
          .sort((a, b) => (a?.period_start ?? "").localeCompare(b?.period_start ?? ""))
          .slice(-12);
        const values = currencyRows.map((row) => {
          const value = Number(row?.debit_total);
          return Number.isFinite(value) ? Math.max(0, value) : 0;
        });
        const maxValue = Math.max(1, ...values);
        const color = colors[currencyIndex % colors.length];
        const width = 900;
        const height = 280;
        const left = 126;
        const right = 22;
        const top = 20;
        const bottom = 48;
        const chartWidth = width - left - right;
        const chartHeight = height - top - bottom;
        const baseline = top + chartHeight;
        const points = currencyRows.map((row, index) => {
          const value = values[index];
          return {
            row,
            value,
            x: rows.length === 1 ? left + chartWidth / 2 : left + index / (rows.length - 1) * chartWidth,
            y: top + chartHeight - value / maxValue * chartHeight,
          };
        });
        const linePath = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
        const areaPath = points.length > 0
          ? `M ${points[0].x} ${baseline} ${points.map((point) => `L ${point.x} ${point.y}`).join(" ")} L ${points[points.length - 1].x} ${baseline} Z`
          : "";
        const labelStep = Math.max(1, Math.ceil(points.length / 6));
        const latest = points[points.length - 1];

        return (
          <section key={currency} className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/70 p-4 sm:p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{currency} · monthly outflow</h3>
                <p className="mt-0.5 text-xs text-slate-500">{points.length} periods shown</p>
              </div>
              {latest ? <div className="text-right"><div className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Latest period</div><div className="mt-0.5 text-sm font-bold tabular-nums text-slate-800">{formatSpendAmount(currency, latest.value)}</div></div> : null}
            </div>
            <div className="overflow-x-auto">
              <svg role="img" aria-label={`${currency} monthly spending trend for the last ${points.length} periods`} viewBox={`0 0 ${width} ${height}`} className="h-[260px] w-full min-w-[700px]">
                {[0, 1, 2, 3, 4].map((tick) => {
                  const y = top + tick / 4 * chartHeight;
                  const value = maxValue * (1 - tick / 4);
                  return (
                    <g key={tick}>
                      <line x1={left} y1={y} x2={width - right} y2={y} stroke="#e2e8f0" strokeDasharray="4 5" />
                      <text x={left - 12} y={y + 4} textAnchor="end" fill="#94a3b8" fontSize="10">{formatCompactSpend(currency, value)}</text>
                    </g>
                  );
                })}
                <path d={areaPath} fill={color} fillOpacity=".1" />
                <path className="dashboard-trend-line" pathLength="1" d={linePath} fill="none" stroke={color} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
                {points.map((point, index) => (
                  <g key={`${point.row?.period_start ?? "unknown"}-${index}`}>
                    <circle cx={point.x} cy={point.y} r="8" fill={color} fillOpacity=".12" />
                    <circle cx={point.x} cy={point.y} r="4" fill="white" stroke={color} strokeWidth="2" tabIndex={0} aria-label={`${point.row?.period_start ?? "unknown"}: ${formatSpendAmount(currency, point.value)}`}>
                      <title>{`${point.row?.period_start ?? "unknown"}: ${formatSpendAmount(currency, point.value)}`}</title>
                    </circle>
                    {(index % labelStep === 0 || index === points.length - 1) ? (
                      <text x={point.x} y={height - 12} textAnchor="middle" fill="#94a3b8" fontSize="10">{formatPeriodLabel(point.row?.period_start ?? "")}</text>
                    ) : null}
                  </g>
                ))}
              </svg>
            </div>
          </section>
        );
      })}
    </div>
  );
}

function formatCompactSpend(currency: string, value: number) {
  return `${currency} ${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

function formatPeriodLabel(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { month: "short", year: "2-digit" });
}

function ItemSpendChart({
  title,
  report,
  ranking,
}: {
  title: string;
  report: ItemReport | null;
  ranking: "most_spent" | "least_spent";
}) {
  const rows = (report?.rows ?? []).filter((row) => row != null);
  const currencies = Array.from(new Set(rows.map((row) => row?.currency).filter((currency): currency is string => Boolean(currency)))).sort();

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/70 p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-950">{title}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{rows.length} items · all time</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ranking === "most_spent" ? "bg-indigo-50 text-indigo-700" : "bg-emerald-50 text-emerald-700"}`}>
          {ranking === "most_spent" ? "Highest" : "Lowest"}
        </span>
      </div>
      {rows.length === 0 ? <Empty>No item spending data yet.</Empty> : (
        <div className="space-y-5">
          {currencies.map((currency) => {
            const currencyRows = rows
              .filter((row) => row?.currency === currency)
              .sort((a, b) => ranking === "most_spent"
                ? Number(b?.debit_total) - Number(a?.debit_total)
                : Number(a?.debit_total) - Number(b?.debit_total));
            const slices = currencyRows.map((row, index) => {
              const value = Number(row?.debit_total);
              return {
                row,
                index,
                value: Number.isFinite(value) ? Math.max(0, value) : 0,
              };
            });
            const total = slices.reduce((sum, slice) => sum + slice.value, 0);

            return (
              <div key={currency}>
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">{currency}</span>
                  <span className="text-xs text-slate-400">{currencyRows.length} items</span>
                </div>
                <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
                  {total > 0 ? (
                    <svg
                      role="img"
                      aria-label={`${title} item spending in ${currency}`}
                      viewBox="0 0 200 200"
                      className="h-48 w-48 shrink-0"
                    >
                      {(() => {
                        let angle = -Math.PI / 2;
                        return slices.filter((slice) => slice.value > 0).map((slice) => {
                          const sweep = slice.value / total * Math.PI * 2;
                          const nextAngle = angle + sweep;
                          const color = spendColor(slice.index);
                          const share = slice.value / total * 100;
                          const label = `${slice.row?.name ?? "Unnamed item"}: ${formatSpendAmount(currency, slice.value)} (${share.toFixed(1)}% of spend)`;
                          const path = donutSlicePath(angle, nextAngle);
                          angle = nextAngle;
                          return (
                            <path key={`${slice.row?.item_id ?? slice.row?.normalized_name}-${currency}`} d={path} fill={color} stroke="white" strokeWidth="2" tabIndex={0} aria-label={label}>
                              <title>{label}</title>
                            </path>
                          );
                        });
                      })()}
                      <circle cx="100" cy="100" r="48" fill="white" pointerEvents="none" />
                      <text x="100" y="94" textAnchor="middle" fill="#64748b" fontSize="9" fontWeight="600" letterSpacing="1">TOTAL SPEND</text>
                      <text x="100" y="112" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="700" textLength="82" lengthAdjust="spacingAndGlyphs">{formatSpendAmount(currency, total)}</text>
                    </svg>
                  ) : (
                    <div className="grid h-48 w-48 shrink-0 place-items-center rounded-full border-[24px] border-slate-100 text-center text-xs text-slate-500">
                      No positive spend
                    </div>
                  )}
                  <ol className="w-full space-y-3">
                    {slices.map(({ row, value, index }) => (
                      <ItemSpendLegend
                        key={`${row?.item_id ?? row?.normalized_name}-${currency}`}
                        row={row}
                        rank={index + 1}
                        value={value}
                        total={total}
                        color={spendColor(index)}
                      />
                    ))}
                  </ol>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function ItemSpendLegend({
  row,
  rank,
  value,
  total,
  color,
}: {
  row: ItemReportRow;
  rank: number;
  value: number;
  total: number;
  color: string;
}) {
  const share = total > 0 ? value / total * 100 : 0;

  return (
    <li className="flex min-w-0 items-start gap-2.5 text-sm">
      <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} />
      <span className="w-5 shrink-0 text-right text-[11px] font-semibold tabular-nums text-slate-400">{String(rank).padStart(2, "0")}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          {row?.item_id ? (
            <Link className="truncate font-medium text-slate-700 hover:text-indigo-700" href={`/items?item_id=${row.item_id}`} title={row?.name ?? ""}>{row?.name}</Link>
          ) : <span className="truncate font-medium text-slate-700" title={row?.name ?? ""}>{row?.name}</span>}
          <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-700">{formatSpendAmount(row?.currency ?? "", value)}</span>
        </div>
        <div className="mt-0.5 text-[11px] text-slate-400">{share.toFixed(1)}% of {row?.currency ?? "unknown"} spend</div>
      </div>
    </li>
  );
}

function spendColor(index: number) {
  return `hsl(${(index * 137.508 + 238) % 360} 62% 48%)`;
}

function formatSpendAmount(currency: string, value: number) {
  return `${currency} ${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function donutSlicePath(startAngle: number, endAngle: number) {
  const outerRadius = 88;
  const innerRadius = 52;
  const center = 100;
  const point = (radius: number, angle: number) => ({
    x: (center + radius * Math.cos(angle)).toFixed(3),
    y: (center + radius * Math.sin(angle)).toFixed(3),
  });

  if (endAngle - startAngle >= Math.PI * 2 - 0.000001) {
    return "M 100 12 A 88 88 0 1 1 100 188 A 88 88 0 1 1 100 12 L 100 48 A 52 52 0 1 0 100 152 A 52 52 0 1 0 100 48 Z";
  }

  const outerStart = point(outerRadius, startAngle);
  const outerEnd = point(outerRadius, endAngle);
  const innerEnd = point(innerRadius, endAngle);
  const innerStart = point(innerRadius, startAngle);
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
  return `M ${outerStart.x} ${outerStart.y} A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y} L ${innerEnd.x} ${innerEnd.y} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y} Z`;
}
