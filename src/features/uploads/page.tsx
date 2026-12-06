"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { ApiResponse, UploadBatch } from "@/lib/types";
import { Badge, Button, Card, Empty, ErrorBox, Input, PageHeader, Select, statusTone } from "@/components/ui";

export default function UploadsFeaturePage() {
  const [files, setFiles] = useState<FileList | null>(null);
  const [hintDateSystem, setHintDateSystem] = useState("auto");
  const [hintCurrency, setHintCurrency] = useState("");
  const [hintDirection, setHintDirection] = useState("");
  const [hintDate, setHintDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<UploadBatch | null>(null);
  const [batches, setBatches] = useState<UploadBatch[]>([]);
  const [loadingBatches, setLoadingBatches] = useState(true);
  const [selectedNames, setSelectedNames] = useState<string[]>([]);

  async function loadBatches() {
    const res = await api.get<ApiResponse<UploadBatch[]>>("/api/v1/uploads/batches?page=1&page_size=20");
    if (!res?.data) throw new Error("Upload batches response is missing data");
    setBatches(res.data);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get<ApiResponse<UploadBatch[]>>("/api/v1/uploads/batches?page=1&page_size=20");
        if (!res?.data) throw new Error("Upload batches response is missing data");
        if (!cancelled) { setBatches(res.data); setLoadingBatches(false); }
      } catch (e) {
        if (!cancelled) { setError(e instanceof Error ? e.message : "Failed to load batches"); setLoadingBatches(false); }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!files || files.length === 0) { setError("Select at least one file."); return; }
    setBusy(true); setError(null);
    try {
      const form = new FormData();
      Array.from(files).forEach((f) => form.append("files", f));
      if (hintDateSystem) form.append("hint_date_system", hintDateSystem);
      if (hintCurrency) form.append("hint_currency", hintCurrency);
      if (hintDirection) form.append("hint_direction", hintDirection);
      if (hintDate) form.append("hint_date", hintDate);
      const res = await api.upload<ApiResponse<UploadBatch>>("/api/v1/uploads", form);
      if (!res?.data) throw new Error("Upload response is missing batch data");
      setResult(res.data);
      await loadBatches();
      setFiles(null);
      setSelectedNames([]);
      (e.target as HTMLFormElement).reset();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="Uploads" subtitle="Upload CSV/XLS/XLSX/PDF/images. Each file is processed independently." />
      {error ? <div className="mb-4"><ErrorBox message={error} /></div> : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="New upload batch">
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Files</label>
              <Input type="file" multiple accept=".csv,.xls,.xlsx,.pdf,.png,.jpg,.jpeg,.tif,.tiff,.webp,.bmp" onChange={(e) => { setFiles(e.target.files); setSelectedNames(Array.from(e.target.files ?? []).map((file) => file.name)); }} />
              {selectedNames.length ? <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 text-sm text-indigo-950"><div className="font-semibold">{selectedNames.length} file{selectedNames.length === 1 ? "" : "s"} ready</div><ul className="mt-2 max-h-24 space-y-1 overflow-auto text-xs text-indigo-800">{selectedNames.map((name, i) => <li key={`${name}-${i}`} className="truncate">{name}</li>)}</ul></div> : null}
              <p className="mt-1 text-xs text-slate-500">Supported: csv, xls, xlsx, pdf, png, jpg, jpeg, tif, tiff, webp, bmp.</p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm text-slate-700">Date system hint</label>
                <Select value={hintDateSystem} onChange={(e) => setHintDateSystem(e.target.value)}>
                  <option value="auto">auto</option>
                  <option value="ad">AD</option>
                  <option value="bs">BS</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-sm text-slate-700">Currency hint</label>
                <Input value={hintCurrency} onChange={(e) => setHintCurrency(e.target.value)} placeholder="NPR" />
              </div>
              <div>
                <label className="mb-1 block text-sm text-slate-700">Direction hint</label>
                <Select value={hintDirection} onChange={(e) => setHintDirection(e.target.value)}>
                  <option value="">(none)</option>
                  <option value="debit">debit</option>
                  <option value="credit">credit</option>
                  <option value="bought">bought</option>
                  <option value="sold">sold</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-sm text-slate-700">Date hint</label>
                <Input value={hintDate} onChange={(e) => setHintDate(e.target.value)} placeholder="YYYY-MM-DD or BS date" />
              </div>
            </div>
            <Button type="submit" tone="primary" disabled={busy}>{busy ? <><span className="mr-2 inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />Uploading {files?.length ?? ""} file{files?.length === 1 ? "" : "s"}…</> : "Upload batch"}</Button>
          </form>
        </Card>

        <Card title="Last upload result">
          {!result ? <Empty>Upload files to see per-file results.</Empty> : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">Batch {String(result?.batch_id || result?.id || "").slice(0, 8)}</span>
                <Badge tone={statusTone(result?.status ?? "unknown")}>{result?.status}</Badge>
              </div>
              <div className="overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-slate-500"><tr><th className="py-2 pr-3">File</th><th className="py-2 pr-3">Status</th><th className="py-2">Detail</th></tr></thead>
                  <tbody>
                    {(result?.items ?? []).map((item, index) => (
                      <tr key={item?.batch_item_id ?? index} className="border-t border-slate-100">
                        <td className="py-2 pr-3">{item?.original_filename}</td>
                        <td className="py-2 pr-3"><Badge tone={statusTone(item?.status ?? "unknown")}>{item?.status}</Badge></td>
                        <td className="py-2 text-slate-600">{item?.error || (item?.duplicate_of_document_id ? `Duplicate of ${item.duplicate_of_document_id.slice(0, 8)}` : item?.document_id ? `Document ${item.document_id.slice(0, 8)}` : "-")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className="mt-6">
        <Card title="Recent batches">
          {loadingBatches ? <div aria-label="Loading upload batches" className="animate-pulse space-y-3">{[0, 1, 2].map((row) => <div key={row} className="h-12 rounded-lg bg-slate-100" />)}</div> : (batches?.length ?? 0) === 0 ? <Empty>No batches yet.</Empty> : (
            <div className="overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-slate-500"><tr><th className="py-2 pr-3">Batch</th><th className="py-2 pr-3">Status</th><th className="py-2 pr-3">Files</th><th className="py-2 pr-3">Created</th><th className="py-2">Finished</th></tr></thead>
                <tbody>
                  {(batches ?? []).map((b, index) => {
                    const id = String(b?.batch_id || b?.id || index);
                    return (
                      <tr key={id} className="border-t border-slate-100">
                        <td className="py-2 pr-3 font-mono text-xs">{id.slice(0, 8)}</td>
                        <td className="py-2 pr-3"><Badge tone={statusTone(b?.status ?? "unknown")}>{b?.status}</Badge></td>
                        <td className="py-2 pr-3">{b?.file_count ?? b?.total_files ?? "-"}</td>
                        <td className="py-2 pr-3 text-slate-600">{b?.created_at ? new Date(b.created_at).toLocaleString() : "-"}</td>
                        <td className="py-2 text-slate-600">{b?.finished_at ? new Date(b.finished_at).toLocaleString() : "-"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
