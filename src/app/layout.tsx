import type { Metadata, Viewport } from "next";
import { Nunito, Caveat, Fredoka, Lora } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { Header } from "@/components/layout/Header";
import { AppLaunchSplash } from "@/components/splash/AppLaunchSplash";
import "./globals.css";

// Pose data-theme avant le premier rendu (script bloquant minimal) pour
// éviter un flash en clair au chargement quand le mode sombre est choisi.
const THEME_INIT_SCRIPT = `
try {
  var t = window.localStorage.getItem("oons-theme");
  if (t === "dark") document.documentElement.setAttribute("data-theme", "dark");
} catch (e) {}
`;

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "600", "800"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["600"],
});

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["600", "700"],
});

// Nom de variable CSS conservé (--font-fraunces) pour éviter de renommer
// toutes les feuilles de style qui la référencent : Fraunces a été remplacé
// par Lora (ascendantes/descendantes moins "tordues" : f, j...).
const lora = Lora({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Oons App",
  description: "Oons App",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Oons App",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#16264a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${nunito.variable} ${caveat.variable} ${fredoka.variable} ${lora.variable}`}
    >
      <head>
        <link rel="preload" as="image" href="/brand/oons-logo-primary.svg" type="image/svg+xml" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <AppLaunchSplash />
        <Header />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
