import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
import pool from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";
import { getMessages } from "@/lib/queries";

export const runtime = "nodejs";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const messages = await getMessages();
    return NextResponse.json(messages);
  } catch (error) {
    console.error("GET /api/messages error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil pesan." },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body?.name || "")
      .trim()
      .slice(0, 120);
    const email = String(body?.email || "")
      .trim()
      .slice(0, 191);
    const message = String(body?.message || "")
      .trim()
      .slice(0, 4000);

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Semua kolom pesan wajib diisi." },
        { status: 400 },
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Format email tidak valid." },
        { status: 400 },
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      "INSERT INTO messages (name, email, message, is_read) VALUES (?, ?, ?, 0)",
      [name, email, message],
    );

    return NextResponse.json(
      { ok: true, id: result.insertId },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/messages error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan pesan." },
      { status: 500 },
    );
  }
}
