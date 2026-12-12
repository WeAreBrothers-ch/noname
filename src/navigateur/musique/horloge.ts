/* L'instant de lecture, lissé. Le navigateur ne fait avancer l'instant de
   lecture d'un élément audio que par à-coups (toutes les 15 à 250 ms selon
   les navigateurs) : le mur, qui se redessine soixante fois par seconde,
   saccaderait. L'horloge avance donc au pas de l'écran et se recale
   doucement sur la lecture. Un saut franc (le morceau qui reprend au début,
   une coupure du réseau) la recale d'un coup. */

/** Au-delà de cet écart, en secondes, l'horloge saute à l'instant de lecture. */
const SAUT = 0.25;
/** La part de l'écart rattrapée à chaque lecture. */
const RAPPEL = 0.1;

export interface Horloge {
  /**
   * L'instant de lecture lissé, en secondes. `lecture` : l'instant donné par
   * l'élément audio ; `maintenant` : l'horloge de performance.now ;
   * `enCours` : faux si la musique est arrêtée ou attend le réseau.
   */
  lire(lecture: number, maintenant: number, enCours: boolean): number;
}

export function creerHorloge(): Horloge {
  let estimation = Number.NaN;
  let precedent = Number.NaN;
  return {
    lire(lecture, maintenant, enCours) {
      const attendue = estimation + (maintenant - precedent) / 1000;
      precedent = maintenant;
      if (!enCours || !Number.isFinite(attendue) || Math.abs(lecture - attendue) > SAUT) estimation = lecture;
      else estimation = attendue + (lecture - attendue) * RAPPEL;
      return estimation;
    },
  };
}
