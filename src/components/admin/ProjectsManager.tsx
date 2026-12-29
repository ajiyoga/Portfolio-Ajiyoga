"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BookOpen,
  Briefcase,
  ExternalLink,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useToast } from "@/components/Providers";
import { generatePdfThumbnail } from "@/lib/pdfToImage";
import { isPdfUrl, isSafeUrl } from "@/lib/validation";
import type { Project, ProjectType } from "@/types/database";

type FilterType = "all" | ProjectType;

const TYPE_META: Record<
  ProjectType,
  {
    label: string;
    categoryLabel: string;
    categoryPlaceholder: string;
    descLabel: string;
    descPlaceholder: string;
    linkLabel: string;
    linkPlaceholder: string;
    fileLabel: string;
  }
> = {
  project: {
    label: "Proyek Website",
    categoryLabel: "Kategori Proyek",
    categoryPlaceholder: "mis. Fullstack Web, Company Profile",
    descLabel: "Deskripsi Proyek",
    descPlaceholder: "Jelaskan fitur dan teknologi yang digunakan...",
    linkLabel: "URL Demo / GitHub",
    linkPlaceholder: "https://contoh-demo.com",
    fileLabel: "Thumbnail / Screenshot (JPG/PNG/WebP/PDF)",
  },
  certificate: {
    label: "Sertifikat",
    categoryLabel: "Penerbit / Penyelenggara",
    categoryPlaceholder: "mis. Dicoding, Google, Coursera",
    descLabel: "Keterangan",
    descPlaceholder: "Ringkasan kompetensi atau nomor sertifikat...",
    linkLabel: "URL Kredensial",
    linkPlaceholder: "https://dicoding.com/certificates/...",
    fileLabel: "Gambar / PDF Sertifikat",
  },
  article: {
    label: "Publikasi Artikel",
    categoryLabel: "Nama Jurnal / Prosiding / Media",
    categoryPlaceholder: "mis. SINTA 3, IEEE, Medium",
    descLabel: "Abstrak / Ringkasan Artikel",
    descPlaceholder: "Ringkasan singkat isi publikasi artikel...",
    linkLabel: "URL Publikasi / DOI",
    linkPlaceholder: "https://doi.org/10.xxxx/...",
    fileLabel: "Sampul / File PDF Naskah Artikel",
  },
};

const EMPTY_FORM = {
  type: "project" as ProjectType,
  title: "",
  category: "",
  description: "",
  image_url: "",
  demo_url: "",
  year: new Date().getFullYear().toString(),
  tagsInput: "",
  is_featured: false,
};

function getPdfPreviewSrc(url: string): string {
  const base = url.split("#")[0];
  return `${base}#page=1&toolbar=0&navpanes=0&scrollbar=0`;
}

function isPdfFile(file: File): boolean {
  return (
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
  );
}

function PdfPreview({
  url,
  title,
  interactive = true,
}: {
  url: string;
  title: string;
  interactive?: boolean;
}) {
  return (
    <div className="relative w-full h-full bg-white/85 dark:bg-[#082647]/80">
      <object
        data={getPdfPreviewSrc(url)}
        type="application/pdf"
        aria-label={title}
        className={`w-full h-full ${interactive ? "" : "pointer-events-none"}`}
      >
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center text-[#0369A1] dark:text-cyan-300">
          <FileText className="w-8 h-8" />
          <span className="text-[11px] font-semibold line-clamp-1">
            {title || "Dokumen PDF"}
          </span>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-sky-600 px-3 py-1 text-[10.5px] font-semibold text-white hover:bg-sky-700 transition"
          >
            <span>Buka PDF</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </object>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        title="Buka dokumen PDF"
        className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/90 hover:bg-rose-600 text-white shadow-sm transition"
      >
        <span>PDF</span>
        <ExternalLink className="w-2.5 h-2.5" />
      </a>
    </div>
  );
}

export default function ProjectsManager({
  initialProjects,
}: {
  initialProjects: Project[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [items, setItems] = useState<Project[]>(initialProjects);
  const [filter, setFilter] = useState<FilterType>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [localPreview, setLocalPreview] = useState("");
  const [localPreviewMime, setLocalPreviewMime] = useState("");
  const [uploadedPdfUrl, setUploadedPdfUrl] = useState("");

  const blobUrlRef = useRef("");
  const demoUrlRef = useRef(EMPTY_FORM.demo_url);

  useEffect(() => {
    demoUrlRef.current = form.demo_url;
  }, [form.demo_url]);

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
    };
  }, []);

  const clearLocalPreview = () => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = "";
    }
    setLocalPreview("");
    setLocalPreviewMime("");
  };

  const setPreviewFromFile = (file: File, mime: string) => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    blobUrlRef.current = url;
    setLocalPreview(url);
    setLocalPreviewMime(mime);
  };

  const counts = {
    all: items.length,
    project: items.filter((i) => i.type === "project").length,
    certificate: items.filter((i) => i.type === "certificate").length,
    article: items.filter((i) => i.type === "article").length,
  };

  const filtered =
    filter === "all" ? items : items.filter((i) => i.type === filter);

  const meta = TYPE_META[form.type];

  const previewUrl =
    localPreview || (isSafeUrl(form.image_url) ? form.image_url : "");
  const previewIsPdf = localPreview
    ? localPreviewMime === "application/pdf"
    : Boolean(previewUrl) && isPdfUrl(previewUrl);

  const closeModal = () => {
    if (saving || uploading) return;
    clearLocalPreview();
    setUploadedPdfUrl("");
    setUploadStatus("");
    setModalOpen(false);
  };

  const openCreate = (presetType: ProjectType = "project") => {
    clearLocalPreview();
    setUploadedPdfUrl("");
    setUploadStatus("");
    setEditingId(null);
    setForm({ ...EMPTY_FORM, type: presetType });
    setModalOpen(true);
  };

  const openEdit = (item: Project) => {
    clearLocalPreview();
    setUploadedPdfUrl("");
    setUploadStatus("");
    setEditingId(item.id);
    setForm({
      type: item.type,
      title: item.title,
      category: item.category,
      description: item.description || "",
      image_url: item.image_url || "",
      demo_url: item.demo_url || "",
      year: item.year || "",
      tagsInput: (item.tags || []).join(", "),
      is_featured: Boolean(item.is_featured),
    });
    setModalOpen(true);
  };

  const uploadSingleFile = async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.url) {
      throw new Error(data?.error || "Gagal mengunggah file.");
    }
    return data.url as string;
  };

  const handleUpload = async (file: File) => {
    setUploading(true);
    setUploadedPdfUrl("");

    try {
      if (isPdfFile(file)) {
        // 1. Render halaman 1 PDF menjadi JPG agar gambar langsung muncul
        let uploadedThumbUrl = "";
        setUploadStatus("Membuat pratinjau halaman 1...");
        try {
          const thumbFile = await generatePdfThumbnail(file);
          if (thumbFile) {
            setPreviewFromFile(thumbFile, "image/jpeg");
            setUploadStatus("Mengunggah gambar pratinjau...");
            uploadedThumbUrl = await uploadSingleFile(thumbFile);
            setForm((prev) => ({ ...prev, image_url: uploadedThumbUrl }));
          }
        } catch (thumbErr) {
          console.warn("Thumbnail PDF gagal dibuat:", thumbErr);
        }

        // 2. Upload file PDF asli
        setUploadStatus("Mengunggah file PDF...");
        const pdfUrl = await uploadSingleFile(file);

        if (uploadedThumbUrl) {
          const currentDemo = demoUrlRef.current.trim();
          const canAutoFillDemo =
            !currentDemo ||
            (currentDemo.startsWith("/uploads/") && isPdfUrl(currentDemo));

          setForm((prev) => {
            const latestDemo = prev.demo_url.trim();
            const safeToFill =
              !latestDemo ||
              (latestDemo.startsWith("/uploads/") && isPdfUrl(latestDemo));
            return {
              ...prev,
              image_url: uploadedThumbUrl,
              demo_url: safeToFill ? pdfUrl : prev.demo_url,
            };
          });

          setUploadedPdfUrl(canAutoFillDemo ? "" : pdfUrl);
          clearLocalPreview();
          showToast(
            canAutoFillDemo
              ? "PDF & gambar halaman 1 berhasil diunggah."
              : "Gambar sampul PDF & file PDF berhasil diunggah.",
          );
        } else {
          // Fallback: simpan PDF langsung & tampilkan pratinjau via <object>
          setForm((prev) => ({ ...prev, image_url: pdfUrl }));
          clearLocalPreview();
          showToast(
            "PDF diunggah. Menampilkan pratinjau dokumen PDF langsung.",
          );
        }
        return;
      }

      // Upload gambar biasa (JPG/PNG/WebP) dengan pratinjau instan
      setPreviewFromFile(file, file.type || "image/jpeg");
      setUploadStatus("Mengunggah gambar...");
      const imageUrl = await uploadSingleFile(file);
      setForm((prev) => ({ ...prev, image_url: imageUrl }));
      clearLocalPreview();
      showToast("Gambar berhasil diunggah.");
    } catch (err) {
      clearLocalPreview();
      showToast(
        err instanceof Error ? err.message : "Gagal mengunggah file.",
        "error",
      );
    } finally {
      setUploading(false);
      setUploadStatus("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    setSaving(true);
    try {
      const payload = {
        type: form.type,
        title: form.title.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        image_url: form.image_url.trim(),
        demo_url: form.demo_url.trim(),
        year: form.year.trim(),
        tags: form.tagsInput
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        is_featured: form.is_featured,
      };

      const url = editingId ? `/api/projects/${editingId}` : "/api/projects";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Gagal menyimpan data.");

      if (editingId) {
        setItems((prev) => prev.map((it) => (it.id === editingId ? data : it)));
        showToast("Data berhasil diperbarui.");
      } else {
        setItems((prev) => [data, ...prev]);
        showToast(`${TYPE_META[form.type].label} berhasil ditambahkan.`);
      }

      clearLocalPreview();
      setUploadedPdfUrl("");
      setUploadStatus("");
      setModalOpen(false);
      router.refresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan data.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Hapus item ini secara permanen?")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus data.");
      setItems((prev) => prev.filter((it) => it.id !== id));
      showToast("Data berhasil dihapus.");
      router.refresh();
    } catch {
      showToast("Gagal menghapus data.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#0284C7] dark:text-cyan-300">
            Portofolio
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#062644] dark:text-white mt-0.5">
            Proyek, Sertifikat & Publikasi
          </h1>
        </div>

        <button
          type="button"
          onClick={() => openCreate(filter === "all" ? "project" : filter)}
          className="glass-btn-primary inline-flex items-center justify-center gap-2 rounded-full h-11 px-5 text-xs sm:text-sm font-semibold text-white shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Item</span>
        </button>
      </div>

      {/* Filter 3 kategori + Semua */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "all", label: `Semua (${counts.all})` },
            { key: "project", label: `Proyek Website (${counts.project})` },
            { key: "certificate", label: `Sertifikat (${counts.certificate})` },
            { key: "article", label: `Publikasi (${counts.article})` },
          ] as { key: FilterType; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`h-10 px-4 rounded-full text-xs font-semibold transition ${
              filter === tab.key
                ? "glass-btn-primary text-white"
                : "glass-pill text-[#062644]/80 dark:text-sky-100/80 hover:brightness-105"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Daftar Kartu */}
      {filtered.length === 0 ? (
        <div className="glass-card p-10 text-center text-sm text-[#062644]/65 dark:text-sky-100/65">
          Belum ada data pada kategori ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const hasFile =
              Boolean(item.image_url) && isSafeUrl(item.image_url);
            const isPdf = hasFile && isPdfUrl(item.image_url);
            const demoIsPdf =
              Boolean(item.demo_url) &&
              isSafeUrl(item.demo_url) &&
              isPdfUrl(item.demo_url);

            return (
              <div
                key={item.id}
                className="glass-card overflow-hidden flex flex-col"
              >
                <div className="p-2.5 pb-0">
                  <div className="relative h-40 w-full rounded-[18px] overflow-hidden bg-sky-100/60 dark:bg-[#082647]/70 border border-white/55 dark:border-sky-100/15 flex items-center justify-center">
                    {hasFile ? (
                      isPdf ? (
                        <PdfPreview
                          url={item.image_url || ""}
                          title={item.title}
                          interactive={false}
                        />
                      ) : (
                        <img
                          src={item.image_url || ""}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      )
                    ) : item.type === "certificate" ? (
                      <Award className="w-9 h-9 text-[#0284C7]/45" />
                    ) : item.type === "article" ? (
                      <BookOpen className="w-9 h-9 text-[#0284C7]/45" />
                    ) : (
                      <Briefcase className="w-9 h-9 text-[#0284C7]/45" />
                    )}

                    {item.is_featured && (
                      <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-300/90 text-[#062644]">
                        <Star className="w-3 h-3 fill-[#062644]" />
                        Unggulan
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-sky-500/15 text-[#0369A1] dark:bg-cyan-400/20 dark:text-cyan-200 border border-sky-400/25">
                      {TYPE_META[item.type].label}
                    </span>
                    <span className="glass-pill px-2.5 py-0.5 rounded-full text-[10.5px] font-medium">
                      {item.category}
                    </span>
                    {item.year && (
                      <span className="ml-auto text-[10.5px] font-semibold opacity-60">
                        {item.year}
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-[#062644] dark:text-white leading-snug">
                    {item.title}
                  </h3>

                  {item.description && (
                    <p className="text-xs text-[#062644]/68 dark:text-sky-100/68 line-clamp-2 flex-1">
                      {item.description}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-3 mt-auto border-t border-sky-900/10 dark:border-sky-100/12">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold hover:brightness-105 transition"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => handleDelete(item.id)}
                        className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-60 transition"
                      >
                        {deletingId === item.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Trash2 className="w-3 h-3" />
                        )}
                        <span>Hapus</span>
                      </button>
                    </div>

                    {item.demo_url && isSafeUrl(item.demo_url) && (
                      <a
                        href={item.demo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-semibold text-[#0369A1] dark:text-cyan-300 inline-flex items-center gap-1 hover:opacity-80"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>{demoIsPdf ? "Buka PDF" : "Link"}</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL TAMBAH / EDIT */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
            className="fixed inset-0 z-50 bg-[#021224]/55 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmit}
              className="glass-surface-strong rounded-[28px] w-full max-w-xl p-5 sm:p-6 space-y-4 my-auto max-h-[92dvh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[#062644] dark:text-white">
                  {editingId ? "Edit Item" : "Tambah Item Portofolio"}
                </h2>
                <button
                  type="button"
                  disabled={saving || uploading}
                  onClick={closeModal}
                  className="glass-pill w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(["project", "certificate", "article"] as ProjectType[]).map(
                  (t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setForm({ ...form, type: t })}
                      className={`h-10 rounded-full text-xs font-semibold transition ${
                        form.type === t
                          ? "glass-btn-primary text-white"
                          : "glass-pill text-[#062644]/80 dark:text-sky-100/80"
                      }`}
                    >
                      {TYPE_META[t].label}
                    </button>
                  ),
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80">
                  Judul
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="glass-input w-full h-11 px-4 rounded-2xl text-base sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80">
                    {meta.categoryLabel}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={meta.categoryPlaceholder}
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="glass-input w-full h-11 px-4 rounded-2xl text-base sm:text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80">
                    Tahun
                  </label>
                  <input
                    type="text"
                    placeholder="2026"
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                    className="glass-input w-full h-11 px-4 rounded-2xl text-base sm:text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80">
                  {meta.descLabel}
                </label>
                <textarea
                  rows={3}
                  placeholder={meta.descPlaceholder}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="glass-input w-full px-4 py-3 rounded-2xl text-base sm:text-sm resize-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80">
                  {meta.fileLabel}
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <label
                    className={`glass-pill inline-flex items-center justify-center gap-2 rounded-full h-11 px-4 text-xs font-semibold shrink-0 ${
                      uploading
                        ? "opacity-70 cursor-not-allowed"
                        : "cursor-pointer"
                    }`}
                  >
                    {uploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {uploading
                        ? uploadStatus || "Mengunggah..."
                        : "Upload File"}
                    </span>
                    <input
                      type="file"
                      accept="image/*,.pdf,application/pdf"
                      disabled={uploading}
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) handleUpload(f);
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    placeholder="/uploads/... atau URL gambar/PDF"
                    value={form.image_url}
                    onChange={(e) => {
                      clearLocalPreview();
                      setForm({ ...form, image_url: e.target.value });
                    }}
                    className="glass-input flex-1 h-11 px-4 rounded-2xl text-base sm:text-sm"
                  />
                </div>

                {/* Pratinjau Gambar / PDF langsung setelah upload */}
                {(previewUrl || uploading) && (
                  <div className="relative h-48 w-full rounded-[18px] overflow-hidden bg-sky-100/60 dark:bg-[#082647]/70 border border-white/55 dark:border-sky-100/15">
                    {previewUrl ? (
                      previewIsPdf ? (
                        <PdfPreview
                          url={previewUrl}
                          title={form.title || "Pratinjau PDF"}
                          interactive
                        />
                      ) : (
                        <img
                          src={previewUrl}
                          alt={form.title || "Pratinjau gambar"}
                          className="w-full h-full object-contain bg-white/70 dark:bg-[#061d37]/70"
                        />
                      )
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-xs font-semibold text-[#0369A1] dark:text-cyan-300">
                        <Loader2 className="w-6 h-6 animate-spin" />
                        <span>{uploadStatus || "Memproses file..."}</span>
                      </div>
                    )}

                    {uploading && previewUrl && (
                      <div className="absolute inset-0 bg-[#021224]/45 backdrop-blur-[2px] flex flex-col items-center justify-center gap-1.5 text-white text-xs font-semibold">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>{uploadStatus || "Mengunggah..."}</span>
                      </div>
                    )}

                    {!uploading && previewUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          clearLocalPreview();
                          setUploadedPdfUrl("");
                          setForm((prev) => ({ ...prev, image_url: "" }));
                        }}
                        title="Hapus file pratinjau"
                        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-[#021224]/70 hover:bg-[#021224] text-white flex items-center justify-center transition"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}

                {/* Info PDF bila kolom link sudah berisi URL eksternal */}
                {uploadedPdfUrl && (
                  <div className="glass-pill rounded-2xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#062644] dark:text-sky-100">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <FileText className="w-3.5 h-3.5 text-rose-500" />
                      <span>
                        PDF asli tersimpan (link eksternal dipertahankan)
                      </span>
                    </span>
                    <div className="flex items-center gap-2">
                      <a
                        href={uploadedPdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#0369A1] dark:text-cyan-300 inline-flex items-center gap-1 hover:underline"
                      >
                        <span>Buka</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            demo_url: uploadedPdfUrl,
                          }));
                          setUploadedPdfUrl("");
                        }}
                        className="font-semibold text-sky-700 dark:text-cyan-200 underline"
                      >
                        Pakai jadi Link
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80">
                  {meta.linkLabel}
                </label>
                <input
                  type="text"
                  placeholder={meta.linkPlaceholder}
                  value={form.demo_url}
                  onChange={(e) =>
                    setForm({ ...form, demo_url: e.target.value })
                  }
                  className="glass-input w-full h-11 px-4 rounded-2xl text-base sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80">
                  Tag (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  placeholder="Next.js, AI, SINTA 3"
                  value={form.tagsInput}
                  onChange={(e) =>
                    setForm({ ...form, tagsInput: e.target.value })
                  }
                  className="glass-input w-full h-11 px-4 rounded-2xl text-base sm:text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) =>
                    setForm({ ...form, is_featured: e.target.checked })
                  }
                  className="w-4 h-4 accent-sky-500"
                />
                <span className="text-xs font-semibold text-[#062644] dark:text-sky-50">
                  Tandai sebagai Unggulan
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-sky-900/10 dark:border-sky-100/12">
                <button
                  type="button"
                  disabled={saving || uploading}
                  onClick={closeModal}
                  className="glass-pill rounded-full h-10 px-5 text-xs font-semibold disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="glass-btn-primary rounded-full h-10 px-6 text-xs font-semibold text-white inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {(saving || uploading) && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>{editingId ? "Simpan Perubahan" : "Tambahkan"}</span>
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
