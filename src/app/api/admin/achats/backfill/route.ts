import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";
import { getFirebaseAdminAuth } from "@/lib/firebaseAdmin";
import { backfillPurchasesForUid } from "@/lib/purchaseBackfill";

// Outil de réconciliation manuelle (réservé admin) : /api/achats fait déjà la
// même chose automatiquement pour chaque compte au moment où il ouvre "Mes
// achats" (voir lib/purchaseBackfill.ts) — cette route sert surtout à
// vérifier/forcer la reconstitution pour un compte précis sans attendre
// qu'il rouvre la page lui-même.
export async function POST(request: Request) {
  const adminEmail = await requireAdmin(request);
  if (!adminEmail) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const targetEmail = typeof body?.email === "string" ? body.email.trim() : "";
  if (!targetEmail) {
    return NextResponse.json({ error: "Adresse e-mail manquante." }, { status: 400 });
  }

  let uid: string;
  try {
    uid = (await getFirebaseAdminAuth().getUserByEmail(targetEmail)).uid;
  } catch {
    return NextResponse.json({ error: "Aucun compte avec cette adresse." }, { status: 404 });
  }

  const createdCount = await backfillPurchasesForUid(uid);
  return NextResponse.json({ ok: true, createdCount });
}
