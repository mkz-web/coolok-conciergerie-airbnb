'use strict';
/**
 * Test de libellés des boutons d'audit (31/12/2026, demande de Thierry : essayer plusieurs formulations et garder
 * celles qui déclenchent le plus de demandes).
 *
 * Sur la page du test (site.testLibelles.page), chaque bouton qui porte le libellé témoin garde ce libellé comme seul
 * texte ; les autres variantes sont rangées dans des attributs data-lv-<clé> du bouton. Un script en ligne posé dans
 * l'en-tête tire une variante au hasard à chaque ouverture de la page, avant le premier affichage (aucun clignotement,
 * aucun décalage), et la feuille de style affiche alors le libellé tiré à la place du témoin. Sans script, le témoin
 * s'affiche. Un robot qui lit le HTML sans le rendre, ou le texte de la page, ne voit donc que le témoin : le texte
 * des liens ne change ni pour les moteurs ni pour llms-full.txt.
 * Rien n'est lu ni écrit sur l'appareil du visiteur : la variante vit dans la page, le temps de la visite.
 * Le compteur d'étapes du site (assets/js/site.js, worker/index.js) compte par variante la page vue, le clic sur un
 * de ces boutons et l'arrivée sur le formulaire ; la demande envoyée se lit dans la même visite du formulaire.
 * Forcer une variante pour une recette : « ?lv=<clé> » ou « #lv=<clé> » dans l'adresse, la visite part alors en essai.
 */
const { esc } = require('./html');

const RE_CLE = /^[a-z]{3,12}$/;

function actif(site, page) {
  const t = site.testLibelles;
  return !!(t && t.actif && Array.isArray(t.variantes) && t.variantes.length > 1 && page && page.url === t.page && !page.host);
}

const echapperRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Remplace, dans un morceau de page, le libellé témoin des boutons par un bouton à variantes : le témoin reste le
// texte, chaque autre variante va dans un attribut. « court » : forme courte, pour l'en-tête et la barre du
// téléphone, où la place manque.
function varier(html, site, court) {
  const t = site.testLibelles;
  const re = new RegExp('<span>' + echapperRe(esc(t.temoin)) + '((?: [^<]{1,24})?)</span>', 'g');
  const forme = (v) => (court ? v.court || v.label : v.label);
  return html.replace(re, (m, suite) => '<span class="lv"' + t.variantes.slice(1).map((v) => ` data-lv-${v.cle}="${esc(forme(v))}${suite}"`).join('')
    + `><span class="lv-t">${esc(forme(t.variantes[0]))}${suite}</span></span>`);
}

// Style et script posés dans l'en-tête de la page du test.
function entete(site) {
  const t = site.testLibelles;
  const cles = t.variantes.map((v) => v.cle);
  const temoin = cles[0];
  const css = `html[data-lv]:not([data-lv=${temoin}]) .lv-t{display:none}`
    + cles.slice(1).map((c) => `html[data-lv=${c}] .lv::after{content:attr(data-lv-${c})}`).join('');
  const js = `(function(d){var v=${JSON.stringify(cles)},m=/[?&#]lv=([a-z]+)/.exec(location.search+location.hash),f=m&&v.indexOf(m[1])>=0,c=f?m[1]:v[Math.floor(Math.random()*v.length)];d.setAttribute("data-lv",c);if(f)d.setAttribute("data-lv-essai","")})(document.documentElement)`;
  return `<style>${css}</style>\n<script>${js}</script>`;
}

// Contrôles du réglage, joués une fois par build. Rend la liste des erreurs.
function controler(site, infinitif, sourceWorker, sourceScript) {
  const t = site.testLibelles;
  const e = [];
  if (!t || !t.actif) return e;
  if (!Array.isArray(t.variantes) || t.variantes.length < 2) return ['testLibelles : au moins deux variantes'];
  if (t.variantes[0].label !== t.temoin) e.push('testLibelles : la première variante doit être le témoin « ' + t.temoin + ' »');
  const vues = new Set();
  for (const v of t.variantes) {
    if (!RE_CLE.test(v.cle || '')) e.push('testLibelles : clé invalide « ' + v.cle + ' » (3 à 12 lettres minuscules)');
    if (vues.has(v.cle)) e.push('testLibelles : clé en double « ' + v.cle + ' »');
    vues.add(v.cle);
    for (const texte of [v.label, v.court || v.label]) {
      if (!texte || infinitif.test(texte)) e.push('testLibelles : libellé vide ou à l’infinitif « ' + texte + ' »');
    }
    if ((v.court || v.label).length > 20) e.push('testLibelles : forme courte de plus de 20 caractères « ' + (v.court || v.label) + ' » (bouton de l’en-tête)');
    for (const etape of ['cta_vu_', 'cta_clic_', 'cta_arrive_']) {
      if (!new RegExp('\\b' + etape + v.cle + ':').test(sourceWorker)) e.push('testLibelles : étape « ' + etape + v.cle + ' » absente de ETAPES (worker/index.js)');
    }
  }
  const dansScript = /var CLES_LV = (\[[^\]]*\])/.exec(sourceScript);
  if (!dansScript || JSON.stringify(JSON.parse(dansScript[1].replace(/'/g, '"'))) !== JSON.stringify(t.variantes.map((v) => v.cle))) e.push('testLibelles : CLES_LV de assets/js/site.js ne porte pas les clés de site.json, dans le même ordre');
  return e;
}

module.exports = { actif, varier, entete, controler };
