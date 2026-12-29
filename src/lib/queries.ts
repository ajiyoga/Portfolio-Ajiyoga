import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { isProjectType, parseTags } from "@/lib/validation";
import type { Message, Profile, Project, Skill } from "@/types/database";

interface ProfileRow extends RowDataPacket {
  id: number;
  name: string;
  role: string;
  description: string | null;
  photo_url: string | null;
  cv_url: string | null;
  years_exp: number;
  projects_done: number;
  clients: number;
  is_available: number;
  updated_at?: Date | string;
}

interface ProjectRow extends RowDataPacket {
  id: number;
  type: string;
  title: string;
  category: string;
  description: string | null;
  image_url: string | null;
  demo_url: string | null;
  year: string | null;
  tags: unknown;
  is_featured: number;
  created_at?: Date | string;
  updated_at?: Date | string;
}

interface SkillRow extends RowDataPacket {
  id: number;
  name: string;
  created_at?: Date | string;
}

interface MessageRow extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  message: string;
  is_read: number;
  created_at?: Date | string;
}

function toIso(val?: Date | string): string | undefined {
  if (!val) return undefined;
  return val instanceof Date ? val.toISOString() : String(val);
}

export function normalizeProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    description: row.description ?? null,
    photo_url: row.photo_url ?? null,
    cv_url: row.cv_url ?? null,
    years_exp: Number(row.years_exp || 0),
    projects_done: Number(row.projects_done || 0),
    clients: Number(row.clients || 0),
    is_available: Boolean(row.is_available),
    updated_at: toIso(row.updated_at),
  };
}

export function normalizeProject(row: ProjectRow): Project {
  return {
    id: row.id,
    type: isProjectType(row.type) ? row.type : "project",
    title: row.title,
    category: row.category,
    description: row.description ?? null,
    image_url: row.image_url ?? null,
    demo_url: row.demo_url ?? null,
    year: row.year ?? null,
    tags: parseTags(row.tags),
    is_featured: Boolean(row.is_featured),
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
  };
}

export function normalizeMessage(row: MessageRow): Message {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    message: row.message,
    is_read: Boolean(row.is_read),
    created_at: toIso(row.created_at),
  };
}

export async function getProfile(): Promise<Profile | null> {
  const [rows] = await pool.execute<ProfileRow[]>(
    "SELECT * FROM profile WHERE id = 1 LIMIT 1",
  );
  if (rows.length === 0) return null;
  return normalizeProfile(rows[0]);
}

export async function getProjects(): Promise<Project[]> {
  const [rows] = await pool.execute<ProjectRow[]>(
    "SELECT * FROM projects ORDER BY is_featured DESC, created_at DESC, id DESC",
  );
  return rows.map(normalizeProject);
}

export async function getSkills(): Promise<Skill[]> {
  const [rows] = await pool.execute<SkillRow[]>(
    "SELECT * FROM skills ORDER BY id ASC",
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    created_at: toIso(row.created_at),
  }));
}

export async function getMessages(): Promise<Message[]> {
  const [rows] = await pool.execute<MessageRow[]>(
    "SELECT * FROM messages ORDER BY is_read ASC, created_at DESC, id DESC",
  );
  return rows.map(normalizeMessage);
}

export async function getDashboardStats() {
  const [projects] = await getProjects().then((list) => [list]);
  const skills = await getSkills();
  const messages = await getMessages();
  return {
    websiteProjects: projects.filter((p) => p.type === "project").length,
    certificates: projects.filter((p) => p.type === "certificate").length,
    articles: projects.filter((p) => p.type === "article").length,
    skills: skills.length,
    totalMessages: messages.length,
    unreadMessages: messages.filter((m) => !m.is_read).length,
  };
}
