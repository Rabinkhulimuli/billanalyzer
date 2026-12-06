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

  async function loadBatches() {
    const res = await api.get<ApiResponse<UploadBatch[]>>("/api/v1/uploads/batches?page=1&page_size=20");
    setBatches(res.data);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get<ApiResponse<UploadBatch[]>>("/api/v1/uploads/batches?page=1&page_size=20");
        if (!cancelled) setBatches(res.data);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load batches");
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
      setResult(res.data);
      await loadBatches();
      setFiles(null);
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
              <Input type="file" multiple onChange={(e) => setFiles(e.target.files)} />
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
            <Button type="submit" tone="primary" disabled={busy}>{busy ? "Uploading…" : "Upload"}</Button>
          </form>
        </Card>

        <Card title="Last upload result">
          {!result ? <Empty>Upload files to see per-file results.</Empty> : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">Batch {String(result.batch_id || result.id).slice(0, 8)}</span>
                <Badge tone={statusTone(result.status)}>{result.status}</Badge>
              </div>
              <div className="overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-slate-500"><tr><th className="py-2 pr-3">File</th><th className="py-2 pr-3">Status</th><th className="py-2">Detail</th></tr></thead>
                  <tbody>
                    {(result.items ?? []).map((item) => (
                      <tr key={item.batch_item_id} className="border-t border-slate-100">
                        <td className="py-2 pr-3">{item.original_filename}</td>
                        <td className="py-2 pr-3"><Badge tone={statusTone(item.status)}>{item.status}</Badge></td>
                        <td className="py-2 text-slate-600">{item.error || (item.duplicate_of_document_id ? `Duplicate of ${item.duplicate_of_document_id.slice(0, 8)}` : item.document_id ? `Document ${item.document_id.slice(0, 8)}` : "-")}</td>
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
          {batches.length === 0 ? <Empty>No batches yet.</Empty> : (
            <div className="overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-slate-500"><tr><th className="py-2 pr-3">Batch</th><th className="py-2 pr-3">Status</th><th className="py-2 pr-3">Files</th><th className="py-2 pr-3">Created</th><th className="py-2">Finished</th></tr></thead>
                <tbody>
                  {batches.map((b) => {
                    const id = String(b.batch_id || b.id);
                    return (
                      <tr key={id} className="border-t border-slate-100">
                        <td className="py-2 pr-3 font-mono text-xs">{id.slice(0, 8)}</td>
                        <td className="py-2 pr-3"><Badge tone={statusTone(b.status)}>{b.status}</Badge></td>
                        <td className="py-2 pr-3">{b.file_count ?? b.total_files ?? "-"}</td>
                        <td className="py-2 pr-3 text-slate-600">{new Date(b.created_at).toLocaleString()}</td>
                        <td className="py-2 text-slate-600">{b.finished_at ? new Date(b.finished_at).toLocaleString() : "-"}</td>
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
