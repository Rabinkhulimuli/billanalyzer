"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { ApiResponse, MonthlyReport, Settings } from "@/lib/types";
import { Card, ErrorBox, PageHeader, Stat } from "@/components/ui";

type Health = {
  status: string;
  database: string;
  version: string;
  environment: string;
  auth_enabled: boolean;
  timestamp: string;
};

export default function DashboardFeaturePage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [monthly, setMonthly] = useState<MonthlyReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [h, s, m] = await Promise.all([
          api.get<Health>("/health"),
          api.get<ApiResponse<Settings>>("/api/v1/settings"),
          api.get<ApiResponse<MonthlyReport>>("/api/v1/reports/monthly").catch(() => null),
        ]);
        setHealth(h);
        setSettings(s.data);
        setMonthly(m?.data ?? null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load dashboard");
      }
    })();
  }, []);

  const totals = monthly?.rows.reduce(
    (acc, row) => {
      acc.debit += Number(row.debit_total);
      acc.credit += Number(row.credit_total);
      acc.net += Number(row.net_total);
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
        <Stat label="Auto-merge exact" value={settings ? (settings.auto_merge_exact ? "On" : "Off") : "…"} />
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
              <div className="text-slate-500">Periods: {monthly.rows.length} · Undated buckets: {monthly.undated.length}</div>
            </div>
          )}
        </Card>

        <Card title="Workspace settings">
          {!settings ? (
            <div className="text-sm text-slate-500">Loading…</div>
          ) : (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div><dt className="text-slate-500">Workspace email</dt><dd className="font-medium">{settings.email}</dd></div>
              <div><dt className="text-slate-500">Authentication</dt><dd className="font-medium">{settings.auth_enabled ? "Enabled" : "Disabled"}</dd></div>
              <div><dt className="text-slate-500">Auto-merge exact</dt><dd className="font-medium">{settings.auto_merge_exact ? "On" : "Off"}</dd></div>
              <div><dt className="text-slate-500">Workspace user ID</dt><dd className="font-medium">{settings.user_id}</dd></div>
            </dl>
          )}
        </Card>
      </div>
    </div>
  );
}
