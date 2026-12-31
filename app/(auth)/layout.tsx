/**
 * Écrans de connexion et d'inscription : plein écran en deux colonnes, sans la barre du site
 * ni le pied de page (écrans « Connexion » et « Inscription » de la maquette).
 * Chaque page fournit son propre <main id="contenu">.
 */
export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="auth-page">{children}</div>;
}
