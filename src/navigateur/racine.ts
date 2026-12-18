/* Le chemin du site dans l'adresse, avec ses deux barres : « / » sur le
   domaine du club, « /noname/ » pour l'exemple publié sur GitHub Pages.
   Les scripts sont publiés dans js/navigateur/ : la racine est deux
   dossiers plus haut que ce fichier. Le passage d'une vue à l'autre et la
   relecture du programme partent d'ici. */

export const RACINE_DU_SITE = new URL("../../", import.meta.url).pathname;
