import { NextResponse } from "next/server";
import { getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";

const MAX_RESULTS = 12;

// Lecture publique (pas d'authentification) : uniquement les avis approuvés
// par un·e admin ET explicitement rendus publics par leur auteur·ice (case
// à cocher à la soumission). Voir aussi firestore.rules, qui autorise la
// même condition en lecture directe — cette route sert simplement de façade
// stable pour la page de vente (champs minimaux, triés, limités).
//
// Tri fait ici (pas via orderBy Firestore) pour n'avoir besoin que de deux
// filtres d'égalité, couverts par les index automatiques — pas d'index
// composite à créer à la main dans la console Firebase.
export async function GET() {
  try {
    const snapshot = await getFirebaseAdminFirestore()
      .collection("reviews")
      .where("status", "==", "approved")
      .where("isPublic", "==", true)
      .get();

    const reviews = snapshot.docs
      .map((doc) => {
        const data = doc.data();
        return {
          pseudo: data.pseudo as string,
          rating: data.rating as number,
          whatItBrought: data.whatItBrought as string,
          createdAtMs: (data.createdAt?.toMillis?.() as number | undefined) ?? 0,
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, MAX_RESULTS)
      .map(({ pseudo, rating, whatItBrought }) => ({ pseudo, rating, whatItBrought }));

    return NextResponse.json({ reviews });
  } catch (err) {
    // Ne jamais faire planter la page de vente pour ça : section cachée si
    // la lecture échoue (ex. avant que des avis existent).
    console.error(err);
    return NextResponse.json({ reviews: [] });
  }
}
