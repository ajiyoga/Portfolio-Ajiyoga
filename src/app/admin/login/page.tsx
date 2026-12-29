"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import WaterBackdrop from "@/components/WaterBackdrop";
import { useToast } from "@/components/Providers";

export default function AdminLoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Login gagal.");
      }
      showToast("Berhasil masuk ke panel admin.");
      router.push("/admin/dashboard");
      router.refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Login gagal.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative isolate min-h-[100dvh] w-full overflow-x-clip flex items-center justify-center p-5">
      <WaterBackdrop />

      <div className="w-full max-w-md glass-card p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 rounded-2xl glass-btn-primary flex items-center justify-center mb-1">
            <Lock className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#062644] dark:text-white">
            Login Admin
          </h1>
          <p className="text-xs sm:text-sm text-[#062644]/68 dark:text-sky-100/68">
            Masuk untuk mengelola profil, proyek, sertifikat, publikasi artikel,
            dan pesan.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80">
              Email Admin
            </label>
            <input
              type="email"
              inputMode="email"
              required
              placeholder="admin@portfolio.local"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="glass-input h-12 px-4 rounded-2xl text-base sm:text-sm"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#062644]/80 dark:text-sky-100/80">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="glass-input w-full h-12 pl-4 pr-11 rounded-2xl text-base sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#062644]/60 dark:text-sky-100/60 hover:text-[#062644] dark:hover:text-white transition"
                aria-label="Tampilkan atau sembunyikan password"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="glass-btn-primary mt-1 h-12 rounded-full text-sm font-semibold text-white inline-flex items-center justify-center gap-2 hover:brightness-110 disabled:opacity-60 active:scale-[0.98] transition"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? "Memproses..." : "Masuk"}</span>
          </button>
        </form>

        <Link
          href="/"
          className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#0369A1] dark:text-cyan-300 hover:opacity-80 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Website</span>
        </Link>
      </div>
    </div>
  );
}
