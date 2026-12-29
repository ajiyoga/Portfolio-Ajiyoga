export type ProjectType = "project" | "certificate" | "article";

export interface Profile {
  id: number;
  name: string;
  role: string;
  description: string | null;
  photo_url: string | null;
  cv_url: string | null;
  years_exp: number;
  projects_done: number;
  clients: number;
  is_available: boolean;
  updated_at?: string;
}

export interface Project {
  id: number;
  type: ProjectType;
  title: string;
  category: string;
  description: string | null;
  image_url: string | null;
  demo_url: string | null;
  year: string | null;
  tags: string[];
  is_featured: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Skill {
  id: number;
  name: string;
  created_at?: string;
}

export interface Message {
  id: number;
  name: string;
  email: string;
  message: string;
  is_read: boolean;
  created_at?: string;
}

export interface AdminUser {
  id: number;
  email: string;
  name: string;
}
