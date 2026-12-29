import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
import pool from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";
import { parsePositiveInt } from "@/lib/validation";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_req: Request, context: RouteContext) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const skillId = parsePositiveInt(id);
  if (!skillId) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  try {
    const [result] = await pool.execute<ResultSetHeader>(
      "DELETE FROM skills WHERE id = ?",
      [skillId],
    );
    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Keahlian tidak ditemukan." },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/skills/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus keahlian." },
      { status: 500 },
    );
  }
}
