"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Loader2, Mail, Trash2 } from "lucide-react";
import { useToast } from "@/components/Providers";
import type { Message } from "@/types/database";

export default function MessagesManager({
  initialMessages,
}: {
  initialMessages: Message[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [busyId, setBusyId] = useState<number | null>(null);

  const toggleRead = async (msg: Message) => {
    setBusyId(msg.id);
    try {
      const res = await fetch(`/api/messages/${msg.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_read: !msg.is_read }),
      });
      if (!res.ok) throw new Error();
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id ? { ...m, is_read: !msg.is_read } : m,
        ),
      );
      router.refresh();
    } catch {
      showToast("Gagal memperbarui status pesan.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Hapus pesan ini?")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/messages/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setMessages((prev) => prev.filter((m) => m.id !== id));
      showToast("Pesan dihapus.");
      router.refresh();
    } catch {
      showToast("Gagal menghapus pesan.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="glass-card p-5 sm:p-6">
        <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#0284C7] dark:text-cyan-300">
          Kotak Masuk
        </span>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#062644] dark:text-white mt-0.5">
          Pesan Pengunjung ({messages.length})
        </h1>
      </div>

      {messages.length === 0 ? (
        <div className="glass-card p-10 text-center flex flex-col items-center gap-2 text-[#062644]/60 dark:text-sky-100/60">
          <Mail className="w-8 h-8 opacity-50" />
          <p className="text-sm font-medium">Belum ada pesan masuk.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((msg) => (
            <div key={msg.id} className="glass-card p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#062644] dark:text-white">
                      {msg.name}
                    </h3>
                    {!msg.is_read && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/18 text-[#0369A1] dark:bg-cyan-400/22 dark:text-cyan-200 border border-sky-400/25">
                        Baru
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#0369A1] dark:text-cyan-300 mt-0.5">
                    {msg.email}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === msg.id}
                    onClick={() => toggleRead(msg)}
                    className="glass-pill rounded-full px-3 py-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold"
                  >
                    {busyId === msg.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : msg.is_read ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-sky-500" />
                    )}
                    <span>
                      {msg.is_read ? "Sudah Dibaca" : "Tandai Dibaca"}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={busyId === msg.id}
                    onClick={() => handleDelete(msg.id)}
                    className="rounded-full px-3 py-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>

              <p className="text-sm text-[#062644]/80 dark:text-sky-100/80 whitespace-pre-line leading-relaxed">
                {msg.message}
              </p>

              {msg.created_at && (
                <p className="text-[11px] text-[#062644]/50 dark:text-sky-100/50">
                  {new Date(msg.created_at).toLocaleString("id-ID")}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
