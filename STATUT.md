# Statut du projet Oons

_Dernière mise à jour : 27 novembre 2026_

> Ce fichier se mémorise où en est le projet, pour reprendre facilement après une pause.
> À mettre à jour à la fin de chaque séance de travail.

## ✅ Fait

- Page de vente "Entre Nous" : structure complète du brief, plusieurs boutons d'achat variés, barre collante en bas, lien "Déjà client ? Se connecter", vrais écrans de l'app dans l'aperçu des questions.
- Connexion / inscription : email + mot de passe, Google, mot de passe oublié (Firebase Auth).
- La roue : équilibrée (2 segments par catégorie sur 10), son, animation, écran d'accueil (poème + règles) à la première utilisation.
- Écran des favoris : fonctionnel (ajout/suppression, filtres par catégorie), mais stocké uniquement sur l'appareil (pas lié au compte — voir "Limites connues").
- Banque de questions : ~730 questions réparties sur 5 catégories (doux, profond, défi, décalé, spirituel).
- Icône de l'app, splash screen, manifest PWA.
- Statistiques (Vercel Analytics) : suivi des clics CTA, inscriptions, paiements.
- Protection temporaire du site par mot de passe (en attendant la fin du projet) — codée, à activer côté Vercel.
- **Le paiement débloque maintenant réellement l'accès** : une fois payé, un webhook Stripe pose un accès sur le compte, et la roue + les questions vérifient cet accès avant de s'afficher (sinon, renvoi vers la page de paiement). Code fait et testé automatiquement ; **nécessite une configuration manuelle sur Stripe et Firebase avant d'être actif en vrai** (voir section ci-dessous).

## 🟡 Commencé mais pas fini

- **Paiement Stripe → accès** : le code est en place (voir ci-dessus), mais tant que le webhook Stripe et les identifiants Firebase Admin ne sont pas configurés sur Vercel, ça ne fonctionnera pas en ligne. Étapes à faire listées dans la section "Configuration à faire".
- **Page "Paramètres" / "Mon compte"** : structure présente, mais la plupart des réglages (langue, mode sombre, modifier infos, supprimer compte, aide & contact) affichent juste "Bientôt disponible".
- **Autres packs** ("En Famille", "En Couple", "Solo", "Pré-mariage") : visibles sur l'écran de sélection mais marqués "Bientôt disponible" — contenu non créé.

## ⬜ Pas commencé

- **Historique des questions** : la page existe mais affiche "Bientôt disponible", aucune question n'est encore enregistrée.
- **Mentions légales / CGV / Politique de confidentialité** : aucune page n'existe. Indispensable avant d'accepter de vrais paiements.
- Mode sombre, changement de langue, suppression de compte, modification des infos personnelles.

## 🔴 Bloqué / bug connu

1. **Pas de pages légales** (CGV, confidentialité) — risque juridique si de vrais paiements commencent. C'est maintenant le point le plus important.
2. Les favoris ne sont sauvegardés que sur l'appareil utilisé (pas sur le compte) — pas un bug à proprement parler, mais une limite à connaître : si l'utilisatrice change de téléphone, elle perd ses favoris.

## 🔧 Configuration à faire (pour activer le lien paiement → accès)

Le code est prêt, mais il faut deux réglages manuels pour qu'il fonctionne vraiment en ligne — aucun des deux ne peut être fait depuis ce fil de discussion :

1. **Stripe** : Dashboard Stripe → Developers → Webhooks → Add endpoint → URL `https://oons.fr/api/stripe-webhook`, événement `checkout.session.completed`. Copier le "Signing secret" affiché, l'ajouter dans Vercel comme variable `STRIPE_WEBHOOK_SECRET`.
2. **Firebase** : Console Firebase → Paramètres du projet → Comptes de service → Générer une nouvelle clé privée (télécharge un fichier JSON). Ajouter dans Vercel trois variables : `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY` (copier la valeur `private_key` du JSON telle quelle).
3. Redéployer après avoir ajouté ces variables.

Tant que ce n'est pas fait, le paiement Stripe fonctionnera (prend bien l'argent) mais l'accès ne se débloquera jamais automatiquement — à surveiller en priorité avant toute vraie vente.

## 💳 Stripe et le prix

- Le prix est codé en dur à **19,90 €** à un seul endroit (`src/app/api/checkout/route.ts`) et affiché identiquement sur la page de vente et la page de paiement — pas d'incohérence trouvée dans le code.
- **Mode Stripe** : impossible à vérifier depuis cette session pour la version en ligne (oons.fr) — la vraie clé Stripe est stockée dans les réglages Vercel, pas dans le code. En local (fichier de config de développement), la clé est en mode **test**.
  → À vérifier toi-même sur vercel.com (Settings → Environment Variables → `STRIPE_SECRET_KEY`) : si elle commence par `sk_test_`, c'est le mode test (aucun vrai paiement) ; si elle commence par `sk_live_`, c'est le mode réel.

## ➡️ Prochaine action recommandée (une seule)

**Faire les deux réglages manuels listés dans "Configuration à faire"** (webhook Stripe + compte de service Firebase), pour que le lien paiement → accès fonctionne vraiment en ligne. Sans ça, le code est prêt mais inactif.
