"use client";

// Mémorise utm_source/utm_campaign dès l'arrivée sur le site (sessionStorage,
// pas de cookie) pour pouvoir les rattacher à des événements survenant plus
// tard dans la visite (inscription, paiement) même une fois ces paramètres
// disparus de l'URL. Jamais de donnée personnelle ici : uniquement la
// provenance marketing de la visite.
const UTM_SOURCE_KEY = "oons-utm-source";
const UTM_CAMPAIGN_KEY = "oons-utm-campaign";

export function captureUtmParams(): void {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  const source = params.get("utm_source");
  const campaign = params.get("utm_campaign");
  try {
    if (source) window.sessionStorage.setItem(UTM_SOURCE_KEY, source);
    if (campaign) window.sessionStorage.setItem(UTM_CAMPAIGN_KEY, campaign);
  } catch {
    // sessionStorage indisponible : attribution UTM simplement absente pour cette visite.
  }
}

export function getStoredUtmParams(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const source = window.sessionStorage.getItem(UTM_SOURCE_KEY);
    const campaign = window.sessionStorage.getItem(UTM_CAMPAIGN_KEY);
    return {
      ...(source ? { utm_source: source } : {}),
      ...(campaign ? { utm_campaign: campaign } : {}),
    };
  } catch {
    return {};
  }
}
