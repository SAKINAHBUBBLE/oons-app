import { redirect } from "next/navigation";

// Cet écran combiné (pseudo + e-mail + mot de passe) a été séparé en 3 pages
// dédiées (/pseudo, /app/parametres/email, /app/parametres/mot-de-passe).
// Redirection au cas où cette URL aurait déjà été partagée ou mise en favori.
export default function InfosRedirect() {
  redirect("/app/parametres");
}
