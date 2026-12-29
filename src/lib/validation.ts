import type { ProjectType } from "@/types/database";

export const VALID_PROJECT_TYPES: ProjectType[] = [
  "project",
  "certificate",
  "article",
];

export function isProjectType(value: unknown): value is ProjectType {
  return (
    typeof value === "string" &&
    VALID_PROJECT_TYPES.includes(value as ProjectType)
  );
}

export function isPdfUrl(url?: string | null): boolean {
  if (!url) return false;
  return url.toLowerCase().split("?")[0].endsWith(".pdf");
}

export function isSafeUrl(url?: string | null): boolean {
  const trimmed = (url || "").trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith("/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  );
}

export function parseTags(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => String(item).trim())
      .filter(Boolean)
      .slice(0, 12);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) => String(item).trim())
            .filter(Boolean)
            .slice(0, 12);
        }
      } catch {
        // Fallback ke pemisah koma
      }
    }
    return trimmed
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
  }
  return [];
}

export function parsePositiveInt(value: string): number | null {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}
