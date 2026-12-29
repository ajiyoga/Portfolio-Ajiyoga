import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";
import { getProfile } from "@/lib/queries";
import { isSafeUrl } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  try {
    const profile = await getProfile();
    return NextResponse.json(profile);
  } catch (error) {
    console.error("GET /api/profile error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil profil." },
      { status: 500 },
    );
  }
}

export async function PUT(req: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = String(body?.name || "").trim();
    const role = String(body?.role || "").trim();
    const description = String(body?.description || "").trim() || null;
    const rawPhoto = String(body?.photo_url || "").trim();
    const rawCv = String(body?.cv_url || "").trim();
    const photoUrl = rawPhoto && isSafeUrl(rawPhoto) ? rawPhoto : null;
    const cvUrl = rawCv && isSafeUrl(rawCv) ? rawCv : null;
    const yearsExp = Math.max(0, Math.floor(Number(body?.years_exp) || 0));
    const projectsDone = Math.max(
      0,
      Math.floor(Number(body?.projects_done) || 0),
    );
    const clients = Math.max(0, Math.floor(Number(body?.clients) || 0));
    const isAvailable = body?.is_available === false ? 0 : 1;

    if (!name || !role) {
      return NextResponse.json(
        { error: "Nama dan peran wajib diisi." },
        { status: 400 },
      );
    }

    await pool.execute(
      `INSERT INTO profile (id, name, role, description, photo_url, cv_url, years_exp, projects_done, clients, is_available)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         role = VALUES(role),
         description = VALUES(description),
         photo_url = VALUES(photo_url),
         cv_url = VALUES(cv_url),
         years_exp = VALUES(years_exp),
         projects_done = VALUES(projects_done),
         clients = VALUES(clients),
         is_available = VALUES(is_available)`,
      [
        name,
        role,
        description,
        photoUrl,
        cvUrl,
        yearsExp,
        projectsDone,
        clients,
        isAvailable,
      ],
    );

    const updated = await getProfile();
    return NextResponse.json(updated);
  } catch (error) {
    console.error("PUT /api/profile error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui profil." },
      { status: 500 },
    );
  }
}
