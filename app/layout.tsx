import type { Metadata } from "next";
import "../src/theme/globals.css";

export const metadata: Metadata = {
  title: "proxymedoc-frontend",
  description: "Projet généré par Yowyob Initializr"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
