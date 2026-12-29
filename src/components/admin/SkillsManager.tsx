"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/components/Providers";
import type { Skill } from "@/types/database";

export default function SkillsManager({
  initialSkills,
}: {
  initialSkills: Skill[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [skills, setSkills] = useState<Skill[]>(initialSkills);
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setAdding(true);
    try {
      const res = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Gagal menambah keahlian.");
      setSkills((prev) => [...prev, data]);
      setName("");
      showToast("Keahlian ditambahkan.");
      router.refresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menambah keahlian.",
        "error",
      );
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/skills/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setSkills((prev) => prev.filter((s) => s.id !== id));
      showToast("Keahlian dihapus.");
      router.refresh();
    } catch {
      showToast("Gagal menghapus keahlian.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="glass-card p-5 sm:p-7 space-y-5">
      <div>
        <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#0284C7] dark:text-cyan-300">
          Keahlian
        </span>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#062644] dark:text-white mt-0.5">
          Kelola Teknologi & Skill
        </h1>
      </div>

      <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Contoh: Next.js, Laravel, Python..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="glass-input flex-1 h-12 px-4 rounded-2xl text-base sm:text-sm"
        />
        <button
          type="submit"
          disabled={adding || !name.trim()}
          className="glass-btn-primary inline-flex items-center justify-center gap-2 rounded-full h-12 px-6 text-sm font-semibold text-white disabled:opacity-60"
        >
          {adding ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
          <span>Tambah</span>
        </button>
      </form>

      {skills.length === 0 ? (
        <p className="text-sm text-[#062644]/60 dark:text-sky-100/60">
          Belum ada keahlian yang ditambahkan.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2.5">
          {skills.map((skill) => (
            <span
              key={skill.id}
              className="glass-pill rounded-full pl-4 pr-2 py-2 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#062644] dark:text-sky-50"
            >
              <span>{skill.name}</span>
              <button
                type="button"
                disabled={deletingId === skill.id}
                onClick={() => handleDelete(skill.id)}
                className="w-6 h-6 rounded-full hover:bg-rose-500/15 text-rose-600 dark:text-rose-300 flex items-center justify-center transition"
                aria-label={`Hapus ${skill.name}`}
              >
                {deletingId === skill.id ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Trash2 className="w-3 h-3" />
                )}
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
