"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import {
  formatProfessionalDate,
  professionalKindLabel,
  professionalStatusLabel,
  professionalStatusTone,
  type ProfessionalDossier,
  type ProfessionalKind
} from "@/features/professionals/types";
import { messageErreur, versDemandesOfficine, versDossier, versEspaces, type DemandeOfficine } from "@/lib/proxymedoc/mapping";
import type { ActiveSpace } from "@/lib/sessionCore";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const TYPES_PIECES = "application/pdf,image/jpeg,image/png";

type Props = { dossier: ProfessionalDossier | null; initialKind: ProfessionalKind; activeSpace: ActiveSpace };

const STATUTS_OFFICINE: Record<string, { libelle: string; ton: string }> = {
  EN_ATTENTE: { libelle: "En cours d'examen", ton: "badge--warning" },
  VALIDEE: { libelle: "Validée", ton: "badge--success" },
  REJETEE: { libelle: "Rejetée", ton: "badge--danger" },
  SUSPENDUE: { libelle: "Suspendue", ton: "badge--danger" }
};

function verifierFichiers(fichiers: File[], max: number): string | null {
  if (fichiers.length === 0) return "Joignez au moins une pièce justificative.";
  if (fichiers.length > max) return `Au plus ${max} fichiers.`;
  for (const f of fichiers) {
    if (f.size === 0) return `Le fichier « ${f.name} » est vide.`;
    if (f.size > MAX_FILE_BYTES) return `Le fichier « ${f.name} » dépasse 5 Mo.`;
    if (f.type && !TYPES_PIECES.split(",").includes(f.type)) return `« ${f.name} » : PDF, JPEG ou PNG attendu.`;
  }
  return null;
}

/**
 * Dossier professionnel, routes du backend ProxyMédoc :
 *  - pharmacien : POST /api/pharmacies (demande d'ouverture d'officine, multipart), GET /api/pharmacies/mes-demandes ;
 *  - habilitation (médecin ou pharmacien titulaire) : POST /api/habilitations (multipart), GET /api/habilitations/me.
 */
export function ProfessionalDossierScreen({ dossier, initialKind, activeSpace }: Props) {
  const [current, setCurrent] = useState<ProfessionalDossier | null>(dossier);
  const [kind, setKind] = useState<ProfessionalKind>(
    dossier?.kind === "MEDECIN" || dossier?.kind === "PHARMACIEN" ? dossier.kind : initialKind
  );
  const [demandes, setDemandes] = useState<DemandeOfficine[]>([]);
  const [hasOfficineSpace, setHasOfficineSpace] = useState(false);
  const spaceHeaders = { "X-Active-Space": activeSpace };

  // Habilitation
  const [numero, setNumero] = useState(dossier?.licenseNumber ?? "");
  const [pieces, setPieces] = useState<File[]>([]);
  const [envoiHabilitation, setEnvoiHabilitation] = useState(false);
  const [erreurHabilitation, setErreurHabilitation] = useState<string | null>(null);

  // Ouverture d'officine
  const [nomOfficine, setNomOfficine] = useState("");
  const [telephoneOfficine, setTelephoneOfficine] = useState("");
  const [licence, setLicence] = useState("");
  const [adresse, setAdresse] = useState("");
  const [quartier, setQuartier] = useState("");
  const [ville, setVille] = useState("");
  const [pointRepere, setPointRepere] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [horaires, setHoraires] = useState("Lun-Ven 08:00-20:00, Sam 08:00-14:00");
  const [agrement, setAgrement] = useState<File | null>(null);
  const [rccm, setRccm] = useState<File | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [envoiOfficine, setEnvoiOfficine] = useState(false);
  const [erreurOfficine, setErreurOfficine] = useState<string | null>(null);

  const [success, setSuccess] = useState<string | null>(null);

  async function rechargerDemandes() {
    const response = await fetch("/api/app/api/pharmacies/mes-demandes", { headers: spaceHeaders, cache: "no-store" }).catch(
      () => null
    );
    if (response?.ok) setDemandes(versDemandesOfficine(await response.json().catch(() => [])));
  }

  async function rechargerDossier() {
    const response = await fetch("/api/app/api/habilitations/me", { headers: spaceHeaders, cache: "no-store" }).catch(
      () => null
    );
    if (response?.ok) setCurrent(versDossier(await response.json().catch(() => [])));
  }

  useEffect(() => {
    let annule = false;
    Promise.all([
      fetch("/api/app/api/pharmacies/mes-demandes", { headers: { "X-Active-Space": activeSpace }, cache: "no-store" }).catch(() => null),
      fetch("/api/app/api/auth/contextes", { headers: { "X-Active-Space": activeSpace }, cache: "no-store" }).catch(() => null)
    ]).then(async ([demandesRes, ctxRes]) => {
      if (annule) return;
      if (demandesRes?.ok) setDemandes(versDemandesOfficine(await demandesRes.json().catch(() => [])));
      if (ctxRes?.ok) {
        const spaces = versEspaces(await ctxRes.json().catch(() => null), "MOI");
        setHasOfficineSpace(spaces.spaces.some(s => s.space === "OFFICINE"));
      }
    }).catch(() => undefined);
    return () => {
      annule = true;
    };
  }, [activeSpace]);

  function positionActuelle() {
    if (!navigator.geolocation) {
      setErreurOfficine("La géolocalisation n'est pas disponible sur cet appareil.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLatitude(coords.latitude.toFixed(6));
        setLongitude(coords.longitude.toFixed(6));
      },
      () => setErreurOfficine("Position refusée : saisissez la latitude et la longitude.")
    );
  }

  async function demanderHabilitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErreurHabilitation(null);
    setSuccess(null);
    if (!numero.trim()) {
      setErreurHabilitation("Le numéro d'inscription à l'Ordre est requis.");
      return;
    }
    const erreur = verifierFichiers(pieces, 3);
    if (erreur) {
      setErreurHabilitation(erreur);
      return;
    }
    const form = new FormData();
    form.set("type", kind === "MEDECIN" ? "MEDECIN" : "PHARMACIEN_TITULAIRE");
    form.set("numero", numero.trim());
    for (const piece of pieces) form.append("pieces", piece, piece.name);
    setEnvoiHabilitation(true);
    try {
      const response = await fetch("/api/app/api/habilitations", { method: "POST", headers: spaceHeaders, body: form });
      const data = (await response.json().catch(() => ({}))) as unknown;
      if (!response.ok) {
        setErreurHabilitation(messageErreur(data, "La demande d'habilitation n'a pas pu être envoyée."));
        return;
      }
      setPieces([]);
      await rechargerDossier();
      setSuccess("Votre demande d'habilitation a été envoyée. L'équipe ProxyMédoc va l'examiner.");
    } catch {
      setErreurHabilitation("Service momentanément injoignable.");
    } finally {
      setEnvoiHabilitation(false);
    }
  }

  async function demanderOuverture(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErreurOfficine(null);
    setSuccess(null);
    if (!nomOfficine.trim()) return setErreurOfficine("Le nom de l'officine est requis.");
    const lat = Number(latitude);
    const lon = Number(longitude);
    if (!latitude.trim() || !longitude.trim() || !Number.isFinite(lat) || !Number.isFinite(lon)) {
      return setErreurOfficine("Placez l'officine : latitude et longitude sont requises.");
    }
    if (!agrement || !rccm) {
      return setErreurOfficine("L'agrément du ministère de la Santé et le registre de commerce (RCCM) sont requis.");
    }
    const erreur = verifierFichiers([agrement, rccm, ...photos], 5);
    if (erreur) return setErreurOfficine(erreur);

    const form = new FormData();
    const champs: Record<string, string> = {
      pharmacyName: nomOfficine.trim(),
      pharmacyPhone: telephoneOfficine.trim(),
      licence: licence.trim(),
      adresse: adresse.trim(),
      quartier: quartier.trim(),
      ville: ville.trim(),
      pointRepere: pointRepere.trim(),
      latitude: String(lat),
      longitude: String(lon),
      horaires: horaires.trim()
    };
    for (const [cle, valeur] of Object.entries(champs)) if (valeur) form.set(cle, valeur);
    form.set("agrementMinsante", agrement, agrement.name);
    form.set("fichierRc", rccm, rccm.name);
    for (const photo of photos) form.append("pharmacyImages", photo, photo.name);

    setEnvoiOfficine(true);
    try {
      const response = await fetch("/api/app/api/pharmacies", { method: "POST", headers: spaceHeaders, body: form });
      const data = (await response.json().catch(() => ({}))) as unknown;
      if (!response.ok) {
        setErreurOfficine(messageErreur(data, "La demande d'ouverture n'a pas pu être envoyée."));
        return;
      }
      await rechargerDemandes();
      setSuccess("Votre demande d'ouverture d'officine a été envoyée. Elle sera examinée avant publication.");
    } catch {
      setErreurOfficine("Service momentanément injoignable.");
    } finally {
      setEnvoiOfficine(false);
    }
  }

  const habilitationEnCours = current?.status === "EN_ATTENTE" || current?.status === "VALIDE";
  const demandeEnCours = demandes.some(d => d.statut === "EN_ATTENTE" || d.statut === "VALIDEE");
  const officineDejaRattachee = hasOfficineSpace || demandes.some(d => d.statut === "VALIDEE");

  return (
    <div className="stack">
      <nav className="tabs" aria-label="Type de dossier">
        {(["PHARMACIEN", "MEDECIN"] as const).map(value => (
          <button
            key={value}
            type="button"
            className={`tab${kind === value ? " tab--active" : ""}`}
            aria-pressed={kind === value}
            onClick={() => setKind(value)}
          >
            {value === "PHARMACIEN" ? "Pharmacien / officine" : "Médecin"}
          </button>
        ))}
      </nav>

      {success ? (
        <p className="alert alert--info" role="status">
          {success}
        </p>
      ) : null}

      {kind === "PHARMACIEN" ? (
        <section className="encart encart--large" aria-labelledby="titre-officine">
          <h2 id="titre-officine">1. Ouvrir votre officine</h2>
          <p className="small muted">
            La demande est faite depuis votre compte patient. Une fois validée, votre officine apparaît
            dans la recherche et l&apos;espace officine devient accessible.
          </p>

          {demandes.length > 0 ? (
            <ul className="lignes">
              {demandes.map(d => {
                const statut = STATUTS_OFFICINE[d.statut] ?? { libelle: d.statut, ton: "badge--info" };
                return (
                  <li className="ligne" key={d.id}>
                    <span className="ligne__texte">
                      <strong>{d.nom}</strong>
                      <span>
                        {[d.quartier, d.ville].filter(Boolean).join(" · ") || "Adresse à compléter"}
                        {d.motif ? ` · motif : ${d.motif}` : ""}
                      </span>
                    </span>
                    <span className={`badge ${statut.ton}`}>{statut.libelle}</span>
                  </li>
                );
              })}
            </ul>
          ) : null}

          {officineDejaRattachee ? (
            <p className="alert alert--info" role="status">
              Une officine est déjà rattachée à ce compte. Un compte ne peut être titulaire que d&apos;une seule officine.
            </p>
          ) : demandeEnCours ? (
            <p className="alert alert--info" role="status">
              Une demande d&apos;ouverture est déjà en cours d&apos;examen.
            </p>
          ) : (
            <form className="form" onSubmit={demanderOuverture}>
              <div className="field">
                <label htmlFor="nom-officine">Nom de l&apos;officine *</label>
                <input id="nom-officine" required value={nomOfficine} onChange={e => setNomOfficine(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="tel-officine">Téléphone de l&apos;officine</label>
                <input id="tel-officine" type="tel" value={telephoneOfficine} onChange={e => setTelephoneOfficine(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="licence">N° de licence</label>
                <input id="licence" value={licence} onChange={e => setLicence(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="adresse">Adresse</label>
                <input id="adresse" value={adresse} onChange={e => setAdresse(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="quartier">Quartier</label>
                <input id="quartier" value={quartier} onChange={e => setQuartier(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="ville">Ville</label>
                <input id="ville" value={ville} onChange={e => setVille(e.target.value)} placeholder="Ex. Yaoundé" />
              </div>
              <div className="field">
                <label htmlFor="repere">Point de repère</label>
                <input id="repere" value={pointRepere} onChange={e => setPointRepere(e.target.value)} placeholder="Ex. face à la poste" />
              </div>
              <div className="row">
                <div className="field">
                  <label htmlFor="latitude">Latitude *</label>
                  <input id="latitude" inputMode="decimal" required value={latitude} onChange={e => setLatitude(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="longitude">Longitude *</label>
                  <input id="longitude" inputMode="decimal" required value={longitude} onChange={e => setLongitude(e.target.value)} />
                </div>
                <button className="button button--contour" type="button" onClick={positionActuelle}>
                  Utiliser ma position
                </button>
              </div>
              <div className="field">
                <label htmlFor="horaires">Horaires</label>
                <input id="horaires" value={horaires} onChange={e => setHoraires(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="agrement">Agrément du ministère de la Santé * (PDF, JPEG ou PNG)</label>
                <input id="agrement" type="file" accept={TYPES_PIECES} required onChange={e => setAgrement(e.target.files?.[0] ?? null)} />
              </div>
              <div className="field">
                <label htmlFor="rccm">Registre de commerce (RCCM) *</label>
                <input id="rccm" type="file" accept={TYPES_PIECES} required onChange={e => setRccm(e.target.files?.[0] ?? null)} />
              </div>
              <div className="field">
                <label htmlFor="photos">Photos de l&apos;officine (facultatif, jusqu&apos;à 3)</label>
                <input
                  id="photos"
                  type="file"
                  accept="image/jpeg,image/png"
                  multiple
                  onChange={e => setPhotos(Array.from(e.target.files ?? []).slice(0, 3))}
                />
              </div>
              {erreurOfficine ? (
                <p className="alert alert--error" role="alert">
                  {erreurOfficine}
                </p>
              ) : null}
              <button className="button button--primary" type="submit" disabled={envoiOfficine}>
                {envoiOfficine ? "Envoi…" : "Envoyer la demande d'ouverture"}
              </button>
            </form>
          )}
        </section>
      ) : null}

      <section className="encart encart--large" aria-labelledby="titre-habilitation">
        <div className="row row--between">
          <h2 id="titre-habilitation">
            {kind === "PHARMACIEN" ? "2. Habilitation de pharmacien titulaire" : "Habilitation de médecin"}
          </h2>
          {current ? (
            <span className={`badge ${professionalStatusTone(current.status)}`}>{professionalStatusLabel(current.status)}</span>
          ) : null}
        </div>
        <p className="small muted">
          {kind === "PHARMACIEN"
            ? "Réservée au titulaire d'une officine déjà validée : faites-la depuis l'espace officine."
            : "Réservée aux comptes médecin : numéro d'inscription à l'Ordre des médecins et pièces justificatives."}
        </p>

        {current ? (
          <dl className="detail-grid">
            <dt>Type</dt>
            <dd>{professionalKindLabel(current.kind)}</dd>
            <dt>N° d&apos;inscription à l&apos;Ordre</dt>
            <dd>{current.licenseNumber ?? "—"}</dd>
            <dt>Pièces envoyées</dt>
            <dd>{current.documents.length}</dd>
            <dt>Valable jusqu&apos;au</dt>
            <dd>{formatProfessionalDate(current.validUntil)}</dd>
          </dl>
        ) : null}
        {current?.decisionReason ? (
          <p className="alert alert--error" role="status">
            Motif de la décision : {current.decisionReason}
          </p>
        ) : null}

        {!habilitationEnCours ? (
          <form className="form" onSubmit={demanderHabilitation}>
            <div className="field">
              <label htmlFor="numero-ordre">N° d&apos;inscription à l&apos;Ordre *</label>
              <input id="numero-ordre" required maxLength={60} value={numero} onChange={e => setNumero(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="pieces">Pièces justificatives * (1 à 3 fichiers PDF, JPEG ou PNG, 5 Mo max.)</label>
              <input
                id="pieces"
                type="file"
                accept={TYPES_PIECES}
                multiple
                required
                onChange={e => setPieces(Array.from(e.target.files ?? []))}
              />
            </div>
            {erreurHabilitation ? (
              <p className="alert alert--error" role="alert">
                {erreurHabilitation}
              </p>
            ) : null}
            <button className="button button--primary" type="submit" disabled={envoiHabilitation}>
              {envoiHabilitation ? "Envoi…" : "Envoyer la demande d'habilitation"}
            </button>
          </form>
        ) : (
          <p className="small muted">
            {current?.status === "VALIDE"
              ? "Votre habilitation est valide."
              : "Votre demande est en cours d'examen. Vous serez notifié après la décision."}
          </p>
        )}
      </section>

      <Link className="small" href="/compte/profil">
        ← Retour au profil
      </Link>
    </div>
  );
}
