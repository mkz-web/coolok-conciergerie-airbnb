'use strict';
/*
 * Données des outils pour agents IA (/agents/donnees.json) et jetons d'essai WebMCP, préparés par build.js.
 * Runtime : Node >= 14 natif. Dépendances : aucune.
 * Tout vient des fichiers de contenu des pages : une règle, un prix ou un guide corrigé sur le site l'est aussi ici au
 * build suivant. Fourchettes de prix, de revenu et d'occupation : celles de la carte de chiffres de la page commune,
 * avec sa source, ou rien.
 */
const ENCADRE_LOI = /^Ce que dit la loi/;

// Markdown du contenu -> texte simple. Un lien externe garde son adresse (c'est la source d'une règle), un lien interne non.
function texte(md) {
  return String(md == null ? '' : md)
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '$1, $2')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*|__/g, '')
    .split(String.fromCharCode(160)).join(' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function estimation(p) {
  const d = p.data || {};
  if (!d.revenu_mensuel || p.showData === false) return {};
  if (!d.prix_nuitee || !d.taux_occupation || !d.source) throw new Error(`${p.url} : fourchette de revenu sans prix par nuit, occupation ou source`);
  return { estimation: { nuit: texte(d.prix_nuitee), revenu: texte(d.revenu_mensuel), occupation: texte(d.taux_occupation) + (d.occupation_estimee ? ' de nuits louées, hypothèse de calcul' : ''), source: texte(d.source) } };
}

function fiche(p, type, deptName) {
  const s = (p.sections || []).find((x) => x.type === 'callout' && ENCADRE_LOI.test(x.title || ''));
  if (!s) throw new Error(`${p.url} : aucun encadré « Ce que dit la loi », l'outil regles_location_commune n'aurait rien à rendre`);
  const lignes = texte(s.md).split('\n').map((l) => l.trim()).filter(Boolean);
  return Object.assign(
    { type, nom: p.name, dept: String(type === 'departement' ? p.code : p.dept), url: p.url },
    type === 'commune' ? Object.assign({ departement: deptName, insee: String(p.insee || '') }, estimation(p)) : {},
    { points: lignes.filter((l) => l.startsWith('- ')), releve: lignes.filter((l) => !l.startsWith('- ')) }
  );
}

// Tarif : la page /tarifs elle-même (tableau « Ce qui est inclus », base de calcul, question HT ou TTC).
function tarif(site, page) {
  const grille = page.sections.find((s) => s.type === 'pricing');
  const tableau = page.sections.find((s) => s.type === 'table' && /inclus/i.test(s.h2 || ''));
  const taux = (page.faq || []).find((f) => /HT ou TTC/i.test(f.q));
  if (!grille || !tableau || !taux) throw new Error('/tarifs : grille, tableau des inclusions ou question « HT ou TTC » introuvable');
  const postes = (re) => tableau.rows.filter((r) => re.test(r[2])).map((r) => texte(r[0]));
  const inclus = postes(/^Coolok$/);
  const voyageur = postes(/^Le voyageur$/);
  if (!inclus.length || !voyageur.length) throw new Error('/tarifs : colonne « Qui paie » illisible');
  return {
    url: page.url,
    lignes: [
      site.org.commissionText,
      texte(grille.note),
      'Taux HT ou TTC ? ' + texte(taux.a).split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.'),
      'Compris dans la commission : ' + inclus.join(' ; ') + '.',
      'Payé par le voyageur dans le prix du séjour : ' + voyageur.join(' ; ') + '.',
      ...tableau.rows.filter((r) => !/^(Coolok|Le voyageur)$/.test(r[2])).map((r) => `${texte(r[0])} : ${texte(r[1])}${/^Personne$/.test(r[2]) ? '' : ' ; qui paie : ' + texte(r[2])}.`),
      texte(tableau.after).split('. ')[0] + '.',
    ],
  };
}

// listeCommunes : lignes de content/communes-idf.json (nom, code INSEE, ...). Les communes sans fiche servent à dire
// « pas de relevé propre à cette commune » au lieu de lui prêter la règle d'une voisine au nom proche.
function construireDonnees({ site, communes, departements, zones, articles, tarifs, listeCommunes }) {
  const avecFiche = new Set(communes.map((c) => c.insee));
  const autres = {};
  for (const [nom, insee] of listeCommunes) {
    if (avecFiche.has(insee) || insee === '75056') continue;
    (autres[insee.slice(0, 2)] = autres[insee.slice(0, 2)] || []).push(nom);
  }
  const publie = (p) => !p.noindex && !p.draft;
  return {
    genere: site.buildDate,
    source: site.baseUrl,
    licence: site.llms.licence,
    fiches: [...departements.filter(publie).map((d) => fiche(d, 'departement')), ...communes.filter(publie).map((c) => fiche(c, 'commune', c.deptName))],
    autres,
    rendezVous: site.calendly || (site.org && site.org.calendly),
    // Secteur nommé par les visiteurs (« Marne-la-Vallée ») : la page de zone donne ses noms, les communes s'y rattachent.
    secteurs: zones.filter(publie).map((z) => {
      const noms = communes.filter((c) => publie(c) && c.zone === z.slug).map((c) => `${c.name} (${c.dept})`);
      if (!noms.length) throw new Error(`${z.url} : aucune commune rattachée à ce secteur`);
      return { noms: z.name.split(' et '), url: z.url, communes: noms };
    }),
    tarif: tarif(site, tarifs),
    guides: articles.filter(publie).map((a) => ({ titre: a.h1, url: a.url, resume: texte(a.llmsLine || a.description), mots: (a.keywords || []).join(' ') })),
  };
}

// Jeton d'essai (« origin trial ») : 1 octet de version, 64 de signature, 4 de longueur, puis la charge en JSON.
// Illisible ou d'un autre domaine : erreur. Périmé ou à moins de trois semaines : avertissement, le site marche sans lui.
function controlerJetons(site, err, warn) {
  for (const { navigateur, jeton } of (site.agents && site.agents.jetons) || []) {
    const ou = `site.json agents.jetons (${navigateur})`;
    let d;
    try { d = JSON.parse(Buffer.from(jeton, 'base64').slice(69).toString('utf8')); } catch (e) { err(ou, 'jeton illisible'); continue; }
    if (d.origin !== new URL(site.baseUrl).origin + ':443') err(ou, `jeton délivré pour ${d.origin}`);
    if (d.feature !== 'WebMCP') err(ou, `jeton de la fonction ${d.feature}, pas WebMCP`);
    const jours = Math.floor((d.expiry * 1000 - Date.now()) / 86400000);
    const fin = new Date(d.expiry * 1000).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
    if (jours < 21) warn(ou, jours < 0 ? `jeton PÉRIMÉ depuis le ${fin}` : `jeton valable jusqu'au ${fin}, encore ${jours} jour(s)`);
  }
}

module.exports = { construireDonnees, controlerJetons };
