import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
import pool from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";
import { getSkills } from "@/lib/queries";

export const runtime = "nodejs";

export async function GET() {
  try {
    const skills = await getSkills();
    return NextResponse.json(skills);
  } catch (error) {
    console.error("GET /api/skills error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil daftar keahlian." },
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
    const name = String(body?.name || "")
      .trim()
      .slice(0, 100);
    if (!name) {
      return NextResponse.json(
        { error: "Nama keahlian wajib diisi." },
        { status: 400 },
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      "INSERT INTO skills (name) VALUES (?)",
      [name],
    );

    return NextResponse.json({ id: result.insertId, name }, { status: 201 });
  } catch (error: unknown) {
    const err = error as { code?: string };
    if (err?.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { error: "Keahlian tersebut sudah ada." },
        { status: 409 },
      );
    }
    console.error("POST /api/skills error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan keahlian." },
      { status: 500 },
    );
  }
}
