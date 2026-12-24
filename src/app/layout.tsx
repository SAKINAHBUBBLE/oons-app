import type { Metadata, Viewport } from "next";
import {
  Nunito,
  Caveat,
  Fredoka,
  Lora,
  Anton,
  DM_Sans,
  Caveat_Brush,
  Reenie_Beanie,
  Nanum_Pen_Script,
} from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { Header } from "@/components/layout/Header";
import { AppLaunchSplash } from "@/components/splash/AppLaunchSplash";
import { UtmCapture } from "@/components/analytics/UtmCapture";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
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

// Nouvelle identité ("refonte design", préfixe rd-) : chargées en plus des
// polices existantes, pas à leur place — tant que tous les écrans n'ont pas
// basculé (phase 2), les deux systèmes coexistent. Anton pour les titres en
// capitales et les chiffres géants, DM Sans pour le reste de l'interface.
const anton = Anton({
  variable: "--font-rd-anton",
  subsets: ["latin"],
  weight: "400",
});

const dmSans = DM_Sans({
  variable: "--font-rd-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
});

// Trois candidates pour l'annotation manuscrite ("à toi !", "chiche ?"...) :
// chargées toutes les trois le temps de la comparaison en phase 0, une seule
// restera une fois le choix fait.
const caveatBrush = Caveat_Brush({
  variable: "--font-rd-hand-caveat-brush",
  subsets: ["latin"],
  weight: "400",
});

const reenieBeanie = Reenie_Beanie({
  variable: "--font-rd-hand-reenie-beanie",
  subsets: ["latin"],
  weight: "400",
});

const nanumPenScript = Nanum_Pen_Script({
  variable: "--font-rd-hand-nanum-pen-script",
  subsets: ["latin"],
  weight: "400",
});

const SITE_URL = "https://oons.fr";
const SITE_TITLE = "Oons — Des questions pour se retrouver";
const SITE_DESCRIPTION =
  "Oons : une roue, une question, et une conversation qui prend son temps. Pensé pour les femmes musulmanes.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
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
    title: "Oons",
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: "Oons",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Oons" }],
    locale: "fr_FR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/og-image.png"],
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
      className={`${nunito.variable} ${caveat.variable} ${fredoka.variable} ${lora.variable} ${anton.variable} ${dmSans.variable} ${caveatBrush.variable} ${reenieBeanie.variable} ${nanumPenScript.variable}`}
    >
      <head>
        <link rel="preload" as="image" href="/brand/oons-logo-primary.svg" type="image/svg+xml" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <AppLaunchSplash />
        <UtmCapture />
        <Header />
        <LocaleProvider>{children}</LocaleProvider>
        <Analytics />
      </body>
    </html>
  );
}
