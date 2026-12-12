/* Le contenu d'essai des tests de construction (tests/construction*.test.ts) :
   un club, deux soirées à venir dont une piégée, une passée, un rendez-vous. */

/** Un dimanche à midi. */
export const MAINTENANT = new Date("2026-11-29T12:00:00Z");

export const CONTENU: Readonly<Record<string, unknown>> = {
  "reglages.json": {
    adresse: { rue: "Chauderon 18", npa: "1003", ville: "Lausanne" },
    telephones: [{ numero: "077 410 19 91", libelle: "réservations" }],
    telephoneReservation: "077 410 19 91",
    email: "contact@chauderon18.ch",
    instagram: "chauderon18",
    horaires: [{ jour: 5, ouverture: "22:00", fermeture: "05:00" }],
  },
  "soirees.json": [
    { id: "passee", nom: "Soirée passée", date: "2026-11-20", ouverture: "22:00" },
    { id: "piege", nom: "<script>alert(1)</script>", date: "2026-12-05", ouverture: "23:00", fermeture: "05:00", entree: { libre: false, prix: 15 } },
    { id: "proche", nom: "Disco d'hiver", date: "2026-12-03", ouverture: "22:00", fermeture: "04:00", entree: { libre: true } },
  ],
  "rendez-vous.json": [
    { id: "salsa", nom: "Salsa Night", frequence: { type: "mensuelle", rang: 2, jour: 4 }, ouverture: "20:30", fermeture: "00:00" },
  ],
  "archives.json": [],
};
