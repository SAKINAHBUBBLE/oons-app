import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";

// Ne lit jamais ni n'expose la clé elle-même : seulement son préfixe
// (sk_test_ vs sk_live_), qui suffit à distinguer le mode Stripe actif —
// voir app/debug/acces-testeuses, seul endroit où ce résultat est affiché.
export async function GET(request: Request) {
  const adminEmail = await requireAdmin(request);
  if (!adminEmail) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    return NextResponse.json({ mode: "missing" });
  }
  if (key.startsWith("sk_test_")) {
    return NextResponse.json({ mode: "test" });
  }
  if (key.startsWith("sk_live_")) {
    return NextResponse.json({ mode: "live" });
  }
  return NextResponse.json({ mode: "unknown" });
}
