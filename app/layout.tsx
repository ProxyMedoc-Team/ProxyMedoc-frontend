import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk, IBM_Plex_Mono } from "next/font/google";
import "../src/theme/globals.css";
import { ServiceWorkerRegistration } from "@/components/layout/ServiceWorkerRegistration";

// Polices de la maquette : texte en Familjen Grotesk, codes et étiquettes en IBM Plex Mono.
const policeTexte = Familjen_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--police-texte"
});

const policeCode = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
  variable: "--police-code"
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://proxymedoc.cm"),
  title: {
    default: "ProxyMédoc — Vos médicaments, réservés près de chez vous",
    template: "%s · ProxyMédoc"
  },
  description:
    "Trouvez un médicament disponible dans une officine vérifiée à Douala ou Yaoundé, réservez-le et retirez-le avec un code.",
  applicationName: "ProxyMédoc",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" }
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }]
  },
  appleWebApp: {
    capable: true,
    title: "ProxyMédoc",
    statusBarStyle: "default"
  },
  formatDetection: {
    telephone: false
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#16784d"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${policeTexte.variable} ${policeCode.variable}`}>
      <body>
        <a className="skip-link" href="#contenu">
          Aller au contenu
        </a>
        <ServiceWorkerRegistration />
        {children}
      </body>
    </html>
  );
}
