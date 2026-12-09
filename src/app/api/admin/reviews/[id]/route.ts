import { NextResponse } from "next/server";
import { getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { requireAdmin } from "@/lib/adminGuard";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const adminEmail = await requireAdmin(request);
  if (!adminEmail) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { status?: unknown } | null;
  const status = body?.status;
  if (status !== "approved" && status !== "rejected") {
    return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
  }

  await getFirebaseAdminFirestore().collection("reviews").doc(id).update({ status });

  return NextResponse.json({ ok: true });
}
