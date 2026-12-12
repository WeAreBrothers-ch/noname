/* Le spectre du morceau, tranche par tranche : ce que l'oreille entend
   changer d'un instant au suivant. Chaque tranche couvre TAILLE échantillons
   et avance de PAS (11,6 ms à 22 050 Hz). Le spectre est rangé en bandes
   égales à l'oreille (chaque octave pèse autant, comme sur une échelle mel) :
   sans cela, le bruit d'un charleston, étalé sur des centaines de cases
   aiguës, pèserait plus qu'une grosse caisse. On en tire les attaques (tout
   ce qui frappe), les attaques dans les graves (la grosse caisse) et dans
   les médiums aigus (claps et caisse claire), le volume, et le niveau de
   chaque bande, qui sert à reconnaître les parties du morceau. */

export const TAILLE = 2048;
export const PAS = 256;
export const NOMBRE_DE_BANDES = 40;

const ETENDUE: readonly [number, number] = [30, 10_000];
const GRAVES: readonly [number, number] = [30, 150];
const CLAQUES: readonly [number, number] = [1500, 5000];
/** Le plancher des niveaux : 80 dB sous la pleine échelle. */
const PLANCHER = 1e-8;

export interface Spectre {
  readonly frequence: number;
  readonly tranches: number;
  readonly attaques: Float64Array;
  readonly attaquesGraves: Float64Array;
  readonly attaquesClaques: Float64Array;
  /** Le volume efficace de chaque tranche. */
  readonly volume: Float64Array;
  /** Le niveau (logarithme de la puissance) de chaque bande, tranche après tranche (tranches × NOMBRE_DE_BANDES). */
  readonly bandes: Float64Array;
}

/** L'instant du milieu de la tranche t (t peut être fractionnaire), en secondes. */
export function instantDeTranche(frequence: number, t: number): number {
  return (t * PAS + TAILLE / 2) / frequence;
}

/** Les cosinus et sinus de la transformée, calculés une fois par taille. */
const rotations = new Map<number, { readonly cos: Float64Array; readonly sin: Float64Array }>();

function rotationsDe(n: number): { readonly cos: Float64Array; readonly sin: Float64Array } {
  const connues = rotations.get(n);
  if (connues !== undefined) return connues;
  const nouvelles = {
    cos: Float64Array.from({ length: n / 2 }, (_, k) => Math.cos((-2 * Math.PI * k) / n)),
    sin: Float64Array.from({ length: n / 2 }, (_, k) => Math.sin((-2 * Math.PI * k) / n)),
  };
  rotations.set(n, nouvelles);
  return nouvelles;
}

function permuter(re: Float64Array, im: Float64Array): void {
  for (let i = 1, j = 0; i < re.length; i += 1) {
    let bit = re.length >> 1;
    for (; (j & bit) !== 0; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j] ?? 0, re[i] ?? 0];
      [im[i], im[j]] = [im[j] ?? 0, im[i] ?? 0];
    }
  }
}

/** Transformée de Fourier rapide, sur place (longueur puissance de deux). */
export function transformer(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  if (n < 2 || (n & (n - 1)) !== 0 || im.length !== n) throw new Error("La transformée demande deux tableaux de même longueur, puissance de deux.");
  const { cos, sin } = rotationsDe(n);
  permuter(re, im);
  for (let longueur = 2; longueur <= n; longueur <<= 1) {
    const moitie = longueur >> 1;
    const saut = n / longueur;
    for (let debut = 0; debut < n; debut += longueur) {
      for (let k = 0; k < moitie; k += 1) {
        const cr = cos[k * saut] ?? 1;
        const ci = sin[k * saut] ?? 0;
        const a = debut + k;
        const b = a + moitie;
        const tr = (re[b] ?? 0) * cr - (im[b] ?? 0) * ci;
        const ti = (re[b] ?? 0) * ci + (im[b] ?? 0) * cr;
        re[b] = (re[a] ?? 0) - tr;
        im[b] = (im[a] ?? 0) - ti;
        re[a] = (re[a] ?? 0) + tr;
        im[a] = (im[a] ?? 0) + ti;
      }
    }
  }
}

/** La fréquence du milieu de la bande b, en hertz. */
function centreDeBande(b: number): number {
  const [bas, haut] = ETENDUE;
  return bas * (haut / bas) ** ((b + 0.5) / NOMBRE_DE_BANDES);
}

/** La bande (0 à NOMBRE_DE_BANDES - 1) de chaque case du spectre, ou -1 hors de l'étendue. */
function bandeDeChaqueCase(frequence: number): Int8Array {
  const [bas, haut] = ETENDUE;
  return Int8Array.from({ length: TAILLE / 2 + 1 }, (_, k) => {
    const f = (k * frequence) / TAILLE;
    return f < bas || f >= haut ? -1 : Math.floor((Math.log(f / bas) / Math.log(haut / bas)) * NOMBRE_DE_BANDES);
  });
}

/** Les bandes qui ont au moins une case et dont le milieu tombe entre deux fréquences. */
function bandesEntre([bas, haut]: readonly [number, number], bandeDe: Int8Array): Set<number> {
  const presentes = new Set(bandeDe);
  return new Set(Array.from({ length: NOMBRE_DE_BANDES }, (_, b) => b).filter((b) => presentes.has(b) && centreDeBande(b) >= bas && centreDeBande(b) <= haut));
}

/** La puissance moyenne de chaque bande dans la tranche, d'après le spectre calculé dans re et im. */
function puissancesDesBandes(re: Float64Array, im: Float64Array, bandeDe: Int8Array, puissances: Float64Array, cases: Float64Array): void {
  puissances.fill(0);
  cases.fill(0);
  for (let k = 1; k <= TAILLE / 2; k += 1) {
    const b = bandeDe[k] ?? -1;
    if (b < 0) continue;
    const amplitude = Math.hypot(re[k] ?? 0, im[k] ?? 0) / (TAILLE / 4);
    puissances[b] = (puissances[b] ?? 0) + amplitude * amplitude;
    cases[b] = (cases[b] ?? 0) + 1;
  }
}

export function calculerSpectre(signal: Float32Array, frequence: number): Spectre {
  const tranches = Math.max(0, Math.floor((signal.length - TAILLE) / PAS) + 1);
  const fenetre = Float64Array.from({ length: TAILLE }, (_, n) => 0.5 - 0.5 * Math.cos((2 * Math.PI * n) / TAILLE));
  const bandeDe = bandeDeChaqueCase(frequence);
  const graves = bandesEntre(GRAVES, bandeDe);
  const claques = bandesEntre(CLAQUES, bandeDe);
  const spectre: Spectre = {
    frequence,
    tranches,
    attaques: new Float64Array(tranches),
    attaquesGraves: new Float64Array(tranches),
    attaquesClaques: new Float64Array(tranches),
    volume: new Float64Array(tranches),
    bandes: new Float64Array(tranches * NOMBRE_DE_BANDES),
  };
  const re = new Float64Array(TAILLE);
  const im = new Float64Array(TAILLE);
  const puissances = new Float64Array(NOMBRE_DE_BANDES);
  const cases = new Float64Array(NOMBRE_DE_BANDES);
  for (let t = 0; t < tranches; t += 1) {
    let carres = 0;
    for (let n = 0; n < TAILLE; n += 1) {
      const x = signal[t * PAS + n] ?? 0;
      carres += x * x;
      re[n] = x * (fenetre[n] ?? 0);
      im[n] = 0;
    }
    spectre.volume[t] = Math.sqrt(carres / TAILLE);
    transformer(re, im);
    puissancesDesBandes(re, im, bandeDe, puissances, cases);
    for (let b = 0; b < NOMBRE_DE_BANDES; b += 1) {
      if ((cases[b] ?? 0) === 0) continue;
      const rang = t * NOMBRE_DE_BANDES + b;
      spectre.bandes[rang] = Math.log(Math.max(PLANCHER, (puissances[b] ?? 0) / (cases[b] ?? 1)));
      const montee = t === 0 ? 0 : Math.max(0, (spectre.bandes[rang] ?? 0) - (spectre.bandes[rang - NOMBRE_DE_BANDES] ?? 0));
      spectre.attaques[t] = (spectre.attaques[t] ?? 0) + montee;
      if (graves.has(b)) spectre.attaquesGraves[t] = (spectre.attaquesGraves[t] ?? 0) + montee;
      if (claques.has(b)) spectre.attaquesClaques[t] = (spectre.attaquesClaques[t] ?? 0) + montee;
    }
  }
  return spectre;
}
