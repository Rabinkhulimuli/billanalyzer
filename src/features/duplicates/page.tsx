"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  ApiResponse,
  MergePreview,
} from "@/lib/types";
import { api } from "@/lib/api";
import { Badge, Button, Card, Empty, ErrorBox, PageHeader, statusTone } from "@/components/ui";
import { fetchPageData, groupByDocument, type DocumentGroup, type PageData } from "./model";

export default function DuplicatesFeaturePage() {
  const [data, setData] = useState<PageData>({
    candidates: [],
    suggestions: [],
    operations: [],
    sources: { documents: [], transactions: [] },
  });
  const [preview, setPreview] = useState<MergePreview | null>(null);
  const [scanResult, setScanResult] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const grouped = useMemo(() => groupByDocument(data), [data]);
  const transactionsById = useMemo(
    () => new Map((data?.sources?.transactions ?? []).filter((transaction) => transaction?.id).map((transaction) => [transaction.id, transaction])),
    [data?.sources?.transactions],
  );
  const documentsById = useMemo(
    () => new Map((data?.sources?.documents ?? []).filter((document) => document?.id).map((document) => [document.id, document])),
    [data?.sources?.documents],
  );

  async function load() {
    const next = await fetchPageData();
    setData(next);
  }

  useEffect(() => {
    let cancelled = false;
    void fetchPageData()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load duplicates");
      });
    return () => { cancelled = true; };
  }, []);

  async function scan() {
    setBusy("scan"); setError(null);
    try {
      const res = await api.post<ApiResponse<Record<string, unknown>>>("/api/v1/duplicates/scan");
      setScanResult(res?.data ?? null);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Scan failed"); }
    finally { setBusy(null); }
  }

  async function reviewCandidate(id: string, status: "confirmed" | "rejected") {
    setBusy(id); setError(null);
    try { await api.patch(`/api/v1/duplicates/${id}`, { status }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Review failed"); }
    finally { setBusy(null); }
  }

  async function previewSuggestion(id: string) {
    setBusy(id + "preview"); setError(null);
    try {
      const res = await api.get<ApiResponse<MergePreview>>(`/api/v1/merge-suggestions/${id}/preview`);
      setPreview(res?.data ?? null);
    } catch (e) { setError(e instanceof Error ? e.message : "Preview failed"); }
    finally { setBusy(null); }
  }

  async function applySuggestion(id: string) {
    setBusy(id + "apply"); setError(null);
    try { await api.post(`/api/v1/merge-suggestions/${id}/apply`, { combine_quantities: false }); await load(); setPreview(null); }
    catch (e) { setError(e instanceof Error ? e.message : "Apply failed"); }
    finally { setBusy(null); }
  }

  async function dismissSuggestion(id: string) {
    setBusy(id + "dismiss"); setError(null);
    try { await api.post(`/api/v1/merge-suggestions/${id}/dismiss`); await load(); if (preview?.suggestion?.id === id) setPreview(null); }
    catch (e) { setError(e instanceof Error ? e.message : "Dismiss failed"); }
    finally { setBusy(null); }
  }

  async function undoOperation(id: string) {
    setBusy(id + "undo"); setError(null);
    try { await api.post(`/api/v1/merge-operations/${id}/undo`); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Undo failed"); }
    finally { setBusy(null); }
  }

  function sourceLabel(id: string | null, kind: string): string {
    if (!id) return "Unknown record";
    if (kind === "transaction" || kind === "row_exact" || kind === "row_fuzzy") {
      const transaction = transactionsById.get(id);
      if (transaction) {
        return `${transaction?.item_name || "Unnamed item"} · ${transaction?.txn_date ?? "undated"} · ${transaction?.line_total ?? "-"} ${transaction?.currency ?? ""}`;
      }
    }
    const document = documentsById.get(id);
    return document ? `${document?.original_filename ?? "Unnamed document"} · ${id.slice(0, 8)}` : id.slice(0, 8);
  }

  function documentTitle(group: DocumentGroup): string {
    if (!group?.document) return "Source document unavailable";
    return `${group.document?.original_filename ?? "Unnamed document"} · ${group?.id ?? "unknown"}`;
  }

  return (
    <div>
      <PageHeader
        title="Duplicates & merges"
        subtitle="Review duplicate candidates, suggestions, and merge history grouped under each source document."
        actions={<Button tone="primary" onClick={() => void scan()} disabled={busy === "scan"}>{busy === "scan" ? "Scanning…" : "Scan now"}</Button>}
      />
      {error ? <div className="mb-4"><ErrorBox message={error} /></div> : null}
      {scanResult ? (
        <div className="mb-6 grid gap-4 md:grid-cols-5">
          {Object.entries(scanResult).map(([key, value]) => (
            <div key={key} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs uppercase tracking-wide text-slate-500">{key.replaceAll("_", " ")}</div>
              <div className="mt-2 text-2xl font-semibold">{String(value)}</div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card title="Records grouped by source document">
            {grouped.groups.length === 0 ? <Empty>No duplicate candidates, suggestions, or merge history.</Empty> : (
              <div className="space-y-5">
                {grouped.groups.map((group) => (
                  <section key={group.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div>
                        {group?.document ? (
                          <a
                            className="font-semibold text-slate-900 hover:underline"
                            href={`/documents?document_id=${group.document?.id ?? group?.id ?? ""}`}
                          >
                            {group.document?.original_filename}
                          </a>
                        ) : <div className="font-semibold text-slate-900">{documentTitle(group)}</div>}
                        <div className="mt-1 break-all font-mono text-xs text-slate-500">Document ID: {group?.id}</div>
                        {group?.document ? (
                          <div className="mt-1 text-xs text-slate-500">
                            {group.document?.uploaded_at ? `Uploaded ${new Date(group.document.uploaded_at).toLocaleString()}` : "Upload date unknown"}
                            {group.document?.batch_id ? ` · Batch ${group.document.batch_id.slice(0, 8)}` : ""}
                          </div>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {group?.candidates?.length ? <Badge tone="amber">{group.candidates.length} candidate(s)</Badge> : null}
                        {group?.suggestions?.length ? <Badge tone="blue">{group.suggestions.length} suggestion(s)</Badge> : null}
                        {group?.operations?.length ? <Badge tone="slate">{group.operations.length} merge(s)</Badge> : null}
                      </div>
                    </div>

                    {group?.suggestions?.length ? (
                      <div className="mb-5">
                        <h3 className="mb-2 text-sm font-semibold">Merge suggestions</h3>
                        <div className="space-y-2">
                          {(group?.suggestions ?? []).map((suggestion, index) => suggestion ? (
                            <div key={`${group?.id}-${suggestion?.id ?? index}`} className="rounded-lg bg-slate-50 p-3 text-sm">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">{suggestion?.kind}</span>
                                  <Badge tone={statusTone(suggestion?.status ?? "unknown")}>{suggestion?.status}</Badge>
                                  <span className="text-slate-500">Score {suggestion?.score?.toFixed(3) ?? "—"}</span>
                                </div>
                                <span className="font-mono text-xs text-slate-500">{(suggestion?.id ?? "").slice(0, 8)}</span>
                              </div>
                              <div className="mt-2 space-y-1 text-xs text-slate-600">
                                {suggestion?.proposed_primary_id ? (
                                  <div>Primary: {sourceLabel(suggestion?.proposed_primary_id ?? null, suggestion?.kind ?? "")}</div>
                                ) : null}
                                {(suggestion?.member_ids ?? []).map((id, index) => (
                                  <div key={id ?? index}>Member: {sourceLabel(id, suggestion?.kind ?? "")}</div>
                                ))}
                              </div>
                              <div className="mt-3 flex flex-wrap gap-2">
                                <Button onClick={() => suggestion?.id && void previewSuggestion(suggestion.id)} disabled={busy !== null || !suggestion?.id}>Preview</Button>
                                <Button tone="primary" onClick={() => suggestion?.id && void applySuggestion(suggestion.id)} disabled={busy !== null || suggestion?.status !== "pending"}>Apply</Button>
                                <Button onClick={() => suggestion?.id && void dismissSuggestion(suggestion.id)} disabled={busy !== null || suggestion?.status !== "pending"}>Dismiss</Button>
                              </div>
                            </div>
                          ) : null)}
                        </div>
                      </div>
                    ) : null}

                    {group?.candidates?.length ? (
                      <div className="mb-5">
                        <h3 className="mb-2 text-sm font-semibold">Duplicate candidates</h3>
                        <div className="space-y-2">
                          {(group?.candidates ?? []).map((candidate, index) => candidate ? (
                            <div key={`${group?.id}-${candidate?.id ?? index}`} className="rounded-lg bg-slate-50 p-3 text-sm">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">{candidate?.kind}</span>
                                  <Badge tone={statusTone(candidate?.status ?? "unknown")}>{candidate?.status}</Badge>
                                  <span className="text-slate-500">Score {candidate?.score?.toFixed(3) ?? "—"}</span>
                                </div>
                                <span className="font-mono text-xs text-slate-500">{(candidate?.id ?? "").slice(0, 8)}</span>
                              </div>
                              <div className="mt-2 space-y-1 break-all text-xs text-slate-600">
                                <div>Primary: {sourceLabel(candidate?.primary_id ?? null, candidate?.kind ?? "")}</div>
                                <div>Duplicate: {sourceLabel(candidate?.duplicate_id ?? null, candidate?.kind ?? "")}</div>
                              </div>
                              <div className="mt-3 flex flex-wrap gap-2">
                                <Button tone="primary" disabled={busy !== null || candidate?.status !== "pending" || !candidate?.id} onClick={() => candidate?.id && void reviewCandidate(candidate.id, "confirmed")}>Confirm</Button>
                                <Button disabled={busy !== null || candidate?.status !== "pending" || !candidate?.id} onClick={() => candidate?.id && void reviewCandidate(candidate.id, "rejected")}>Reject</Button>
                              </div>
                            </div>
                          ) : null)}
                        </div>
                      </div>
                    ) : null}

                    {group?.operations?.length ? (
                      <div>
                        <h3 className="mb-2 text-sm font-semibold">Transaction merge history</h3>
                        <div className="space-y-2">
                          {(group?.operations ?? []).map((operation, index) => operation ? (
                            <div key={`${group?.id}-${operation?.id ?? index}`} className="rounded-lg bg-slate-50 p-3 text-sm">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="font-medium">
                                  {sourceLabel(operation?.primary_id ?? null, "transaction")} · {operation?.member_ids?.length ?? 0} merged row(s)
                                </div>
                                {operation?.undone_at ? <Badge tone="blue">undone</Badge> : (
                                  <Button disabled={busy !== null || !operation?.id} onClick={() => operation?.id && void undoOperation(operation.id)}>
                                    {busy === `${operation?.id}undo` ? "Undoing…" : "Undo merge"}
                                  </Button>
                                )}
                              </div>
                              <div className="mt-1 text-xs text-slate-500">
                                {operation?.applied_at ? `Applied ${new Date(operation.applied_at).toLocaleString()}` : "Applied date unknown"} · operation {(operation?.id ?? "").slice(0, 8)}
                              </div>
                              <div className="mt-2 space-y-1 break-all text-xs text-slate-600">
                                {(operation?.member_ids ?? []).map((id) => <div key={id}>Merged row: {sourceLabel(id, "transaction")}</div>)}
                              </div>
                            </div>
                          ) : null)}
                        </div>
                      </div>
                    ) : null}
                  </section>
                ))}
              </div>
            )}
          </Card>

          {grouped.itemSuggestions.length ? (
            <Card title="Canonical item suggestions">
              <p className="mb-3 text-xs text-slate-500">These suggestions apply to canonical item records rather than rows from one source document.</p>
              <div className="space-y-3">
                {grouped.itemSuggestions.map((suggestion, index) => suggestion ? (
                <div key={suggestion?.id ?? index} className="rounded-lg border border-slate-200 p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium">Score {suggestion?.score?.toFixed(3) ?? "—"}</div>
                    <Badge tone={statusTone(suggestion?.status ?? "unknown")}>{suggestion?.status}</Badge>
                    </div>
                    <div className="mt-2 break-all text-xs text-slate-600">
                    Primary {suggestion?.proposed_primary_id?.slice(0, 8) ?? "-"} · Members {(suggestion?.member_ids ?? []).map((id) => id?.slice(0, 8) ?? "").join(", ")}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                    <Button onClick={() => suggestion?.id && void previewSuggestion(suggestion.id)} disabled={busy !== null || !suggestion?.id}>Preview</Button>
                    <Button tone="primary" onClick={() => suggestion?.id && void applySuggestion(suggestion.id)} disabled={busy !== null || suggestion?.status !== "pending"}>Apply</Button>
                    <Button onClick={() => suggestion?.id && void dismissSuggestion(suggestion.id)} disabled={busy !== null || suggestion?.status !== "pending"}>Dismiss</Button>
                    </div>
                  </div>
                ) : null)}
              </div>
            </Card>
          ) : null}
        </div>

        <Card title="Suggestion preview">
          {!preview ? <Empty>Select a suggestion to preview.</Empty> : (
            <div className="space-y-4 text-sm">
              <div><span className="text-slate-500">Kind:</span> <span className="font-medium">{preview?.kind}</span></div>
              <div><span className="text-slate-500">Primary:</span> <span className="font-mono text-xs">{preview?.suggestion?.proposed_primary_id ?? "-"}</span></div>
              <div>
                <div className="mb-2 font-medium text-slate-800">Conflicts</div>
                {Object.keys(preview?.conflicts ?? {}).length === 0 ? <div className="text-slate-500">No conflicts.</div> : (
                  <pre className="overflow-auto rounded-lg bg-slate-50 p-3 text-xs">{JSON.stringify(preview?.conflicts ?? {}, null, 2)}</pre>
                )}
              </div>
              <div>
                <div className="mb-2 font-medium text-slate-800">Primary record</div>
                <pre className="overflow-auto rounded-lg bg-slate-50 p-3 text-xs">{JSON.stringify(preview?.primary ?? null, null, 2)}</pre>
              </div>
              <div>
                <div className="mb-2 font-medium text-slate-800">Members</div>
                <pre className="max-h-96 overflow-auto rounded-lg bg-slate-50 p-3 text-xs">{JSON.stringify(preview?.members ?? [], null, 2)}</pre>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
