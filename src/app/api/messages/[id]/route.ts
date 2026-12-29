import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
import pool from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";
import { parsePositiveInt } from "@/lib/validation";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, context: RouteContext) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const messageId = parsePositiveInt(id);
  if (!messageId) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  try {
    const body = await req.json();
    const isRead = body?.is_read ? 1 : 0;

    const [result] = await pool.execute<ResultSetHeader>(
      "UPDATE messages SET is_read = ? WHERE id = ?",
      [isRead, messageId],
    );
    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Pesan tidak ditemukan." },
        { status: 404 },
      );
    }

    return NextResponse.json({ ok: true, is_read: Boolean(isRead) });
  } catch (error) {
    console.error("PATCH /api/messages/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status pesan." },
      { status: 500 },
    );
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const messageId = parsePositiveInt(id);
  if (!messageId) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  try {
    const [result] = await pool.execute<ResultSetHeader>(
      "DELETE FROM messages WHERE id = ?",
      [messageId],
    );
    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Pesan tidak ditemukan." },
        { status: 404 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/messages/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus pesan." },
      { status: 500 },
    );
  }
}
