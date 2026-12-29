import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { Timestamp } from "firebase-admin/firestore";
import { getStripe } from "@/lib/stripe";
import { mergeCustomClaims, getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebaseAdmin";
import { extractPurchaseRecord } from "@/lib/stripePurchaseRecord";
import { readSubscriptionState, type SubscriptionState } from "@/lib/subscription";
import { sendEmail } from "@/lib/email/send";
import { bienvenueAbonnementEmail } from "@/lib/email/templates/bienvenueAbonnement";
import { echecRenouvellementEmail } from "@/lib/email/templates/echecRenouvellement";
import { confirmationResiliationEmail } from "@/lib/email/templates/confirmationResiliation";
import { renouvellementAnnuelEmail } from "@/lib/email/templates/renouvellementAnnuel";
import { formatEuros, type SubscriptionPlan } from "@/data/pricing";

const DATE_FORMATTER = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });

// Statuts Stripe considérés comme donnant accès à l'application (claim
// hasPurchased). "past_due" garde l'accès pendant les tentatives de
// relance automatique de Stripe (voir e-mail 08) ; l'accès n'est retiré
// qu'à la résiliation effective (customer.subscription.deleted) ou si le
// statut devient définitivement négatif.
function grantsAccess(status: Stripe.Subscription.Status): boolean {
  return status === "active" || status === "trialing" || status === "past_due";
}

function planFromMetadata(metadata: Stripe.Metadata): SubscriptionPlan | null {
  return metadata.plan === "monthly" || metadata.plan === "annual" ? metadata.plan : null;
}

async function getUidAndPrenom(uid: string): Promise<{ email: string | undefined; prenom: string | null }> {
  const [authUser, userDoc] = await Promise.all([
    getFirebaseAdminAuth().getUser(uid),
    getFirebaseAdminFirestore().collection("users").doc(uid).get(),
  ]);
  const pseudo = userDoc.data()?.pseudo as string | undefined;
  return { email: authUser.email, prenom: pseudo ?? null };
}

async function handleSubscriptionChange(subscription: Stripe.Subscription): Promise<void> {
  const uid = subscription.metadata?.uid;
  if (!uid) return; // Abonnement créé hors de notre parcours (jamais en pratique) : rien à faire.

  const db = getFirebaseAdminFirestore();
  const userRef = db.collection("users").doc(uid);
  const hasAccess = grantsAccess(subscription.status);

  await mergeCustomClaims(uid, { hasPurchased: hasAccess });

  const currentPeriodEnd = subscription.items.data[0]?.current_period_end;

  const result = await db.runTransaction(async (transaction) => {
    const doc = await transaction.get(userRef);
    const state = readSubscriptionState(doc.data());

    const next: SubscriptionState = {
      ...state,
      status: hasAccess ? (subscription.status === "past_due" ? "past_due" : "active") : "canceled",
      plan: planFromMetadata(subscription.metadata) ?? state.plan,
      stripeCustomerId: typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id,
      stripeSubscriptionId: subscription.id,
      currentPeriodEnd: currentPeriodEnd ? Timestamp.fromMillis(currentPeriodEnd * 1000) : state.currentPeriodEnd,
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
    };

    // E-mail 05 (bienvenue), une seule fois par abonnement, à la première
    // activation (jamais à un renouvellement ni à une redélivrance Stripe du
    // même événement).
    let sendWelcome = false;
    if (hasAccess && next.welcomeEmailSentFor !== subscription.id) {
      next.welcomeEmailSentFor = subscription.id;
      next.activatedAt = Timestamp.now();
      sendWelcome = true;
    }

    // E-mail 09 (confirmation de résiliation), une seule fois, dès que la
    // résiliation est demandée (cancel_at_period_end passe à true) — pas à
    // la fin effective de l'accès.
    let sendCancelConfirmation = false;
    if (subscription.cancel_at_period_end && next.cancelEmailSentFor !== subscription.id) {
      next.cancelEmailSentFor = subscription.id;
      sendCancelConfirmation = true;
    }

    transaction.set(userRef, { subscription: next }, { merge: true });

    return { sendWelcome, sendCancelConfirmation, currentPeriodEnd };
  });

  if (result.sendWelcome) {
    const { email, prenom } = await getUidAndPrenom(uid);
    if (email) {
      const { subject, html, text } = bienvenueAbonnementEmail(prenom);
      await sendEmail({ to: email, subject, html, text });
    }
  }

  if (result.sendCancelConfirmation) {
    const { email, prenom } = await getUidAndPrenom(uid);
    if (email) {
      const accessEndsAtLabel = result.currentPeriodEnd
        ? DATE_FORMATTER.format(new Date(result.currentPeriodEnd * 1000))
        : null;
      const { subject, html, text } = confirmationResiliationEmail(prenom, accessEndsAtLabel);
      await sendEmail({ to: email, subject, html, text });
    }
  }
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription): Promise<void> {
  const uid = subscription.metadata?.uid;
  if (!uid) return;

  await mergeCustomClaims(uid, { hasPurchased: false });

  const userRef = getFirebaseAdminFirestore().collection("users").doc(uid);
  await userRef.set(
    { subscription: { status: "canceled", stripeSubscriptionId: subscription.id } },
    { merge: true },
  );
}

// La métadonnée uid (posée sur subscription_data.metadata au moment du
// checkout, voir api/checkout/route.ts) est recopiée par Stripe directement
// sur invoice.parent.subscription_details.metadata : pas besoin d'un appel
// API supplémentaire pour retrouver l'abonnement correspondant.
function resolveUidForInvoice(invoice: Stripe.Invoice): { uid: string; plan: SubscriptionPlan | null } | null {
  const details = invoice.parent?.subscription_details;
  const uid = details?.metadata?.uid;
  if (!uid) return null;
  return { uid, plan: planFromMetadata(details.metadata ?? {}) };
}

async function handleInvoicePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
  // Jamais pour un abandon de panier (première facture non payée en dehors
  // d'un abonnement déjà actif) ni pour une résiliation volontaire : seules
  // les factures de renouvellement d'un abonnement déjà en cours.
  if (invoice.billing_reason !== "subscription_cycle") return;

  const resolved = resolveUidForInvoice(invoice);
  if (!resolved) return;

  const { email, prenom } = await getUidAndPrenom(resolved.uid);
  if (!email) return;

  const { subject, html, text } = echecRenouvellementEmail(prenom);
  await sendEmail({ to: email, subject, html, text });
}

async function handleInvoiceUpcoming(invoice: Stripe.Invoice): Promise<void> {
  // Uniquement le rappel de renouvellement annuel (e-mail 10) : pas
  // d'équivalent mensuel dans les modèles validés par Asma.
  if (invoice.billing_reason !== "subscription_cycle") return;

  const resolved = resolveUidForInvoice(invoice);
  if (!resolved || resolved.plan !== "annual") return;

  const userRef = getFirebaseAdminFirestore().collection("users").doc(resolved.uid);
  const renewalDate = invoice.next_payment_attempt;
  if (!renewalDate) return;

  const shouldSend = await userRef.firestore.runTransaction(async (transaction) => {
    const doc = await transaction.get(userRef);
    const state = readSubscriptionState(doc.data());
    if (state.renewalReminderSentFor === invoice.id) return false;
    transaction.set(userRef, { subscription: { renewalReminderSentFor: invoice.id } }, { merge: true });
    return true;
  });
  if (!shouldSend) return;

  const { email, prenom } = await getUidAndPrenom(resolved.uid);
  if (!email) return;

  const { subject, html, text } = renouvellementAnnuelEmail(
    prenom,
    DATE_FORMATTER.format(new Date(renewalDate * 1000)),
    formatEuros(invoice.amount_due),
  );
  await sendEmail({ to: email, subject, html, text });
}

// Appelé par Stripe (pas par le navigateur) à chaque événement de paiement
// ou d'abonnement : c'est le seul endroit qui pose réellement l'accès côté
// serveur (claim Firebase "hasPurchased", lu ensuite par lib/purchase.ts),
// et qui déclenche les e-mails liés au cycle de vie de l'abonnement.
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Webhook Stripe non configuré." }, { status: 400 });
  }

  const payload = await request.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(payload, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Signature invalide." }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      // Mode "payment" historique (achat unique, avant le passage à
      // l'abonnement) : conservé pour ne jamais casser un achat déjà en
      // cours au moment du déploiement. Les nouvelles sessions sont toutes
      // en mode "subscription" et n'entrent jamais dans cette branche
      // (payment_status y est toujours absent/"no_payment_required").
      const sessionBase = event.data.object as Stripe.Checkout.Session;
      const uid = sessionBase.client_reference_id;
      if (uid && sessionBase.payment_status === "paid" && sessionBase.mode === "payment") {
        await mergeCustomClaims(uid, { hasPurchased: true });

        const session = await getStripe().checkout.sessions.retrieve(sessionBase.id, {
          expand: ["payment_intent.payment_method", "invoice"],
        });
        const record = extractPurchaseRecord(session);

        await getFirebaseAdminFirestore()
          .collection("purchases")
          .doc(session.id)
          .set(
            { uid, ...record, createdAt: Timestamp.fromMillis(record.createdAtSeconds * 1000) },
            { merge: true },
          );
      }
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
      await handleSubscriptionChange(event.data.object as Stripe.Subscription);
      break;
    case "customer.subscription.deleted":
      await handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
      break;
    case "invoice.payment_failed":
      await handleInvoicePaymentFailed(event.data.object as Stripe.Invoice);
      break;
    case "invoice.upcoming":
      await handleInvoiceUpcoming(event.data.object as Stripe.Invoice);
      break;
    default:
      break;
  }

  return NextResponse.json({ received: true });
}
