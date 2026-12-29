import Link from "next/link";
import {
  Award,
  BookOpen,
  Briefcase,
  ChevronRight,
  Mail,
  Sparkles,
  User,
} from "lucide-react";
import { getDashboardStats, getProfile } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [stats, profile] = await Promise.all([
    getDashboardStats(),
    getProfile(),
  ]);

  const cards = [
    {
      label: "Proyek Website",
      value: stats.websiteProjects,
      icon: Briefcase,
      href: "/admin/dashboard/projects",
    },
    {
      label: "Sertifikat",
      value: stats.certificates,
      icon: Award,
      href: "/admin/dashboard/projects",
    },
    {
      label: "Publikasi Artikel",
      value: stats.articles,
      icon: BookOpen,
      href: "/admin/dashboard/projects",
    },
    {
      label: "Keahlian",
      value: stats.skills,
      icon: Sparkles,
      href: "/admin/dashboard/skills",
    },
    {
      label: "Pesan Belum Dibaca",
      value: stats.unreadMessages,
      icon: Mail,
      href: "/admin/dashboard/messages",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="glass-card p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#0284C7] dark:text-cyan-300">
            Ringkasan
          </span>
          <h1 className="text-2xl font-extrabold text-[#062644] dark:text-white mt-0.5">
            Halo, {profile?.name || "Admin"}
          </h1>
          <p className="text-xs sm:text-sm text-[#062644]/70 dark:text-sky-100/70 mt-1">
            Kelola isi website portofolio Anda — termasuk Proyek Website,
            Sertifikat, dan Publikasi.
          </p>
        </div>

        <Link
          href="/admin/dashboard/projects"
          className="glass-btn-primary inline-flex items-center justify-center gap-2 rounded-full h-11 px-5 text-xs sm:text-sm font-semibold text-white shrink-0"
        >
          <Briefcase className="w-4 h-4" />
          <span>Kelola Portofolio</span>
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="glass-stats p-5 flex flex-col gap-3 hover:brightness-105 transition group"
            >
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-2xl glass-pill flex items-center justify-center text-[#0369A1] dark:text-cyan-300">
                  <Icon className="w-4 h-4" />
                </span>
                <ChevronRight className="w-4 h-4 text-[#062644]/40 dark:text-sky-100/40 group-hover:translate-x-0.5 transition" />
              </div>
              <div>
                <div className="text-3xl font-extrabold text-[#062644] dark:text-white leading-none">
                  {card.value}
                </div>
                <div className="text-xs font-medium text-[#062644]/68 dark:text-sky-100/68 mt-1.5">
                  {card.label}
                </div>
              </div>
            </Link>
          );
        })}

        <Link
          href="/admin/dashboard/profile"
          className="glass-stats p-5 flex flex-col gap-3 hover:brightness-105 transition group"
        >
          <div className="flex items-center justify-between">
            <span className="w-10 h-10 rounded-2xl glass-pill flex items-center justify-center text-[#0369A1] dark:text-cyan-300">
              <User className="w-4 h-4" />
            </span>
            <ChevronRight className="w-4 h-4 text-[#062644]/40 dark:text-sky-100/40 group-hover:translate-x-0.5 transition" />
          </div>
          <div>
            <div className="text-base font-extrabold text-[#062644] dark:text-white leading-tight">
              Edit Profil & CV
            </div>
            <div className="text-xs font-medium text-[#062644]/68 dark:text-sky-100/68 mt-1">
              {profile?.is_available
                ? "Status: Tersedia"
                : "Status: Fokus Proyek"}
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
