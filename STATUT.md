# Statut du projet Oons

_Dernière mise à jour : 9 décembre 2026 (soir)_

> Ce fichier se mémorise où en est le projet, pour reprendre facilement après une pause.
> À mettre à jour à la fin de chaque séance de travail.

## ✅ Fait

- Page de vente "Entre Nous" : structure complète du brief, plusieurs boutons d'achat variés, barre collante en bas, lien "Déjà client ? Se connecter", vrais écrans de l'app dans l'aperçu des questions.
- Connexion / inscription : email + mot de passe, Google, mot de passe oublié (Firebase Auth). **Email de vérification envoyé automatiquement à l'inscription par email.**
- La roue : équilibrée (2 segments par catégorie sur 10), son, animation, écran d'accueil (poème + règles) à la première utilisation.
- Écran des favoris : fonctionnel (ajout/suppression, filtres par catégorie), mais stocké uniquement sur l'appareil (pas lié au compte — voir "Limites connues").
- Banque de questions remplacée par le tri final : **471 cartes** (Entre Nous + NAJWA fusionnées dans les 5 mêmes catégories), avec chrono (démarrage manuel uniquement) et tirage aléatoire (mots/couleurs/phrases) sur les cartes Défi concernées, et mise en forme en italique des mots entre `*astérisques*`.
- Icône de l'app, splash screen, manifest PWA.
- Statistiques (Vercel Analytics) : suivi des clics CTA, inscriptions, paiements.
- Protection temporaire du site par mot de passe (en attendant la fin du projet) — active.
- **Le paiement débloque réellement l'accès, actif en production.** Webhook Stripe réel + Firebase Admin configurés. Un compte qui n'a pas payé est renvoyé vers la page de paiement ; après paiement confirmé, l'accès à la roue se débloque automatiquement.
- **Reçu Stripe garanti par email** à chaque paiement (forcé dans le code, indépendant des réglages du compte Stripe).
- **Les 3 pages légales sont en ligne** : `/cgv`, `/mentions-legales`, `/confidentialite`, avec le texte des documents finalisés le 23/09. Tous les liens morts corrigés (pied de page, Profil, Paramètres). Case d'inscription corrigée ("CGV" + "politique de confidentialité", cliquables). Nouvelle case obligatoire sur la page de paiement : renonciation expresse au droit de rétractation (exigence légale distincte de l'acceptation des CGV).
  - Par choix explicite de l'utilisatrice (informée du risque légal) : le nom civil et l'adresse postale réels n'apparaissent pas sur ces pages publiques — remplacés par "sakinah.bubble" / adresse retirée. Les vrais documents avec identité complète existent par ailleurs en cas de contrôle.

## 🟡 Commencé mais pas fini

- **Page "Paramètres" / "Mon compte"** : structure présente, mais la plupart des réglages (langue, mode sombre, modifier infos, supprimer compte, aide & contact) affichent juste "Bientôt disponible".
- **Autres packs** ("En Famille", "En Couple", "Solo", "Pré-mariage") : visibles sur l'écran de sélection mais marqués "Bientôt disponible" — contenu non créé.

## ⬜ Pas commencé

- **Historique des questions** : la page existe mais affiche "Bientôt disponible", aucune question n'est encore enregistrée.
- Mode sombre, changement de langue, suppression de compte, modification des infos personnelles.
- Email de bienvenue personnalisé aux couleurs d'Oons (actuellement : email de vérification Firebase générique, non personnalisable visuellement — voir section dédiée).

## 🔴 Bloqué / bug connu

- Les favoris ne sont sauvegardés que sur l'appareil utilisé (pas sur le compte) — pas un bug à proprement parler, mais une limite à connaître : si l'utilisatrice change de téléphone, elle perd ses favoris.
- Plus aucun point bloquant critique identifié à ce jour.

### 🩹 Bug résolu le 9/12 : paiement reçu mais accès non débloqué

Un vrai paiement n'a pas débloqué l'accès. Cause : le webhook Stripe était enregistré sur `https://oons.fr/...` (sans "www"), alors que Vercel redirige automatiquement `oons.fr` vers `www.oons.fr`. Stripe ne suit pas les redirections pour livrer ses webhooks → 100 % d'échec de livraison, silencieux (aucune erreur visible ailleurs que dans le tableau de bord Stripe). Corrigé en changeant l'URL du webhook pour `https://www.oons.fr/api/stripe-webhook`, puis en renvoyant manuellement l'événement raté (accès débloqué rétroactivement pour la cliente concernée).

**Règle à retenir pour l'avenir** : toute URL externe pointant vers le site (webhook Stripe, redirection OAuth, etc.) doit toujours utiliser `www.oons.fr`, jamais `oons.fr` tout court.

## 🧪 À tester toi-même (je ne peux pas le vérifier depuis le code)

1. **Connexion Google en conditions réelles** : le code est correct, mais ça dépend de réglages Firebase/Google Cloud (domaines autorisés, écran de consentement) que je ne peux pas inspecter. Teste un vrai compte Google sur oons.fr.
2. **Email "mot de passe oublié"** : le code est correct, mais vérifie qu'il arrive bien (pas en spam) en conditions réelles.
3. **Premier vrai paiement** : fais un achat toi-même (ou via quelqu'un de confiance) pour confirmer de bout en bout : paiement → accès débloqué → reçu reçu par email.

## 💳 Stripe et le prix

- Le prix est codé en dur à **19,90 €** à un seul endroit (`src/app/api/checkout/route.ts`), affiché identiquement partout. Volontairement absent du texte des CGV (pas de montant chiffré, sur ta demande — évite de modifier les CGV à chaque changement de prix).
- **Le compte Stripe est en mode réel** (`acct_1UDPTAETLeCMUcCX`) : un paiement sur oons.fr prélève une vraie carte. Webhook configuré sur ce même compte, événement `checkout.session.completed`.

## ➡️ Prochaine action recommandée (une seule)

**Teste toi-même les 3 parcours de la section "À tester"** (Google, mot de passe oublié, premier vrai paiement) — c'est la dernière vérification avant d'inviter du monde en toute confiance. Il n'y a plus de blocage technique connu.
