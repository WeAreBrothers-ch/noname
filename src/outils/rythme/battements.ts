/* Le tempo et les battements du morceau, par programmation dynamique (D. Ellis,
   « Beat Tracking by Dynamic Programming », 2007, la méthode de librosa) : on
   cherche la suite d'instants qui tombe sur les attaques les plus fortes tout
   en gardant un écart presque régulier. Le tempo vient d'abord, de
   l'autocorrélation des attaques : l'écart qui revient le plus souvent. */

const BPM_MIN = 70;
const BPM_MAX = 180;
/** Le tempo le plus probable a priori, et l'écart permis autour, en octaves. */
const BPM_CENTRE = 120;
const ECART_OCTAVES = 1;
/** Plus la rigueur est grande, moins le tempo peut varier d'un battement à l'autre. */
const RIGUEUR = 100;
/** Le tempo s'affine sur huit battements d'un coup. */
const BATTEMENTS_D_AFFINAGE = 8;
/** Le lissage de la grille regarde quatre battements de chaque côté (environ deux secondes). */
const VOISINS = 4;

function moyenne(valeurs: ArrayLike<number>): number {
  let somme = 0;
  for (let i = 0; i < valeurs.length; i += 1) somme += valeurs[i] ?? 0;
  return valeurs.length === 0 ? 0 : somme / valeurs.length;
}

function ecartType(valeurs: ArrayLike<number>): number {
  const m = moyenne(valeurs);
  let somme = 0;
  for (let i = 0; i < valeurs.length; i += 1) somme += ((valeurs[i] ?? 0) - m) ** 2;
  return valeurs.length < 2 ? 0 : Math.sqrt(somme / (valeurs.length - 1));
}

function autocorrelation(centre: Float64Array, decalage: number): number {
  let somme = 0;
  for (let t = 0; t + decalage < centre.length; t += 1) somme += (centre[t] ?? 0) * (centre[t + decalage] ?? 0);
  return somme / Math.max(1, centre.length - decalage);
}

/** Le sommet d'une parabole passant par trois points voisins, en décalage de -0,5 à 0,5 autour du milieu. */
export function sommetParabole(avant: number, milieu: number, apres: number): number {
  const courbure = avant - 2 * milieu + apres;
  return courbure >= 0 ? 0 : Math.max(-0.5, Math.min(0.5, (avant - apres) / (2 * courbure)));
}

/** L'écart entre deux battements, en tranches (fractionnaire). `pas` : durée d'une tranche, en secondes. */
export function estimerPeriode(attaques: Float64Array, pas: number): number {
  const m = moyenne(attaques);
  const centre = attaques.map((v) => v - m);
  let meilleure = 0;
  let meilleurScore = Number.NEGATIVE_INFINITY;
  for (let decalage = Math.ceil(60 / (BPM_MAX * pas)); decalage <= Math.floor(60 / (BPM_MIN * pas)); decalage += 1) {
    const bpm = 60 / (decalage * pas);
    const score = Math.exp(-0.5 * (Math.log2(bpm / BPM_CENTRE) / ECART_OCTAVES) ** 2) * autocorrelation(centre, decalage);
    if (score > meilleurScore) {
      meilleurScore = score;
      meilleure = decalage;
    }
  }
  if (meilleure === 0) throw new Error("Le morceau est trop court pour trouver son tempo.");
  /* Huit battements plus loin, une tranche d'erreur ne pèse plus qu'un huitième. */
  const cible = meilleure * BATTEMENTS_D_AFFINAGE;
  let loin = cible;
  for (let d = cible - BATTEMENTS_D_AFFINAGE; d <= cible + BATTEMENTS_D_AFFINAGE; d += 1) {
    if (autocorrelation(centre, d) > autocorrelation(centre, loin)) loin = d;
  }
  const affinage = sommetParabole(autocorrelation(centre, loin - 1), autocorrelation(centre, loin), autocorrelation(centre, loin + 1));
  return (loin + affinage) / BATTEMENTS_D_AFFINAGE;
}

/** Les attaques adoucies sur une largeur d'un trente-deuxième de battement, divisées par leur écart type. */
function scoresLocaux(attaques: Float64Array, periode: number): Float64Array {
  const ecart = ecartType(attaques) || 1;
  const sigma = periode / 32;
  const rayon = Math.ceil(sigma * 4);
  const noyau = Float64Array.from({ length: rayon * 2 + 1 }, (_, i) => Math.exp(-0.5 * ((i - rayon) / sigma) ** 2));
  return attaques.map((_, t) => {
    let somme = 0;
    for (let d = -rayon; d <= rayon; d += 1) somme += ((attaques[t + d] ?? 0) / ecart) * (noyau[d + rayon] ?? 0);
    return somme;
  });
}

/** Le dernier battement : le dernier sommet du score cumulé qui vaut au moins la moitié des sommets ordinaires. */
function dernierBattement(cumul: Float64Array): number {
  const sommets: number[] = [];
  for (let t = 1; t < cumul.length - 1; t += 1) {
    if ((cumul[t] ?? 0) > (cumul[t - 1] ?? 0) && (cumul[t] ?? 0) >= (cumul[t + 1] ?? 0)) sommets.push(t);
  }
  const valeurs = sommets.map((t) => cumul[t] ?? 0).sort((a, b) => a - b);
  const mediane = valeurs[Math.floor(valeurs.length / 2)] ?? 0;
  return sommets.findLast((t) => (cumul[t] ?? 0) >= mediane * 0.5) ?? cumul.length - 1;
}

/** Retire les battements faibles du début et de la fin (silence, fondu) : la cadence du site les prolonge d'elle-même. */
function rogner(battements: number[], locaux: Float64Array): number[] {
  const forces = battements.map((t) => locaux[t] ?? 0);
  const seuil = 0.25 * Math.sqrt(moyenne(forces.map((f) => f * f)));
  const debut = forces.findIndex((f) => f >= seuil);
  const fin = forces.findLastIndex((f) => f >= seuil);
  return debut < 0 ? [] : battements.slice(debut, fin + 1);
}

/** Les battements du début et de la fin dont l'écart sort de 15 % de l'écart habituel : une levée, une fin libre. */
function retirerLesBordsIrreguliers(battements: number[]): number[] {
  const ecarts = battements.slice(1).map((b, rang) => b - (battements[rang] ?? 0));
  const habituel = [...ecarts].sort((a, b) => a - b)[Math.floor(ecarts.length / 2)] ?? 0;
  const regulier = (ecart: number): boolean => Math.abs(ecart - habituel) <= habituel * 0.15;
  const debut = ecarts.findIndex(regulier);
  const fin = ecarts.findLastIndex(regulier);
  return debut < 0 ? battements : battements.slice(debut, fin + 2);
}

/** Où tombe le battement `rang` sur la droite qui passe au plus près de ses voisins (quatre de chaque côté). */
function surLaDroiteLocale(battements: readonly number[], rang: number): number {
  const debut = Math.max(0, rang - VOISINS);
  const fin = Math.min(battements.length - 1, rang + VOISINS);
  const n = fin - debut + 1;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (let i = debut; i <= fin; i += 1) {
    const y = battements[i] ?? 0;
    sx += i;
    sy += y;
    sxx += i * i;
    sxy += i * y;
  }
  const pente = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  return (sy - pente * sx) / n + pente * rang;
}

/**
 * La grille des battements, lissée : chaque battement revient sur la droite
 * de ses voisins. Une syncope tire parfois un battement de 30 ms hors de la
 * grille, et le suivant compense ; un batteur qui accélère, lui, déplace
 * toute la droite et reste suivi. Les irrégularités du début et de la fin
 * (une levée, une fin libre) sont retirées.
 */
export function regulariser(battements: readonly number[]): number[] {
  const bords = retirerLesBordsIrreguliers([...battements]);
  return bords.map((_, rang) => surLaDroiteLocale(bords, rang));
}

/** Les battements, en tranches (fractionnaires, affinées entre deux tranches). */
export function suivreBattements(attaques: Float64Array, periode: number): number[] {
  const locaux = scoresLocaux(attaques, periode);
  const cumul = new Float64Array(locaux.length);
  const lien = new Int32Array(locaux.length).fill(-1);
  const pres = Math.round(periode / 2);
  const loin = Math.round(periode * 2);
  const seuilDepart = 0.01 * locaux.reduce((plusGrand, v) => Math.max(plusGrand, v), 0);
  let premierTrouve = false;
  for (let t = 0; t < locaux.length; t += 1) {
    let meilleur = Number.NEGATIVE_INFINITY;
    let precedent = -1;
    for (let d = pres; d <= loin && t - d >= 0; d += 1) {
      const score = (cumul[t - d] ?? 0) - RIGUEUR * Math.log(d / periode) ** 2;
      if (score > meilleur) {
        meilleur = score;
        precedent = t - d;
      }
    }
    cumul[t] = (locaux[t] ?? 0) + (precedent >= 0 ? meilleur : 0);
    if (!premierTrouve && (locaux[t] ?? 0) < seuilDepart) continue;
    lien[t] = precedent;
    premierTrouve = true;
  }
  const battements: number[] = [];
  for (let t = dernierBattement(cumul); t >= 0; t = lien[t] ?? -1) battements.push(t);
  battements.reverse();
  return regulariser(rogner(battements, locaux).map((t) => t + sommetParabole(locaux[t - 1] ?? 0, locaux[t] ?? 0, locaux[t + 1] ?? 0)));
}
