import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { Download, FileUp } from "lucide-react";
import { createBackupPayload, restoreBackupPayload, validateBackupFile } from "../services/dataBackup";

export default function DataBackupPanel() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function exportData() {
    setError("");
    try {
      const payload = createBackupPayload();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `jadwal-ibadah-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage(`${Object.keys(payload.data).length} item data diekspor.`);
    } catch {
      setError("Backup gagal dibuat. Periksa izin penyimpanan browser.");
    }
  }

  async function importData(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error("Ukuran file melebihi batas 10 MB.");
      const parsed: unknown = JSON.parse(await file.text());
      const payload = validateBackupFile(parsed);
      const count = Object.keys(payload.data).length;
      if (!window.confirm(`Impor ${count} item data? Key yang sama akan ditimpa, data lain tidak dihapus.`)) return;
      const restored = restoreBackupPayload(payload);
      setMessage(`${restored} item data berhasil dipulihkan. Muat ulang aplikasi untuk memuat data terbaru.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "File backup tidak valid.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  return (
    <section className="backup-panel">
      <div>
        <h3 className="text-sm font-semibold text-[#1b3028]">Backup dan pemulihan data</h3>
        <p className="mt-1 text-xs leading-5 text-[#77847b]">
          Ekspor semua data lokal dengan awalan jadwal-ibadah-* ke JSON. Impor menimpa key yang sama tanpa menghapus data lain.
        </p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="modal-secondary" onClick={exportData}><Download size={15}/> Ekspor JSON</button>
        <button type="button" className="modal-primary" onClick={() => fileInput.current?.click()} disabled={busy}>
          <FileUp size={15}/> {busy ? "Memeriksa file…" : "Impor JSON"}
        </button>
        <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" onChange={event => void importData(event)}/>
      </div>
      {message && <p className="mt-3 text-xs text-[#476b50]" role="status">{message}</p>}
      {error && <p className="mt-3 text-xs text-red-600" role="alert">{error}</p>}
    </section>
  );
}
