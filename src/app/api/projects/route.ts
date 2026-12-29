import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";
import { getProjects, normalizeProject } from "@/lib/queries";
import { isProjectType, isSafeUrl, parseTags } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  try {
    const projects = await getProjects();
    return NextResponse.json(projects);
  } catch (error) {
    console.error("GET /api/projects error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data portofolio." },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

    if (!type) {
      return NextResponse.json(
        { error: "Tipe item tidak valid (project, certificate, article)." },
        { status: 400 },
      );
    }
    if (!title || !category) {
      return NextResponse.json(
        { error: "Judul dan kategori wajib diisi." },
        { status: 400 },
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO projects (type, title, category, description, image_url, demo_url, year, tags, is_featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
      ],
    );

    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT * FROM projects WHERE id = ? LIMIT 1",
      [result.insertId],
    );

    return NextResponse.json(normalizeProject(rows[0] as never), {
      status: 201,
    });
  } catch (error) {
    console.error("POST /api/projects error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan data." },
      { status: 500 },
    );
  }
}
