"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { motion, AnimatePresence, useInView } from "framer-motion";
import {
  X,
  Moon,
  Sun,
  Download,
  ArrowRight,
  Heart,
  ChevronRight,
  Home,
  User,
  Briefcase,
  Mail,
  Send,
  Sparkles,
  Award,
  BookOpen,
  FileText,
  ExternalLink,
  Loader2,
  Star,
} from "lucide-react";
import { useToast } from "@/components/Providers";
import WaterBackdrop from "@/components/WaterBackdrop";
import { isPdfUrl, isSafeUrl } from "@/lib/validation";
import type { Profile, Project, ProjectType, Skill } from "@/types/database";

interface Props {
  profile: Profile | null;
  projects: Project[];
  skills: Skill[];
}

interface ProjectMeta {
  description: string;
  techList: string[];
  githubUrl: string | null;
  isFeatured: boolean;
  issuer: string | null;
  dateLabel: string | null;
}

const NAV_ITEMS = [
  { id: "beranda", label: "Beranda", icon: Home },
  { id: "tentang", label: "Tentang", icon: User },
  { id: "proyek", label: "Proyek", icon: Briefcase },
  { id: "kontak", label: "Kontak", icon: Mail },
];

function CountUp({
  target,
  suffix = "+",
}: {
  target: number;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (target <= 0) {
      setCount(0);
      return;
    }
    let start = 0;
    const duration = 1100;
    const stepTime = 16;
    const increment = Math.max(1, Math.ceil(target / (duration / stepTime)));
    const timer = setInterval(() => {
      start += increment;
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(start);
      }
    }, stepTime);
    return () => clearInterval(timer);
  }, [inView, target]);

  return (
    <span ref={ref}>
      {count}
      {suffix}
    </span>
  );
}

function getRoleChipLines(role?: string): [string, string] {
  const clean = (role || "Web Developer").split("&")[0].trim();
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return [parts[0], parts.slice(1).join(" ")];
  }
  return [clean, "Specialist"];
}

function getPdfPreviewSrc(url: string): string {
  const base = url.split("#")[0];
  return `${base}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=FitH`;
}

function getTypeLabel(type?: ProjectType | null): string {
  if (type === "certificate") return "Sertifikat";
  if (type === "article") return "Publikasi";
  return "Proyek Website";
}

function parseTechList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string" && value.trim()) {
    const trimmed = value.trim();
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        // Lanjut parse sebagai daftar dipisahkan koma
      }
    }
    return trimmed
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function getProjectMeta(project: Project): ProjectMeta {
  const raw = project as unknown as Record<string, unknown>;
  const description =
    typeof raw.description === "string" ? raw.description.trim() : "";
  const techList = parseTechList(raw.tech_stack ?? raw.tags ?? raw.tools);
  const rawGithub =
    typeof raw.github_url === "string"
      ? raw.github_url.trim()
      : typeof raw.repo_url === "string"
        ? raw.repo_url.trim()
        : "";
  const githubUrl = rawGithub && isSafeUrl(rawGithub) ? rawGithub : null;
  const featuredVal = raw.is_featured ?? raw.featured;
  const isFeatured =
    featuredVal === true || featuredVal === 1 || featuredVal === "1";
  const issuer =
    typeof raw.issuer === "string" && raw.issuer.trim()
      ? raw.issuer.trim()
      : typeof raw.publisher === "string" && raw.publisher.trim()
        ? raw.publisher.trim()
        : null;
  const rawDate = raw.issued_at ?? raw.year ?? raw.date;
  const dateLabel =
    typeof rawDate === "string" || typeof rawDate === "number"
      ? String(rawDate).trim() || null
      : null;

  return {
    description,
    techList,
    githubUrl,
    isFeatured,
    issuer,
    dateLabel,
  };
}

function PdfPreview({
  url,
  title,
  interactive = false,
  className = "w-full h-full",
}: {
  url: string;
  title: string;
  interactive?: boolean;
  className?: string;
}) {
  return (
    <div
      style={{ colorScheme: "light" }}
      className={`relative bg-white ${className}`}
    >
      <object
        data={getPdfPreviewSrc(url)}
        type="application/pdf"
        aria-label={title}
        style={{ colorScheme: "light" }}
        className={`block w-full h-full bg-white ${interactive ? "" : "pointer-events-none"}`}
      >
        {/* Fallback otomatis bila browser (umumnya HP) menolak embed PDF */}
        <div className="w-full h-full bg-white dark:bg-[#082647] flex flex-col items-center justify-center gap-2 p-4 text-center text-[#0284C7] dark:text-cyan-300">
          <FileText className="w-9 h-9" />
          <span className="text-[11px] font-semibold line-clamp-2 max-w-[90%]">
            {title || "Dokumen PDF"}
          </span>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="glass-pill pointer-events-auto inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold text-[#0284C7] dark:text-cyan-200 hover:brightness-105 transition"
          >
            <span>Buka PDF</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </object>
    </div>
  );
}

export default function PortfolioClient({ profile, projects, skills }: Props) {
  const { resolvedTheme, setTheme } = useTheme();
  const { showToast } = useToast();
  const [mounted, setMounted] = useState(false);
  const [activeSection, setActiveSection] = useState("beranda");
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [brokenImageUrls, setBrokenImageUrls] = useState<string[]>([]);
  const [workTab, setWorkTab] = useState<ProjectType>("project");
  const [showAllProjects, setShowAllProjects] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Project | null>(null);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) =>
      document.getElementById(item.id),
    ).filter(Boolean) as HTMLElement[];
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-25% 0px -50% 0px", threshold: [0.1, 0.35, 0.6] },
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!selectedItem) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedItem(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedItem]);

  const toggleLike = (id: string) => {
    setLikedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const markImageBroken = (url: string) => {
    setBrokenImageUrls((prev) => (prev.includes(url) ? prev : [...prev, url]));
  };

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      showToast("Mohon lengkapi semua kolom pesan.", "error");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          message: form.message.trim(),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Gagal mengirim pesan.");
      }
      setForm({ name: "", email: "", message: "" });
      showToast("Pesan berhasil terkirim. Terima kasih!");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal mengirim pesan.",
        "error",
      );
    } finally {
      setSending(false);
    }
  };

  const [roleTop, roleBottom] = getRoleChipLines(profile?.role);
  const displayName = profile?.name?.trim() || "Portfolio";
  const displayRole = profile?.role?.trim() || "Web Developer & UI/UX Designer";
  const displayDesc =
    profile?.description?.trim() ||
    "Membangun produk digital yang jernih, cepat, dan mudah digunakan di berbagai perangkat.";
  const isAvailable = Boolean(profile?.is_available ?? true);
  const rawProfileEmail = (profile as unknown as Record<string, unknown> | null)
    ?.email;
  const contactEmail =
    typeof rawProfileEmail === "string" && rawProfileEmail.trim()
      ? rawProfileEmail.trim()
      : "";

  const projectItems = projects.filter(
    (p) => (p.type || "project") === "project",
  );
  const certItems = projects.filter((p) => p.type === "certificate");
  const articleItems = projects.filter((p) => p.type === "article");
  const activeItems =
    workTab === "project"
      ? projectItems
      : workTab === "certificate"
        ? certItems
        : articleItems;
  const visibleProjects = showAllProjects
    ? activeItems
    : activeItems.slice(0, 6);

  const switchWorkTab = (tab: ProjectType) => {
    setWorkTab(tab);
    setShowAllProjects(false);
  };

  // Precompute data aman untuk modal detail
  const selectedMeta = selectedItem ? getProjectMeta(selectedItem) : null;
  const selectedImageUrl =
    selectedItem?.image_url && isSafeUrl(selectedItem.image_url)
      ? selectedItem.image_url
      : null;
  const selectedIsImagePdf = Boolean(
    selectedImageUrl && isPdfUrl(selectedImageUrl),
  );
  const selectedImgBroken = Boolean(
    selectedImageUrl && brokenImageUrls.includes(selectedImageUrl),
  );
  const selectedDemoUrl =
    selectedItem?.demo_url && isSafeUrl(selectedItem.demo_url)
      ? selectedItem.demo_url
      : null;
  const selectedDemoIsPdf = Boolean(
    selectedDemoUrl && isPdfUrl(selectedDemoUrl),
  );
  const selectedPreviewPdfUrl = selectedIsImagePdf
    ? selectedImageUrl
    : selectedImgBroken && selectedDemoIsPdf
      ? selectedDemoUrl
      : null;
  const selectedOpenPdfUrl = selectedIsImagePdf
    ? selectedImageUrl
    : selectedDemoIsPdf
      ? selectedDemoUrl
      : null;
  const selectedHasWhiteCanvas = Boolean(
    selectedPreviewPdfUrl ||
    ((selectedItem?.type === "article" ||
      selectedItem?.type === "certificate") &&
      selectedImageUrl &&
      !selectedImgBroken),
  );

  return (
    <div
      className="relative isolate min-h-[100dvh] w-full overflow-x-clip md:pb-16"
      style={{
        paddingBottom: "max(7rem, calc(5.5rem + env(safe-area-inset-bottom)))",
      }}
    >
      <WaterBackdrop />

      {/* HEADER KAPSUL KACA AIR */}
      <header className="sticky top-0 z-40 px-4 sm:px-6 pt-3">
        <div className="mx-auto max-w-6xl glass-nav-capsule rounded-full h-14 px-2.5 sm:px-3.5 md:px-5 flex items-center justify-between gap-3">
          <a
            href="#beranda"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("beranda");
            }}
            className="inline-flex items-center gap-1.5 text-[16.5px] md:text-[18px] font-extrabold tracking-tight text-[#062644] dark:text-sky-50 whitespace-nowrap shrink-0 pl-2 md:pl-1"
          >
            <span>Portfolio</span>
            <span className="w-2 h-2 rounded-full bg-gradient-to-tr from-sky-500 to-cyan-300 shadow-[0_0_10px_rgba(14,165,233,0.75)]" />
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-1 p-1 rounded-full bg-white/25 dark:bg-sky-200/5 border border-white/55 dark:border-sky-100/12"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className={`relative px-4 h-9 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? "text-[#0369A1] dark:text-white"
                      : "text-[#062644]/72 dark:text-sky-100/72 hover:text-[#062644] dark:hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-active"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                      className="absolute inset-0 rounded-full bg-white/70 dark:bg-sky-400/22 border border-white/90 dark:border-cyan-200/35 shadow-[0_4px_14px_-4px_rgba(2,132,199,0.28),inset_0_1px_0_rgba(255,255,255,0.95)]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
            className="w-10 h-10 rounded-full glass-pill shrink-0 flex items-center justify-center hover:scale-105 active:scale-95 transition"
            aria-label="Ganti tema terang atau gelap"
          >
            {mounted && resolvedTheme === "dark" ? (
              <Sun className="w-[17px] h-[17px] text-amber-300" />
            ) : (
              <Moon className="w-[17px] h-[17px] text-[#062644]" />
            )}
          </button>
        </div>
      </header>

      {/* KONTEN UTAMA */}
      <main className="mx-auto max-w-6xl px-5 pt-7 md:pt-12 space-y-12 md:space-y-20">
        {/* ================= BERANDA / HERO ================= */}
        <section id="beranda" className="scroll-mt-24">
          <div className="flex flex-col md:flex-row-reverse md:items-center md:justify-between gap-8 md:gap-12">
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45 }}
              className="flex items-center justify-between sm:justify-start md:justify-end gap-4 md:relative md:shrink-0"
            >
              <div className="relative shrink-0">
                <div className="pointer-events-none absolute -inset-3 rounded-full border border-white/70 dark:border-cyan-300/18 opacity-75" />
                <div className="water-ring-outer relative p-[10px] rounded-full">
                  <div className="p-[3px] rounded-full bg-white/75 dark:bg-sky-200/15">
                    <div className="w-[126px] h-[126px] sm:w-[152px] sm:h-[152px] md:w-[224px] md:h-[224px] aspect-square shrink-0 rounded-full overflow-hidden">
                      {profile?.photo_url && isSafeUrl(profile.photo_url) ? (
                        <img
                          src={profile.photo_url}
                          alt={displayName}
                          className="w-full h-full object-cover object-center block"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-sky-500 via-cyan-400 to-blue-600 flex items-center justify-center text-white text-5xl md:text-6xl font-extrabold">
                          {displayName.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="glass-pill rounded-[18px] px-3.5 py-2.5 flex items-center gap-2.5 shrink-0 max-w-[165px] md:max-w-none md:absolute md:top-2 md:-left-20">
                <span className="w-7 h-7 rounded-full bg-white/65 dark:bg-cyan-400/15 border border-white/80 dark:border-cyan-200/25 flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-300" />
                </span>
                <span className="text-[11.5px] leading-[1.22] font-semibold text-[#062644] dark:text-sky-50 truncate">
                  {roleTop}
                  <br />
                  {roleBottom}
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="text-left md:max-w-xl"
            >
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-pill text-[10.5px] font-bold tracking-[0.14em] uppercase text-[#0284C7] dark:text-cyan-300 mb-3">
                HALO, SAYA
              </span>

              <h1 className="text-[34px] sm:text-[42px] md:text-[54px] font-extrabold tracking-[-0.025em] leading-[1.08] text-[#062644] dark:text-white">
                {displayName}
              </h1>

              <p className="text-[15px] md:text-[18px] font-semibold text-[#0369A1] dark:text-sky-300 mt-2">
                {displayRole}
              </p>

              <p className="text-[13.5px] md:text-[15px] leading-[1.65] text-[#062644]/72 dark:text-sky-100/72 mt-3 max-w-[390px] md:max-w-lg">
                {displayDesc}
              </p>

              <div className="flex flex-wrap items-center gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => scrollToSection("proyek")}
                  className="glass-btn-primary inline-flex items-center gap-3 rounded-full h-11 pl-5 pr-1.5 text-[13.5px] font-semibold text-white whitespace-nowrap hover:brightness-110 active:scale-[0.98] transition"
                >
                  <span>Lihat Proyek</span>
                  <span className="w-8 h-8 rounded-full border border-white/40 bg-white/18 flex items-center justify-center shrink-0">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                {profile?.cv_url && isSafeUrl(profile.cv_url) ? (
                  <a
                    href={profile.cv_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                    className="glass-pill inline-flex items-center gap-2 rounded-full h-11 px-5 text-[13.5px] font-semibold text-[#062644] dark:text-sky-50 whitespace-nowrap hover:brightness-105 active:scale-[0.98] transition"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>Unduh CV</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => scrollToSection("kontak")}
                    className="glass-pill inline-flex items-center gap-2 rounded-full h-11 px-5 text-[13.5px] font-semibold text-[#062644] dark:text-sky-50 whitespace-nowrap hover:brightness-105 active:scale-[0.98] transition"
                  >
                    <Mail className="w-4 h-4 shrink-0" />
                    <span>Hubungi Saya</span>
                  </button>
                )}
              </div>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.16 }}
            className="glass-stats mt-8 md:mt-11 px-3 sm:px-6 py-4 sm:py-5 grid grid-cols-3 divide-x divide-sky-900/10 dark:divide-sky-100/12"
          >
            <div className="px-2.5 sm:px-4 text-left">
              <div className="text-[22px] sm:text-3xl font-extrabold leading-none text-[#062644] dark:text-white">
                <CountUp target={profile?.years_exp ?? 0} />
              </div>
              <div className="text-[10.5px] sm:text-xs font-medium text-[#062644]/65 dark:text-sky-100/65 mt-1.5 leading-tight">
                Tahun Pengalaman
              </div>
            </div>

            <div className="px-3 sm:px-5 text-left">
              <div className="text-[22px] sm:text-3xl font-extrabold leading-none text-[#062644] dark:text-white">
                <CountUp target={profile?.projects_done ?? 0} />
              </div>
              <div className="text-[10.5px] sm:text-xs font-medium text-[#062644]/65 dark:text-sky-100/65 mt-1.5 leading-tight">
                Proyek Selesai
              </div>
            </div>

            <div className="px-3 sm:px-5 text-left">
              <div className="text-[22px] sm:text-3xl font-extrabold leading-none text-[#062644] dark:text-white">
                <CountUp target={profile?.clients ?? 0} />
              </div>
              <div className="text-[10.5px] sm:text-xs font-medium text-[#062644]/65 dark:text-sky-100/65 mt-1.5 leading-tight">
                Klien Puas
              </div>
            </div>
          </motion.div>
        </section>

        {/* ================= TENTANG & KEAHLIAN ================= */}
        <section id="tentang" className="scroll-mt-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.4 }}
            className="glass-card p-5 sm:p-7 md:p-9 flex flex-col gap-5"
          >
            <div className="flex flex-col gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-[#0284C7] dark:text-cyan-300">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Tentang & Keahlian</span>
              </span>
              <h2 className="text-[20px] md:text-2xl font-extrabold text-[#062644] dark:text-white">
                Teknologi & Skill Utama
              </h2>
              <p className="text-[13px] md:text-[14.5px] leading-relaxed text-[#062644]/72 dark:text-sky-100/72 max-w-2xl">
                {displayDesc}
              </p>
            </div>

            {skills.length === 0 ? (
              <p className="text-xs sm:text-sm text-[#062644]/55 dark:text-sky-100/55">
                Daftar keahlian belum ditambahkan.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span
                    key={skill.id}
                    className="glass-pill rounded-full px-4 py-2 text-[12px] sm:text-[13px] font-semibold text-[#062644] dark:text-sky-50 hover:scale-[1.03] transition"
                  >
                    {skill.name}
                  </span>
                ))}
              </div>
            )}
          </motion.div>
        </section>

        {/* ================= PROYEK WEBSITE, SERTIFIKAT & PUBLIKASI ================= */}
        <section id="proyek" className="scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5 px-0.5">
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-[#0284C7] dark:text-cyan-300">
                <Briefcase className="w-3.5 h-3.5 shrink-0" />
                <span>Portofolio</span>
              </span>
              <h2 className="text-[20px] md:text-2xl font-extrabold text-[#062644] dark:text-white">
                {workTab === "certificate"
                  ? "Sertifikat & Pencapaian"
                  : workTab === "article"
                    ? "Publikasi"
                    : "Proyek Website"}
              </h2>
            </div>

            {activeItems.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAllProjects((prev) => !prev)}
                className="inline-flex items-center gap-0.5 self-start sm:self-auto text-[12.5px] md:text-sm font-semibold text-[#0284C7] dark:text-cyan-300 hover:opacity-80 transition"
              >
                {showAllProjects ? "Ringkas" : "Lihat Semua"}
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Pilih Proyek Website, Sertifikat, atau Publikasi"
            className="glass-nav-capsule rounded-full p-1 inline-flex items-center gap-1 mb-5 w-full sm:w-fit"
          >
            <button
              type="button"
              role="tab"
              aria-selected={workTab === "project"}
              onClick={() => switchWorkTab("project")}
              className={`relative flex-1 sm:flex-none inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-full h-10 px-2 sm:px-5 text-[11.5px] sm:text-[12.5px] md:text-[13px] font-semibold whitespace-nowrap transition-colors ${
                workTab === "project"
                  ? "text-white"
                  : "text-[#062644]/75 dark:text-sky-100/75 hover:text-[#062644] dark:hover:text-white"
              }`}
            >
              {workTab === "project" && (
                <motion.span
                  layoutId="work-tab-active"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="glass-btn-primary absolute inset-0 rounded-full"
                />
              )}
              <Briefcase className="hidden min-[400px]:block w-3.5 h-3.5 shrink-0 relative z-10" />
              <span className="relative z-10">
                <span className="sm:hidden">Website</span>
                <span className="hidden sm:inline">Proyek Website</span>{" "}
                <span className="text-[10.5px] sm:text-[12px] opacity-85">
                  ({projectItems.length})
                </span>
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={workTab === "certificate"}
              onClick={() => switchWorkTab("certificate")}
              className={`relative flex-1 sm:flex-none inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-full h-10 px-2 sm:px-5 text-[11.5px] sm:text-[12.5px] md:text-[13px] font-semibold whitespace-nowrap transition-colors ${
                workTab === "certificate"
                  ? "text-white"
                  : "text-[#062644]/75 dark:text-sky-100/75 hover:text-[#062644] dark:hover:text-white"
              }`}
            >
              {workTab === "certificate" && (
                <motion.span
                  layoutId="work-tab-active"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="glass-btn-primary absolute inset-0 rounded-full"
                />
              )}
              <Award className="hidden min-[400px]:block w-3.5 h-3.5 shrink-0 relative z-10" />
              <span className="relative z-10">
                Sertifikat{" "}
                <span className="text-[10.5px] sm:text-[12px] opacity-85">
                  ({certItems.length})
                </span>
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={workTab === "article"}
              onClick={() => switchWorkTab("article")}
              className={`relative flex-1 sm:flex-none inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-full h-10 px-2 sm:px-5 text-[11.5px] sm:text-[12.5px] md:text-[13px] font-semibold whitespace-nowrap transition-colors ${
                workTab === "article"
                  ? "text-white"
                  : "text-[#062644]/75 dark:text-sky-100/75 hover:text-[#062644] dark:hover:text-white"
              }`}
            >
              {workTab === "article" && (
                <motion.span
                  layoutId="work-tab-active"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="glass-btn-primary absolute inset-0 rounded-full"
                />
              )}
              <BookOpen className="hidden min-[400px]:block w-3.5 h-3.5 shrink-0 relative z-10" />
              <span className="relative z-10">
                Publikasi{" "}
                <span className="text-[10.5px] sm:text-[12px] opacity-85">
                  ({articleItems.length})
                </span>
              </span>
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={workTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              {activeItems.length === 0 ? (
                <div className="glass-card p-10 text-center flex flex-col items-center gap-2 text-[#062644]/65 dark:text-sky-100/65">
                  {workTab === "certificate" ? (
                    <Award className="w-8 h-8 opacity-50" />
                  ) : workTab === "article" ? (
                    <BookOpen className="w-8 h-8 opacity-50" />
                  ) : (
                    <Briefcase className="w-8 h-8 opacity-50" />
                  )}
                  <p className="text-sm font-medium">
                    {workTab === "certificate"
                      ? "Belum ada sertifikat yang dipublikasikan."
                      : workTab === "article"
                        ? "Belum ada publikasi yang ditambahkan."
                        : "Belum ada proyek website yang dipublikasikan."}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {visibleProjects.map((project, index) => {
                    const itemId = String(project.id);
                    const meta = getProjectMeta(project);
                    const isCert = project.type === "certificate";
                    const isArticle = project.type === "article";
                    const isLiked = likedIds.includes(itemId);

                    const safeImageUrl =
                      project.image_url && isSafeUrl(project.image_url)
                        ? project.image_url
                        : null;
                    const isImagePdf = Boolean(
                      safeImageUrl && isPdfUrl(safeImageUrl),
                    );
                    const imgBroken = Boolean(
                      safeImageUrl && brokenImageUrls.includes(safeImageUrl),
                    );
                    const safeDemoUrl =
                      project.demo_url && isSafeUrl(project.demo_url)
                        ? project.demo_url
                        : null;
                    const isDemoPdf = Boolean(
                      safeDemoUrl && isPdfUrl(safeDemoUrl),
                    );
                    const previewPdfUrl = isImagePdf
                      ? safeImageUrl
                      : imgBroken && isDemoPdf
                        ? safeDemoUrl
                        : null;
                    const openPdfUrl = isImagePdf
                      ? safeImageUrl
                      : isDemoPdf
                        ? safeDemoUrl
                        : null;
                    const hasWhiteCanvas = Boolean(
                      previewPdfUrl ||
                      ((isArticle || isCert) && safeImageUrl && !imgBroken),
                    );

                    return (
                      <motion.article
                        key={itemId}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.3,
                          delay: Math.min(index * 0.04, 0.2),
                        }}
                        className="group glass-card p-3.5 sm:p-4 flex flex-col gap-3.5 h-full"
                      >
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedItem(project)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedItem(project);
                            }
                          }}
                          className={`relative h-[176px] sm:h-[188px] w-full overflow-hidden rounded-[18px] border border-white/65 dark:border-sky-100/15 cursor-pointer ${
                            hasWhiteCanvas
                              ? "bg-white"
                              : "bg-gradient-to-br from-sky-100/80 via-cyan-50/70 to-blue-100/70 dark:from-[#0a2a4d]/85 dark:via-[#061f3d]/85 dark:to-[#092b50]/85"
                          }`}
                        >
                          {previewPdfUrl ? (
                            <PdfPreview
                              url={previewPdfUrl}
                              title={project.title}
                              interactive={false}
                            />
                          ) : safeImageUrl && !imgBroken ? (
                            <img
                              src={safeImageUrl}
                              alt={project.title}
                              onError={() => markImageBroken(safeImageUrl)}
                              className={`w-full h-full object-cover object-top group-hover:scale-[1.04] transition duration-500 ${
                                isArticle || isCert ? "bg-white" : ""
                              }`}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center gap-1.5 text-[#0284C7]/55 dark:text-cyan-300/45 font-bold text-sm px-4 text-center">
                              {isCert ? (
                                <Award className="w-5 h-5 shrink-0" />
                              ) : isArticle ? (
                                <BookOpen className="w-5 h-5 shrink-0" />
                              ) : (
                                <Briefcase className="w-5 h-5 shrink-0" />
                              )}
                              <span className="line-clamp-2">
                                {project.title}
                              </span>
                            </div>
                          )}

                          {meta.isFeatured && (
                            <span
                              className={`pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold text-amber-600 dark:text-amber-300 ${
                                hasWhiteCanvas
                                  ? "bg-white/90 dark:bg-[#062644]/85 border border-slate-200/80 dark:border-white/20 shadow-sm"
                                  : "glass-pill"
                              }`}
                            >
                              <Star className="w-3 h-3 fill-current" />
                              <span>Unggulan</span>
                            </span>
                          )}

                          {openPdfUrl && !previewPdfUrl && (
                            <span
                              className={`pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold text-[#0369A1] dark:text-cyan-200 ${
                                hasWhiteCanvas
                                  ? "bg-white/90 dark:bg-[#062644]/85 border border-slate-200/80 dark:border-white/20 shadow-sm"
                                  : "glass-pill"
                              }`}
                            >
                              <FileText className="w-3 h-3" />
                              <span>PDF</span>
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleLike(itemId);
                            }}
                            aria-label={
                              isLiked ? "Batal sukai item" : "Sukai item"
                            }
                            className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition ${
                              hasWhiteCanvas
                                ? "bg-white/90 dark:bg-[#062644]/85 border border-slate-200/80 dark:border-white/20 shadow-sm"
                                : "glass-pill"
                            }`}
                          >
                            <Heart
                              className={`w-3.5 h-3.5 transition ${
                                isLiked
                                  ? "fill-rose-500 text-rose-500"
                                  : hasWhiteCanvas
                                    ? "text-[#062644]/80 dark:text-sky-50"
                                    : "text-[#062644]/75 dark:text-sky-100/80"
                              }`}
                            />
                          </button>
                        </div>

                        <div className="flex-1 flex flex-col gap-2 px-0.5">
                          <div className="flex items-start justify-between gap-2">
                            <h3
                              onClick={() => setSelectedItem(project)}
                              className="text-[15px] font-bold leading-snug text-[#062644] dark:text-white line-clamp-2 cursor-pointer hover:text-[#0284C7] dark:hover:text-cyan-300 transition"
                            >
                              {project.title}
                            </h3>
                          </div>

                          {(meta.issuer || meta.dateLabel) && (
                            <p className="text-[11px] font-semibold text-[#0284C7] dark:text-cyan-300/90">
                              {[meta.issuer, meta.dateLabel]
                                .filter(Boolean)
                                .join(" • ")}
                            </p>
                          )}

                          {meta.description && (
                            <p className="text-[12.5px] leading-relaxed text-[#062644]/70 dark:text-sky-100/70 line-clamp-3">
                              {meta.description}
                            </p>
                          )}

                          {meta.techList.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {meta.techList.slice(0, 3).map((tech) => (
                                <span
                                  key={`${itemId}-${tech}`}
                                  className="px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-white/55 dark:bg-sky-200/10 border border-white/75 dark:border-sky-100/12 text-[#0369A1] dark:text-cyan-200"
                                >
                                  {tech}
                                </span>
                              ))}
                              {meta.techList.length > 3 && (
                                <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold text-[#062644]/55 dark:text-sky-100/55">
                                  +{meta.techList.length - 3}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="pt-2.5 mt-auto border-t border-sky-900/10 dark:border-sky-100/12 flex items-center justify-between gap-2 px-0.5">
                          <button
                            type="button"
                            onClick={() => setSelectedItem(project)}
                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#062644]/80 dark:text-sky-100/80 hover:text-[#0284C7] dark:hover:text-cyan-300 transition"
                          >
                            <span>Lihat Detail</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>

                          <div className="flex items-center gap-1.5">
                            {meta.githubUrl && (
                              <a
                                href={meta.githubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="glass-pill inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold text-[#062644] dark:text-sky-50 hover:brightness-105 transition"
                              >
                                <span>Kode</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}

                            {safeDemoUrl ? (
                              <a
                                href={safeDemoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="glass-pill inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold text-[#0369A1] dark:text-cyan-200 hover:brightness-105 transition"
                              >
                                <span>
                                  {isDemoPdf
                                    ? "PDF"
                                    : isCert
                                      ? "Kredensial"
                                      : isArticle
                                        ? "Baca"
                                        : "Demo"}
                                </span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : openPdfUrl ? (
                              <a
                                href={openPdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="glass-pill inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold text-[#0369A1] dark:text-cyan-200 hover:brightness-105 transition"
                              >
                                <span>PDF</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : null}
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </section>

        {/* ================= KONTAK ================= */}
        <section id="kontak" className="scroll-mt-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.4 }}
            className="glass-card p-5 sm:p-7 md:p-9 grid grid-cols-1 md:grid-cols-12 gap-7 md:gap-10"
          >
            <div className="md:col-span-5 flex flex-col justify-between gap-5">
              <div className="flex flex-col gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-[#0284C7] dark:text-cyan-300">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>Kontak</span>
                </span>
                <h2 className="text-[22px] md:text-[26px] font-extrabold leading-tight text-[#062644] dark:text-white">
                  Mari Berkolaborasi
                </h2>
                <p className="text-[13px] md:text-[14.5px] leading-relaxed text-[#062644]/72 dark:text-sky-100/72">
                  Punya ide proyek, peluang magang, atau sekadar ingin
                  berdiskusi? Kirimkan pesan melalui formulir di samping.
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                {contactEmail && (
                  <a
                    href={`mailto:${contactEmail}`}
                    className="glass-pill rounded-2xl px-4 py-3 inline-flex items-center gap-2.5 text-[12.5px] font-semibold text-[#062644] dark:text-sky-50 hover:brightness-105 transition w-fit max-w-full"
                  >
                    <Mail className="w-4 h-4 text-[#0284C7] dark:text-cyan-300 shrink-0" />
                    <span className="truncate">{contactEmail}</span>
                  </a>
                )}

                <div className="glass-pill rounded-2xl px-4 py-2.5 inline-flex items-center gap-2.5 w-fit">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isAvailable
                        ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]"
                        : "bg-slate-400"
                    }`}
                  />
                  <span className="text-[11.5px] font-semibold text-[#062644] dark:text-sky-50">
                    {isAvailable
                      ? "Tersedia untuk proyek baru"
                      : "Saat ini fokus pada proyek berjalan"}
                  </span>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleContactSubmit}
              className="md:col-span-7 flex flex-col gap-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-name"
                    className="text-[12px] font-semibold text-[#062644]/85 dark:text-sky-100/85 pl-1"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Nama Anda"
                    className="h-11 rounded-2xl px-4 text-[13.5px] bg-white/65 dark:bg-[#061f3d]/65 border border-white/85 dark:border-sky-100/18 text-[#062644] dark:text-white placeholder:text-[#062644]/40 dark:placeholder:text-sky-100/40 focus:outline-none focus:ring-2 focus:ring-sky-400/60 transition"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-email"
                    className="text-[12px] font-semibold text-[#062644]/85 dark:text-sky-100/85 pl-1"
                  >
                    Alamat Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="email@contoh.com"
                    className="h-11 rounded-2xl px-4 text-[13.5px] bg-white/65 dark:bg-[#061f3d]/65 border border-white/85 dark:border-sky-100/18 text-[#062644] dark:text-white placeholder:text-[#062644]/40 dark:placeholder:text-sky-100/40 focus:outline-none focus:ring-2 focus:ring-sky-400/60 transition"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-message"
                  className="text-[12px] font-semibold text-[#062644]/85 dark:text-sky-100/85 pl-1"
                >
                  Pesan
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={4}
                  value={form.message}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, message: e.target.value }))
                  }
                  placeholder="Ceritakan singkat tentang proyek atau pesan Anda..."
                  className="rounded-2xl px-4 py-3 text-[13.5px] bg-white/65 dark:bg-[#061f3d]/65 border border-white/85 dark:border-sky-100/18 text-[#062644] dark:text-white placeholder:text-[#062644]/40 dark:placeholder:text-sky-100/40 focus:outline-none focus:ring-2 focus:ring-sky-400/60 resize-none transition"
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                className="glass-btn-primary self-start inline-flex items-center gap-2 rounded-full h-11 px-6 text-[13.5px] font-semibold text-white hover:brightness-110 active:scale-[0.98] disabled:opacity-65 disabled:cursor-not-allowed transition"
              >
                {sending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mengirim...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Kirim Pesan</span>
                  </>
                )}
              </button>
            </form>
          </motion.div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="mx-auto max-w-6xl px-5 mt-12 md:mt-16 text-center text-[12px] font-medium text-[#062644]/60 dark:text-sky-100/55">
        <p>
          © {new Date().getFullYear()} {displayName}. Hak cipta dilindungi.
        </p>
      </footer>

      {/* NAVIGASI BAWAH MOBILE */}
      <nav
        aria-label="Navigasi cepat mobile"
        className="md:hidden fixed bottom-3 inset-x-4 z-40"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto max-w-sm glass-nav-capsule rounded-full p-1.5 grid grid-cols-4 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2 rounded-full text-[10px] font-semibold transition-colors ${
                  active
                    ? "text-[#0369A1] dark:text-white"
                    : "text-[#062644]/68 dark:text-sky-100/68"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-bottom-nav-active"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-white/75 dark:bg-sky-400/24 border border-white/90 dark:border-cyan-200/35"
                  />
                )}
                <Icon className="w-4 h-4 relative z-10 shrink-0" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* MODAL DETAIL PROYEK / SERTIFIKAT / PUBLIKASI */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedItem(null)}
            className="fixed inset-0 z-50 bg-[#021426]/55 backdrop-blur-sm p-4 sm:p-6 flex items-center justify-center overflow-y-auto"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="detail-modal-title"
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-surface-strong rounded-[28px] w-full max-w-2xl overflow-hidden my-auto max-h-[90dvh] flex flex-col"
            >
              <div
                className={`relative min-h-[190px] max-h-[48dvh] flex items-center justify-center overflow-hidden ${
                  selectedPreviewPdfUrl
                    ? "bg-white"
                    : "bg-sky-100/50 dark:bg-[#061f3d]/70"
                }`}
              >
                {selectedPreviewPdfUrl ? (
                  <PdfPreview
                    url={selectedPreviewPdfUrl}
                    title={selectedItem.title}
                    interactive
                    className="w-full h-[46dvh] min-h-[220px]"
                  />
                ) : selectedImageUrl && !selectedImgBroken ? (
                  <img
                    src={selectedImageUrl}
                    alt={selectedItem.title}
                    onError={() => markImageBroken(selectedImageUrl)}
                    className={`max-h-[48dvh] object-contain ${
                      selectedItem.type === "article" ||
                      selectedItem.type === "certificate"
                        ? "w-auto max-w-full bg-white"
                        : "w-full"
                    }`}
                  />
                ) : selectedItem.type === "certificate" ? (
                  <div className="py-14 flex flex-col items-center gap-2 text-[#0284C7]/60 dark:text-cyan-300/60">
                    <Award className="w-12 h-12" />
                    <span className="text-xs font-semibold">Sertifikat</span>
                  </div>
                ) : selectedItem.type === "article" ? (
                  <div className="py-14 flex flex-col items-center gap-2 text-[#0284C7]/60 dark:text-cyan-300/60">
                    <BookOpen className="w-12 h-12" />
                    <span className="text-xs font-semibold">Publikasi</span>
                  </div>
                ) : (
                  <div className="py-14 flex flex-col items-center gap-2 text-[#0284C7]/60 dark:text-cyan-300/60">
                    <Briefcase className="w-12 h-12" />
                    <span className="text-xs font-semibold">
                      Proyek Website
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  aria-label="Tutup detail"
                  className={`absolute top-3.5 right-3.5 w-9 h-9 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition z-10 ${
                    selectedHasWhiteCanvas
                      ? "bg-white/90 text-[#062644] dark:bg-[#062644]/85 dark:text-sky-50 border border-slate-200/80 dark:border-white/20 shadow-sm"
                      : "glass-pill text-[#062644] dark:text-sky-50"
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 sm:p-6 overflow-y-auto flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#0284C7] dark:text-cyan-300">
                      {selectedItem.type === "certificate" ? (
                        <Award className="w-3 h-3" />
                      ) : selectedItem.type === "article" ? (
                        <BookOpen className="w-3 h-3" />
                      ) : (
                        <Briefcase className="w-3 h-3" />
                      )}
                      <span>{getTypeLabel(selectedItem.type)}</span>
                    </span>

                    {selectedMeta?.isFeatured && (
                      <span className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold text-amber-600 dark:text-amber-300">
                        <Star className="w-3 h-3 fill-current" />
                        <span>Unggulan</span>
                      </span>
                    )}

                    {(selectedMeta?.issuer || selectedMeta?.dateLabel) && (
                      <span className="text-[11.5px] font-semibold text-[#062644]/65 dark:text-sky-100/65">
                        {[selectedMeta?.issuer, selectedMeta?.dateLabel]
                          .filter(Boolean)
                          .join(" • ")}
                      </span>
                    )}
                  </div>

                  <h3
                    id="detail-modal-title"
                    className="text-[18px] sm:text-[21px] font-extrabold leading-snug text-[#062644] dark:text-white"
                  >
                    {selectedItem.title}
                  </h3>
                </div>

                {selectedMeta?.description ? (
                  <p className="text-[13.5px] leading-relaxed text-[#062644]/78 dark:text-sky-100/78 whitespace-pre-line">
                    {selectedMeta.description}
                  </p>
                ) : (
                  <p className="text-[13px] italic text-[#062644]/55 dark:text-sky-100/55">
                    Belum ada deskripsi tambahan untuk item ini.
                  </p>
                )}

                {selectedMeta && selectedMeta.techList.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedMeta.techList.map((tech) => (
                      <span
                        key={`modal-${tech}`}
                        className="glass-pill rounded-full px-3 py-1 text-[11.5px] font-semibold text-[#0369A1] dark:text-cyan-200"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-sky-900/10 dark:border-sky-100/12 flex flex-wrap items-center justify-end gap-2.5">
                  {selectedMeta?.githubUrl && (
                    <a
                      href={selectedMeta.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="glass-pill inline-flex items-center gap-1.5 rounded-full h-10 px-4 text-xs font-semibold text-[#062644] dark:text-sky-50 hover:brightness-105 transition"
                    >
                      <span>Kode Sumber</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}

                  {selectedDemoUrl ? (
                    <a
                      href={selectedDemoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="glass-btn-primary inline-flex items-center gap-1.5 rounded-full h-10 px-5 text-xs font-semibold text-white hover:brightness-110 transition"
                    >
                      <span>
                        {selectedDemoIsPdf
                          ? "Buka PDF"
                          : selectedItem.type === "certificate"
                            ? "Lihat Kredensial"
                            : selectedItem.type === "article"
                              ? "Baca Publikasi"
                              : "Kunjungi Demo"}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : selectedOpenPdfUrl ? (
                    <a
                      href={selectedOpenPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="glass-btn-primary inline-flex items-center gap-1.5 rounded-full h-10 px-5 text-xs font-semibold text-white hover:brightness-110 transition"
                    >
                      <span>Buka PDF</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="glass-pill inline-flex items-center justify-center rounded-full h-10 px-5 text-xs font-semibold text-[#062644] dark:text-sky-50 hover:brightness-105 transition"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
