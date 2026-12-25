"use client";

// Lecture à voix haute d'une question (bouton "Écouter", planche 6) via
// l'API native du navigateur — aucun fichier audio, aucun service tiers.
// Le bouton qui utilise ceci doit rester masqué si `hasFrenchVoice()` est
// faux (ex. appareil sans voix française installée), plutôt que d'afficher
// une lecture dans une autre langue ou une erreur silencieuse.

function getFrenchVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  return voices.find((voice) => voice.lang.toLowerCase().startsWith("fr")) ?? null;
}

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function hasFrenchVoice(): boolean {
  return getFrenchVoice() !== null;
}

// Les voix se chargent de façon asynchrone sur certains navigateurs (liste
// vide au tout premier appel) : `callback` est rappelé quand la liste est
// mise à jour, pour réévaluer la disponibilité d'une voix française après le
// montage plutôt qu'une seule fois trop tôt.
export function onVoicesChanged(callback: () => void): () => void {
  if (!isSpeechSupported()) return () => {};
  window.speechSynthesis.addEventListener("voiceschanged", callback);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", callback);
}

export function speak(text: string, onEnd: () => void) {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "fr-FR";
  const voice = getFrenchVoice();
  if (voice) utterance.voice = voice;
  utterance.onend = onEnd;
  utterance.onerror = onEnd;
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
}
