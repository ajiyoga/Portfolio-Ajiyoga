"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Loader2, Save, Upload } from "lucide-react";
import { useToast } from "@/components/Providers";
import type { Profile } from "@/types/database";

export default function ProfileForm({
  initialProfile,
}: {
  initialProfile: Profile | null;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);

  const [form, setForm] = useState({
    name: initialProfile?.name || "",
    role: initialProfile?.role || "",
    description: initialProfile?.description || "",
    photo_url: initialProfile?.photo_url || "",
    cv_url: initialProfile?.cv_url || "",
    years_exp: initialProfile?.years_exp ?? 0,
    projects_done: initialProfile?.projects_done ?? 0,
    clients: initialProfile?.clients ?? 0,
    is_available: initialProfile?.is_available !== false,
  });

  const handleUpload = async (
    file: File,
    field: "photo_url" | "cv_url",
    setBusy: (v: boolean) => void,
  ) => {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Gagal unggah file.");
      setForm((prev) => ({ ...prev, [field]: data.url }));
      showToast("File berhasil diunggah.");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal unggah file.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Gagal menyimpan profil.");
      showToast("Profil berhasil diperbarui.");
      router.refresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan profil.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="glass-card p-5 sm:p-7 space-y-6">
      <div>
        <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#0284C7] dark:text-cyan-300">
          Profil
        </span>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#062644] dark:text-white mt-0.5">
          Edit Profil & CV
        </h1>
      </div>

      {/* Preview Foto */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="water-ring-outer p-2 rounded-full w-fit shrink-0">
          <div className="w-24 h-24 rounded-full overflow-hidden">
            {form.photo_url ? (
              <img
                src={form.photo_url}
                alt="Preview Foto"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-sky-500 via-cyan-400 to-blue-600 flex items-center justify-center text-white text-3xl font-extrabold">
                {(form.name || "P").charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-2">
          <label className="glass-pill inline-flex items-center gap-2 rounded-full h-10 px-4 text-xs font-semibold cursor-pointer hover:brightness-105 transition">
            {uploadingPhoto ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>
              {uploadingPhoto ? "Mengunggah..." : "Upload Foto Profil"}
            </span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUpload(f, "photo_url", setUploadingPhoto);
              }}
            />
          </label>
          <input
            type="text"
            placeholder="Atau tempel URL foto (/uploads/... atau https://...)"
            value={form.photo_url}
            onChange={(e) => setForm({ ...form, photo_url: e.target.value })}
            className="glass-input w-full h-11 px-4 rounded-2xl text-base sm:text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80">
            Nama Lengkap
          </label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="glass-input w-full h-12 px-4 rounded-2xl text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80">
            Peran / Jabatan
          </label>
          <input
            type="text"
            required
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="glass-input w-full h-12 px-4 rounded-2xl text-base sm:text-sm"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80">
          Deskripsi Singkat
        </label>
        <textarea
          rows={4}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="glass-input w-full px-4 py-3 rounded-2xl text-base sm:text-sm resize-none"
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80">
            Tahun Exp
          </label>
          <input
            type="number"
            min={0}
            value={form.years_exp}
            onChange={(e) =>
              setForm({ ...form, years_exp: Number(e.target.value) || 0 })
            }
            className="glass-input w-full h-11 px-3 rounded-2xl text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80">
            Proyek Selesai
          </label>
          <input
            type="number"
            min={0}
            value={form.projects_done}
            onChange={(e) =>
              setForm({ ...form, projects_done: Number(e.target.value) || 0 })
            }
            className="glass-input w-full h-11 px-3 rounded-2xl text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80">
            Klien Puas
          </label>
          <input
            type="number"
            min={0}
            value={form.clients}
            onChange={(e) =>
              setForm({ ...form, clients: Number(e.target.value) || 0 })
            }
            className="glass-input w-full h-11 px-3 rounded-2xl text-base sm:text-sm"
          />
        </div>
      </div>

      {/* CV PDF */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80 flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5" />
          <span>File CV (PDF)</span>
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <label className="glass-pill inline-flex items-center justify-center gap-2 rounded-full h-11 px-4 text-xs font-semibold cursor-pointer shrink-0 hover:brightness-105 transition">
            {uploadingCv ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>{uploadingCv ? "Mengunggah..." : "Upload CV PDF"}</span>
            <input
              type="file"
              accept="application/pdf"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUpload(f, "cv_url", setUploadingCv);
              }}
            />
          </label>
          <input
            type="text"
            placeholder="/uploads/cv.pdf atau https://..."
            value={form.cv_url}
            onChange={(e) => setForm({ ...form, cv_url: e.target.value })}
            className="glass-input flex-1 h-11 px-4 rounded-2xl text-base sm:text-sm"
          />
        </div>
      </div>

      <label className="inline-flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={form.is_available}
          onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
          className="w-4 h-4 accent-sky-500"
        />
        <span className="text-sm font-semibold text-[#062644] dark:text-sky-50">
          Tampilkan badge &quot;Terbuka untuk Freelance&quot;
        </span>
      </label>

      <div className="pt-2">
        <button
          type="submit"
          disabled={saving}
          className="glass-btn-primary w-full sm:w-fit inline-flex items-center justify-center gap-2 rounded-full h-12 px-7 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60 transition"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>{saving ? "Menyimpan..." : "Simpan Perubahan"}</span>
        </button>
      </div>
    </form>
  );
}
