import type { Metadata, Viewport } from "next";
import "../src/theme/globals.css";
import { ServiceWorkerRegistration } from "@/components/layout/ServiceWorkerRegistration";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://proxymedoc.cm"),
  title: {
    default: "Proxymedoc — Vos médicaments, réservés près de chez vous",
    template: "%s · Proxymedoc"
  },
  description:
    "Trouvez un médicament disponible dans une officine vérifiée à Douala ou Yaoundé, réservez-le et retirez-le avec un code.",
  applicationName: "Proxymedoc",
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
    title: "Proxymedoc",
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
    <html lang="fr">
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
