import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";
import { normalizeProject } from "@/lib/queries";
import {
  isProjectType,
  isSafeUrl,
  parsePositiveInt,
  parseTags,
} from "@/lib/validation";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: Request, context: RouteContext) {
  const { id } = await context.params;
  const projectId = parsePositiveInt(id);
  if (!projectId) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT * FROM projects WHERE id = ? LIMIT 1",
      [projectId],
    );
    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Data tidak ditemukan." },
        { status: 404 },
      );
    }
    return NextResponse.json(normalizeProject(rows[0] as never));
  } catch (error) {
    console.error("GET /api/projects/[id] error:", error);
    return NextResponse.json({ error: "Gagal memuat data." }, { status: 500 });
  }
}

export async function PUT(req: Request, context: RouteContext) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const projectId = parsePositiveInt(id);
  if (!projectId) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  try {
    const body = await req.json();
    const type = isProjectType(body?.type) ? body.type : null;
    const title = String(body?.title || "").trim();
    const category = String(body?.category || "").trim();
    const description = String(body?.description || "").trim() || null;
    const rawImage = String(body?.image_url || "").trim();
    const rawDemo = String(body?.demo_url || "").trim();
    const imageUrl = rawImage && isSafeUrl(rawImage) ? rawImage : null;
    const demoUrl = rawDemo && isSafeUrl(rawDemo) ? rawDemo : null;
    const year =
      String(body?.year || "")
        .trim()
        .slice(0, 20) || null;
    const tags = parseTags(body?.tags);
    const isFeatured = body?.is_featured ? 1 : 0;

    if (!type || !title || !category) {
      return NextResponse.json(
        { error: "Tipe, judul, dan kategori wajib diisi dengan benar." },
        { status: 400 },
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE projects
       SET type = ?, title = ?, category = ?, description = ?, image_url = ?, demo_url = ?, year = ?, tags = ?, is_featured = ?
       WHERE id = ?`,
      [
        type,
        title,
        category,
        description,
        imageUrl,
        demoUrl,
        year,
        JSON.stringify(tags),
        isFeatured,
        projectId,
      ],
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Data tidak ditemukan." },
        { status: 404 },
      );
    }

    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT * FROM projects WHERE id = ? LIMIT 1",
      [projectId],
    );

    return NextResponse.json(normalizeProject(rows[0] as never));
  } catch (error) {
    console.error("PUT /api/projects/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data." },
      { status: 500 },
    );
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const projectId = parsePositiveInt(id);
  if (!projectId) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  try {
    const [result] = await pool.execute<ResultSetHeader>(
      "DELETE FROM projects WHERE id = ?",
      [projectId],
    );
    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Data tidak ditemukan." },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/projects/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus data." },
      { status: 500 },
    );
  }
}
