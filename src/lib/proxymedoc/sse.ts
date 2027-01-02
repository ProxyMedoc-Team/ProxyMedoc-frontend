/** Analyse pure des trames SSE (NOT-03), testable sans navigateur. */

export type EvenementSse = { event: string; data: string };

/**
 * Consomme un morceau de flux SSE et renvoie les trames complètes ainsi que le début de trame
 * encore incomplet, à réinjecter au morceau suivant. Les commentaires `: ping` sont ignorés.
 */
export function extraireEvenementsSse(bufferEtMorceau: string): {
  reste: string;
  evenements: EvenementSse[];
} {
  const texte = bufferEtMorceau.replace(/\r\n?/g, "\n");
  const blocs = texte.split("\n\n");
  const reste = blocs.pop() ?? "";
  const evenements: EvenementSse[] = [];

  for (const bloc of blocs) {
    let event = "message";
    const lignesData: string[] = [];
    for (const ligne of bloc.split("\n")) {
      if (!ligne || ligne.startsWith(":")) continue;
      const sep = ligne.indexOf(":");
      const champ = sep === -1 ? ligne : ligne.slice(0, sep);
      let valeur = sep === -1 ? "" : ligne.slice(sep + 1);
      if (valeur.startsWith(" ")) valeur = valeur.slice(1);
      if (champ === "event") event = valeur;
      else if (champ === "data") lignesData.push(valeur);
    }
    if (lignesData.length > 0) evenements.push({ event, data: lignesData.join("\n") });
  }
  return { reste, evenements };
}
