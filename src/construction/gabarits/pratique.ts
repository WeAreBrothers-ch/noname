/* Les infos pratiques (demande d'Eliott du 16.12.2026 : « cette partie aussi
   doit être plus travaillée »), dans la même matière que les cartes des
   rendez-vous (cartes.css). D'abord ce qui décide de l'entrée : l'âge, en
   boules allumées, et la pièce d'identité, sur toute la largeur. Dessous,
   les deux raisons d'appeler, côte à côte, chacune avec son numéro en grand.
   Les règles sont celles du site du club, chauderon18.ch. */

import type { Reglages } from "../../commun/types.ts";
import { gabaritEnseigne } from "./enseigne.ts";
import { echapper, lienTelephone, texteClub } from "./outils.ts";

/** Le numéro du soir (objets trouvés), sinon celui des réservations. */
function numeroDuSoir(reglages: Reglages): string {
  return reglages.telephones.find((t) => t.libelle === "le soir")?.numero ?? reglages.telephoneReservation;
}

function carteAge(): string {
  return `<section class="carte">
  <div class="carte__visuel carte__visuel--enseigne">${gabaritEnseigne("+21")}</div>
  <div class="carte__tete">
    <h3 class="carte__titre">${texteClub("Âge et accès")}</h3>
    <p class="carte__texte">${texteClub("Tous les événements du No Name sont accessibles uniquement aux personnes de + 21 ans. Des contrôles d’âge sont opérés à l’entrée.")}</p>
  </div>
  <div class="carte__bas">
    <div>
      <p class="carte__fort">${texteClub("Carte d’identité ou passeport")}</p>
      <p class="carte__texte">${texteClub("Merci de vous munir d’un document officiel. Les documents imprimés ne sont pas acceptés.")}</p>
    </div>
  </div>
</section>`;
}

interface Contact {
  readonly titre: string;
  readonly texte: string;
  readonly numero: string;
}

function carteContact({ titre, texte, numero }: Contact): string {
  return `<section class="carte carte--demi">
  <div class="carte__tete">
    <h3 class="carte__titre">${texteClub(titre)}</h3>
    <p class="carte__texte">${texteClub(texte)}</p>
  </div>
  <div class="carte__bas">
    <a class="carte__lien carte__lien--numero" href="${lienTelephone(numero)}">${echapper(numero)}</a>
  </div>
</section>`;
}

export function gabaritPratique(reglages: Reglages): string {
  const contacts: readonly Contact[] = [
    {
      titre: "Réservation de table",
      texte: "Pour une réservation de table ou une privatisation, contactez-nous pour obtenir une confirmation. Vous êtes seul(e) responsable de votre réservation.",
      numero: reglages.telephoneReservation,
    },
    {
      titre: "Objets trouvés",
      texte: "Contactez-nous en précisant au maximum la perte (type d’objets, date, description) afin de traiter au plus vite votre demande.",
      numero: numeroDuSoir(reglages),
    },
  ];
  return `<div class="cartes cartes--pratique">
${[carteAge(), ...contacts.map(carteContact)].join("\n")}
</div>`;
}
