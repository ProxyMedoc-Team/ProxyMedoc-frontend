import Link from "next/link";
import { BrandMark } from "@/components/layout/BrandMark";

type Props = {
  titre: string;
  texte: string;
};

const CODE_EXEMPLE = ["7", "2", "4", "8", "3", "1"];

/** Colonne menthe des écrans d'authentification : logo, accroche et petit ticket d'exemple. */
export function AuthAside({ titre, texte }: Props) {
  return (
    <aside className="auth-aside">
      <Link className="brand" href="/" aria-label="ProxyMédoc, retour à l'accueil">
        <BrandMark />
        <span className="brand__name">ProxyMédoc</span>
      </Link>
      <div className="auth-aside__texte">
        <p className="auth-aside__titre">{titre}</p>
        <p className="auth-aside__lead">{texte}</p>
      </div>
      <div className="ticket ticket--mini" aria-hidden="true">
        <div className="ticket__haut">
          <span className="ticket__titre">Ticket de retrait · exemple</span>
          <div className="ticket__code">
            {CODE_EXEMPLE.map((chiffre, i) => (
              <span className="ticket__chiffre" key={i}>
                {chiffre}
              </span>
            ))}
          </div>
        </div>
        <div className="ticket__bas ticket__bas--statut">Prête au retrait</div>
      </div>
    </aside>
  );
}
