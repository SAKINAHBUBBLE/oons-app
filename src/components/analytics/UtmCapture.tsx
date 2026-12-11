"use client";

import { useEffect } from "react";
import { captureUtmParams } from "@/lib/utmTracking";

// Composant invisible monté une fois dans le layout racine (server component,
// qui ne peut pas avoir son propre effet) : capture les paramètres utm_* de
// l'URL d'entrée dès le premier chargement de n'importe quelle page.
export function UtmCapture() {
  useEffect(() => {
    captureUtmParams();
  }, []);
  return null;
}
