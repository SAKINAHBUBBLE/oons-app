# Statut du projet Oons

_Dernière mise à jour : 9 décembre 2026_

> Ce fichier se mémorise où en est le projet, pour reprendre facilement après une pause.
> À mettre à jour à la fin de chaque séance de travail.

## ✅ Fait

- Page de vente "Entre Nous" : structure complète du brief, plusieurs boutons d'achat variés, barre collante en bas, lien "Déjà client ? Se connecter", vrais écrans de l'app dans l'aperçu des questions.
- Connexion / inscription : email + mot de passe, Google, mot de passe oublié (Firebase Auth).
- La roue : équilibrée (2 segments par catégorie sur 10), son, animation, écran d'accueil (poème + règles) à la première utilisation.
- Écran des favoris : fonctionnel (ajout/suppression, filtres par catégorie), mais stocké uniquement sur l'appareil (pas lié au compte — voir "Limites connues").
- **Banque de questions remplacée par le tri final : 471 cartes** (Entre Nous + NAJWA fusionnées dans les 5 mêmes catégories), avec chrono (démarrage manuel uniquement) et tirage aléatoire (mots/couleurs/phrases) sur les cartes Défi concernées, et mise en forme en italique des mots entre `*astérisques*`.
- Icône de l'app, splash screen, manifest PWA.
- Statistiques (Vercel Analytics) : suivi des clics CTA, inscriptions, paiements.
- Protection temporaire du site par mot de passe (en attendant la fin du projet) — codée, à activer côté Vercel.
- **Le paiement débloque réellement l'accès, et c'est maintenant actif en production.** Webhook Stripe réel configuré, identifiants Firebase Admin en place sur Vercel, code fusionné et déployé. Un compte qui n'a pas payé est renvoyé vers la page de paiement ; après paiement confirmé, l'accès à la roue se débloque automatiquement.

## 🟡 Commencé mais pas fini

- **Page "Paramètres" / "Mon compte"** : structure présente, mais la plupart des réglages (langue, mode sombre, modifier infos, supprimer compte, aide & contact) affichent juste "Bientôt disponible".
- **Autres packs** ("En Famille", "En Couple", "Solo", "Pré-mariage") : visibles sur l'écran de sélection mais marqués "Bientôt disponible" — contenu non créé.

## ⬜ Pas commencé

- **Historique des questions** : la page existe mais affiche "Bientôt disponible", aucune question n'est encore enregistrée.
- **Mentions légales / CGV / Politique de confidentialité** : aucune page n'existe. Indispensable avant d'accepter de vrais paiements (le paiement lui-même fonctionne déjà en réel, donc ce point est maintenant urgent).
- Mode sombre, changement de langue, suppression de compte, modification des infos personnelles.

## 🔴 Bloqué / bug connu

1. **Pas de pages légales** (CGV, confidentialité) — risque juridique, maintenant que les paiements réels sont actifs. C'est le point le plus important.
2. Les favoris ne sont sauvegardés que sur l'appareil utilisé (pas sur le compte) — pas un bug à proprement parler, mais une limite à connaître : si l'utilisatrice change de téléphone, elle perd ses favoris.

## 💳 Stripe et le prix

- Le prix est codé en dur à **19,90 €** à un seul endroit (`src/app/api/checkout/route.ts`) et affiché identiquement sur la page de vente et la page de paiement.
- **Le compte Stripe est en mode réel (`sk_live_`/`rk_live_`)** : un paiement sur oons.fr prélève une vraie carte. Le webhook est configuré sur ce même compte réel (`acct_1UDPTAETLeCMUcCX`), événement `checkout.session.completed`, pointant vers `https://oons.fr/api/stripe-webhook`.
- Avant la première vraie vente, pense à vérifier une fois le parcours complet toi-même (payer avec une vraie carte à toi, ou demander à quelqu'un de confiance), pour confirmer que l'accès se débloque bien après paiement.

## ➡️ Prochaine action recommandée (une seule)

**Écrire et publier les pages légales (CGV, politique de confidentialité).** C'est le seul point bloquant restant, et il l'est devenu plus urgent puisque les paiements réels sont maintenant actifs.
