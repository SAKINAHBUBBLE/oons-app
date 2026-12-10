import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";

export async function GET(request: Request) {
  const email = await requireAdmin(request);
  if (!email) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }
  return NextResponse.json({ ok: true });
}
