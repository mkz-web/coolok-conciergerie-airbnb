// Ce que font les outils pour agents IA, sans rien de propre au lieu où ils tournent.
// Runtime minimal : navigateur, Node 18 ou Cloudflare Workers. Dépendances : aucune.
//
// Deux portes les appellent, avec les mêmes réponses : le navigateur du visiteur (webmcp.mjs) et le serveur MCP
// (worker/index.js). Chacune fournit `acces.lire(chemin)`, qui rend le texte d'un fichier du site ou rejette, et
// `acces.max`, la longueur de sortie qu'elle accepte. Les données viennent de /agents/donnees.json, écrit par le
// build depuis les fichiers de contenu des pages : rien à mettre à jour ici quand une règle ou un prix change.
// Aucun client n'est tenu d'appliquer le schéma des paramètres : chaque entrée est vérifiée ici.

import { AUTRES_NOMS_SECTEUR, DONNEES, RECHERCHE, SITE } from "./catalogue.mjs";

/** Budget conseillé par Chrome pour un outil de page. Le serveur MCP en accepte davantage. */
export const SORTIE_NAVIGATEUR = 1500;

const HUB = `${SITE}/conciergerie-airbnb-ile-de-france`;
const PRUDENCE = "À faire confirmer par la mairie avant d'acheter ou de louer : ces règles changent.";

/** Coupe à la dernière phrase ou ligne entière sous le budget, jamais en plein mot. */
export function borner(texte, max = SORTIE_NAVIGATEUR) {
  if (texte.length <= max) return texte;
  const tete = texte.slice(0, max - 1);
  const fin = Math.max(tete.lastIndexOf("\n"), tete.lastIndexOf(". ") + 1);
  return (fin > max / 2 ? tete.slice(0, fin) : tete.slice(0, tete.lastIndexOf(" "))).trimEnd() + "…";
}

const lireTexte = (valeur, max) => (typeof valeur === "string" ? valeur.replace(/\s+/g, " ").trim().slice(0, max) : "");
const simplifier = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const cle = (t) => simplifier(t).replace(/[^a-z0-9]+/g, " ").trim().replace(/(^| )st(?= )/g, "$1saint").replace(/(^| )ste(?= )/g, "$1sainte");
const lireDonnees = async (acces) => JSON.parse(await acces.lire(DONNEES));

// ── Règles par commune ──────────────────────────────────────────────────────

/**
 * Trouve le lieu demandé. Une règle attribuée à la mauvaise commune est la pire erreur possible : le nom doit être
 * exact, ou commencer celui d'UNE seule commune d'Île-de-France. Sinon la réponse liste les communes possibles.
 * Un secteur (Marne-la-Vallée) n'a pas de règle à lui : ses communes suivies sont proposées.
 * Rend { fiche } | { sansFiche: { nom, dept } } | { secteur } | { choix: [...] } | {}.
 */
export function trouverLieu(donnees, demande) {
  const postal = demande.match(/(?<!\d)(\d{2})\d{3}(?!\d)/)?.[1];
  const nom = cle(demande.split(/[,(;]/)[0].replace(/\d{5}/g, " "));
  if (!nom) return {};
  const communes = donnees.fiches.filter((f) => f.type === "commune");
  const departements = donnees.fiches.filter((f) => f.type === "departement");
  const autres = Object.entries(donnees.autres).flatMap(([dept, noms]) => noms.map((n) => ({ nom: n, dept })));
  const duBonDepartement = (x) => !postal || x.dept === postal;

  if (/^paris( \d{1,2}( ?(er|e|eme|arrondissement))*)?$/.test(nom) && duBonDepartement({ dept: "75" })) return { fiche: departements.find((d) => d.dept === "75") };
  const exact = communes.find((c) => cle(c.nom) === nom && duBonDepartement(c));
  if (exact) return { fiche: exact };
  const exacts = autres.filter((a) => cle(a.nom) === nom && duBonDepartement(a));
  if (exacts.length === 1) return { sansFiche: exacts[0] };
  if (exacts.length > 1) return { choix: exacts };
  const departement = departements.find((d) => cle(d.nom) === nom || d.dept === nom);
  if (departement) return { fiche: departement };

  const secteur = (donnees.secteurs || []).find((s) => [...s.noms, ...(AUTRES_NOMS_SECTEUR[s.url] || [])].some((n) => cle(n) === nom));
  if (secteur) return { secteur };

  const debuts = [...communes, ...autres].filter((x) => cle(x.nom).startsWith(nom + " ") && duBonDepartement(x));
  if (debuts.length === 1) return debuts[0].type ? { fiche: debuts[0] } : { sansFiche: debuts[0] };
  return debuts.length ? { choix: debuts } : {};
}

/** Fiche entière si elle tient ; sinon les points entiers qui tiennent, et le nom de ceux qui manquent. */
export function ecrireFiche(fiche, max) {
  const lieu = fiche.type === "departement" ? `${fiche.nom} (${fiche.dept})` : `${fiche.nom} (${fiche.dept}, ${fiche.departement})`;
  const tete = `${lieu}, location courte durée, règles relevées par Coolok :`;
  const pied = [`Page et sources : ${SITE}${fiche.url}`, PRUDENCE].join("\n");
  const complet = [tete, ...fiche.points, ...fiche.releve, pied].join("\n");
  if (complet.length <= max) return complet;

  const titre = (p) => p.match(/^- ([^:]{3,70}?) ?:/)?.[1] ?? borner(p.replace(/^- /, ""), 50);
  const suite = (reste) => `Non repris ici, à lire sur la page : ${reste.map(titre).join(" ; ")}.`;
  const date = fiche.releve.length ? [borner(fiche.releve[0].replace(/ \((?:https?:|source|document)[\s\S]*$/, "."), 160)] : [];
  for (let n = fiche.points.length - 1; n >= 0; n--) {
    const texte = [tete, ...fiche.points.slice(0, n), suite(fiche.points.slice(n)), ...date, pied].join("\n");
    if (texte.length <= max) return texte;
  }
  return [tete.replace(/ :$/, "."), pied].join("\n");
}

async function reglesCommune(acces, entree) {
  const demande = lireTexte(entree.commune, 120);
  if (!demande) return { texte: "Commune manquante : donnez un nom, par exemple « Vincennes » ou « Val-de-Marne ».", erreur: true };
  const donnees = await lireDonnees(acces);
  const r = trouverLieu(donnees, demande);
  if (r.fiche) return { texte: ecrireFiche(r.fiche, acces.max) };
  if (r.choix) {
    const noms = r.choix.slice(0, 12).map((c) => `${c.nom} (${c.dept})`);
    return { texte: `Plusieurs communes correspondent à « ${demande} » : ${noms.join(", ")}${r.choix.length > 12 ? "…" : ""}. Redemandez avec le nom complet.` };
  }
  if (r.secteur) {
    return { texte: `« ${demande} » est un secteur, pas une commune : la règle change d'une commune à l'autre. Communes du secteur suivies par Coolok : ${r.secteur.communes.join(", ")}. Redemandez avec le nom de la commune.\nPage du secteur : ${SITE}${r.secteur.url}` };
  }
  if (r.sansFiche) {
    const departement = donnees.fiches.find((f) => f.type === "departement" && f.dept === r.sansFiche.dept);
    const annonce = `Coolok n'a pas relevé les règles propres à ${r.sansFiche.nom} (${r.sansFiche.dept}) : la mairie ou son intercommunalité les donne.`;
    if (!departement) return { texte: `${annonce}\n${HUB}` };
    const entete = `${annonce}\nCe qui suit vaut pour le département, pas pour la commune.`;
    return { texte: `${entete}\n${ecrireFiche(departement, acces.max - entete.length - 1)}` };
  }
  return { texte: `Aucune commune d'Île-de-France ni Reims ne correspond à « ${demande} ». Coolok n'a relevé les règles que de ses zones d'intervention : ${HUB}` };
}

// ── Tarif ───────────────────────────────────────────────────────────────────

async function voirTarif(acces) {
  const { tarif } = await lireDonnees(acces);
  const lignes = tarif.lignes.slice();
  const pied = `Détail et exemples chiffrés : ${SITE}${tarif.url}`;
  while (lignes.length > 2 && [...lignes, pied].join("\n").length > acces.max) lignes.pop();
  return { texte: [...lignes, pied].join("\n") };
}

// ── Guides ──────────────────────────────────────────────────────────────────

const MOTS_VIDES = new Set(
  (
    "les des une pour par sur dans avec sans que qui est sont son ses mon mes ton tes nos vos notre votre leur leurs nous vous ils elle elles " +
    "cette ces aux plus moins tout tous toute quand quoi comment pourquoi combien quel quelle quels quelles etre avoir fait faire faut doit dois " +
    "peut peux puis entre comme meme soi trouver trouve the and for how what why when with your you our from that this are does not can get into its who find"
  ).split(" ")
);
const racine = (m) => (m.length > 4 ? m.replace(/[sx]$/, "") : m);
const COURTS = new Set(RECHERCHE.motsCourts.map(simplifier));
const COMMUNS = new Set(RECHERCHE.motsCommuns.map((m) => racine(simplifier(m))));
const PROCHES = RECHERCHE.proches.map((l) => simplifier(l).split(" ").map(racine));
const mots = (texte) =>
  simplifier(texte).split(/[^a-z0-9]+/).filter((m) => COURTS.has(m) || (m.length > 2 && !MOTS_VIDES.has(m))).map(racine);

/** « déclarer » et « déclaration ». Six lettres communes au moins, sinon « compte » vaudrait « comptabilité ». */
function memeFamille(a, b) {
  if (a === b) return true;
  const court = Math.min(a.length, b.length);
  let n = 0;
  while (n < court && a[n] === b[n]) n++;
  return n >= Math.max(6, court - 2);
}

/**
 * Un mot du titre ou des mots-clés vaut trois fois un mot du résumé, un mot rare pèse plus qu'un mot répandu, et un
 * guide loin derrière le premier est écarté : un bon lien vaut mieux que trois dont deux hors sujet.
 */
export function classerGuides(guides, sujet) {
  const champs = guides.map((g) => ({ g, champs: [[3, mots(g.titre + " " + (g.mots || ""))], [1, mots(g.resume)]] }));
  const noter = (c, mot, proches) =>
    c.champs.reduce((n, [poids, liste]) => {
      if (liste.some((m) => memeFamille(m, mot))) return n + poids;
      return liste.some((m) => proches.includes(m)) ? n + poids / 2 : n;
    }, 0);
  const notes = champs.map(() => 0);
  const demandes = [...new Set(mots(sujet))].sort((a, b) => Number(COMMUNS.has(a)) - Number(COMMUNS.has(b)));
  const precise = demandes.some((m) => !COMMUNS.has(m));
  for (const mot of demandes) {
    const proches = PROCHES.filter((l) => l.includes(mot)).flat().filter((p) => p !== mot);
    const points = champs.map((c) => noter(c, mot, proches));
    const vus = points.filter((p) => p > 0).length;
    const commun = COMMUNS.has(mot);
    const rarete = Math.log(1 + guides.length / (vus || 1)) / (commun ? 2 : 1);
    points.forEach((p, i) => { if (!commun || !precise || notes[i] > 0) notes[i] += p * rarete; });
  }
  const seuil = Math.max(...notes, 0) * 0.4;
  return champs.map((c, i) => ({ g: c.g, note: notes[i] })).filter((x) => x.note > 0 && x.note >= seuil).sort((a, b) => b.note - a.note).map((x) => x.g);
}

async function chercherGuide(acces, entree) {
  const sujet = lireTexte(entree.sujet, 200);
  if (!sujet) return { texte: "Sujet manquant : donnez un ou plusieurs mots, par exemple « loi Le Meur ».", erreur: true };
  const trouves = classerGuides((await lireDonnees(acces)).guides, sujet).slice(0, 3);
  if (!trouves.length) return { texte: `Aucun guide ne correspond. Tous les guides : ${SITE}/blog` };
  return { texte: trouves.map((g) => `- ${g.titre}\n  ${SITE}${g.url}\n  ${borner(g.resume, 220)}`).join("\n") };
}

// ── Appel ───────────────────────────────────────────────────────────────────

const ACTIONS = {
  regles_location_commune: { agir: reglesCommune, panne: `Règles illisibles pour le moment : elles sont publiées commune par commune, depuis ${HUB}` },
  voir_tarif: { agir: voirTarif, panne: `Tarif illisible pour le moment : il est publié sur ${SITE}/tarifs` },
  chercher_guide: { agir: chercherGuide, panne: `Guides illisibles pour le moment : ils sont publiés sur ${SITE}/blog` },
};

/** Rend toujours { texte, erreur } : une panne dit où aller, elle ne remonte jamais telle quelle à l'agent. */
export async function appelerOutil(nom, entree, acces) {
  if (!Object.prototype.hasOwnProperty.call(ACTIONS, nom)) return { erreur: true, texte: "Outil inconnu." };
  const { agir, panne } = ACTIONS[nom];
  const porte = { max: SORTIE_NAVIGATEUR, ...acces };
  try {
    const r = await agir(porte, entree ?? {});
    return { texte: borner(r.texte, porte.max), erreur: Boolean(r.erreur) };
  } catch (e) {
    if (acces.annule?.()) throw e;
    return { erreur: true, texte: panne };
  }
}
