#!/usr/bin/env node
'use strict';
/*
 * Générateur du site statique Coolok (hébergement Cloudflare).
 * ---------------------------------------------------------------
 * Exécution : node build.js [--env dev|prod] [--out dist] [--strict]
 * Runtime minimal : Node >= 18 (fs, path, crypto natifs). Dépendances : aucune.
 * Entrées : content/ (site.json, pages/*.json, communes/*.json, departements/*.json, zones/*.json, articles/*.md),
 *           assets/ (css, js, img). Sorties : dist/ complet (HTML, sitemap, robots, llms, _headers, _redirects, manifest).
 * Le build ÉCHOUE (code 1) si une règle de livraison n'est pas respectée : title > 65, meta > 160, H1 absent ou multiple,
 * mot interdit, tiret long, lien interne mort, image absente, JSON-LD invalide, action absente sur plus de 8 000 caractères
 * (action = simulateur, contact, téléphone, e-mail, WhatsApp, rendez-vous, formulaire : le motif de la recette),
 * bandeau de consentement incomplet, traceur chargé sans blocage préalable ou pixel publicitaire hors finalité Marketing.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { esc, stripTags, wordCount, slugify, truncate } = require('./lib/html');
const md = require('./lib/md');
const schema = require('./lib/schema');
const chat = require('./lib/chat');
const agents = require('./lib/agents');
const libelles = require('./lib/libelles');
const layout = require('./templates/layout');
const blocks = require('./templates/blocks');
const pages = require('./templates/pages');

const ROOT = __dirname;
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const ENV = opt('env', 'dev');
const OUT = path.resolve(ROOT, opt('out', 'dist'));
const STRICT = args.includes('--strict');

const DASH_LONG = String.fromCharCode(0x2014);
const DASH_DEMI = String.fromCharCode(0x2013);
const FORBIDDEN = [
  { re: /gestion locative/i, why: 'expression interdite (carte G)' },
  { re: new RegExp('[' + DASH_LONG + DASH_DEMI + ']'), why: 'tiret long ou demi-cadratin' },
  { re: /à partir de 14\s?%/i, why: 'ancien tarif' },
  { re: new RegExp("(^|[^" + "a-zà-ÿ" + "])(tres|deja|apres|annee|annees|proprietaire|proprietaires|reglementation|sejour|sejours|numero|declaration|periode|elevee|specifique|verifie|copropriete|evenement|immatriculee|reservation|geree|gerer)([^" + "a-zà-ÿ" + "]|$)", "i"), why: "orthographe : accents manquants" },
  { re: new RegExp("plus de 200\\s?000 habitants", "i"), why: "regle perimee : le changement d usage ne depend plus du seuil de population" },
  { re: new RegExp("usufruit[^.]{0,60}60 jours|60 jours[^.]{0,60}usufruit", "i"), why: "limite d usage personnel de 60 jours, contredite par le contrat" },
  { re: new RegExp("50\\s?000\\s?(EUR|euros|€)[^.]{0,80}enregistrement|enregistrement[^.]{0,80}50\\s?000\\s?(EUR|euros|€)", "i"), why: "montant d amende faux (la loi Le Meur prevoit 10 000 EUR)" },
  { re: new RegExp("\\b(ton|ta|tes|toi)\\s+(bien|marge|logement|annonce|projet|prix|calcul)\\b|\\btu\\s+(peux|dois|as|vas|veux|fais|gagnes|loues)\\b", "i"), why: "tutoiement (le site vouvoie)" },
  { re: /\b2025\b(?!.*(bilan|dernière année|année complète|depuis|janvier|novembre|mai|loi|décret|arrêté|Le Meur|source|publié|mis à jour|Wikimedia))/i, why: 'date 2025 non contextualisée', warn: true },
];

// Libellés d'action (boutons, liens de carte, boutons de l'assistant) à l'impératif, vouvoiement : « Estimez vos
// revenus », jamais « Estimer mes revenus » (décision du 11/11/2026, appliquée aux 1 136 actions du site). Les libellés
// nominaux (« Tous les guides », « WhatsApp », « Retour ») restent permis. Liste fermée de verbes : une règle générale
// sur la terminaison prendrait « Votre » ou « Notre » pour des infinitifs.
const RE_LIBELLE_ACTION = /<(?:a|button)\b[^>]*\bclass="btn\b[^"]*"[^>]*>([\s\S]*?)<\/(?:a|button)>|<span class="card-link">([\s\S]*?)<\/span>/g;
const INFINITIF_ACTION = /^(?:Nous\s+)?(Estimer|Lire|Réserver|Poser|Comprendre|Discuter|Voir|Écrire|Appeler|Recevoir|Modifier|Parler|Envoyer|Découvrir|Demander|Commencer|Être|Obtenir|Calculer|Simuler|Contacter|Prendre|Consulter|Télécharger|Accéder|Confier|Lancer|Trouver|Vérifier|Choisir|Suivre|Rejoindre|Profiter|Tester|Essayer|Laisser|Comparer|Planifier|Explorer|Parcourir|Faire|Rappeler|Échanger|Contacter|Rencontrer|Commander|Souscrire|Activer|Continuer|Valider|Passer|Aller|Retourner|Revenir)\b/;

const errors = [];
const warnings = [];
const err = (p, m) => errors.push(`${p} : ${m}`);
const warn = (p, m) => warnings.push(`${p} : ${m}`);
// Typographie française du texte affiché (12/11/2026) : une espace ordinaire avant « : ; ! ? » laissait la ponctuation
// commencer une ligne (« : ce que vous payez vraiment » sur les cartes de guides et dans le sommaire, vu à la lecture
// des captures), de même après « et avant », et entre un nombre et « € » ou « % ». L'insécable ne se pose que dans le
// texte entre les balises, jamais dans un script, un style, du code ni un attribut, et seulement quand la ponctuation
// suit un caractère visible et précède une espace ou la fin : une adresse (« https: »), une heure ou un code restent
// intacts.
const NBSP = String.fromCharCode(160);
const TU_INSECABLE = String.fromCharCode(0x2011);
// Apostrophe typographique, posée à l'affichage seulement ; les contrôles, llms-full.txt et l'assistant gardent l'apostrophe droite.
const APOSTROPHE = String.fromCharCode(0x2019);
const droites = (t) => String(t).split(APOSTROPHE).join("'");
// Variante de 640 px d'une image de guide, pour les cartes ({ src, largeur de l'image entière }) ; absente, la carte sert l'image entière.
function petiteImage(src) {
  if (!src) return null;
  const petite = src.replace(/\.webp$/, '-640w.webp');
  if (petite === src || !fs.existsSync(path.join(ROOT, src)) || !fs.existsSync(path.join(ROOT, petite))) return null;
  const b = fs.readFileSync(path.join(ROOT, src));
  const t = b.toString('latin1', 12, 16);
  const largeur = t === 'VP8 ' ? b.readUInt16LE(26) & 0x3fff : t === 'VP8X' ? b.readUIntLE(24, 3) + 1 : t === 'VP8L' ? (b.readUInt32LE(21) & 0x3fff) + 1 : 0;
  return largeur > 640 ? { src: petite, largeur } : null;
}
// Titres qui dépassaient quatre lignes (h1) ou trois (h2, h3) à 360 px : police un peu plus petite sur téléphone (site.css).
const TITRE_LONG = { h1: 72, h2: 66, h3: 78 };
function titresLongs(html) {
  // Un nom composé court (« Marne-la-Vallée », « Seine-et-Marne ») ne se coupe pas au trait d'union ; les longs restent sécables (360 px).
  const souder = (t) => t.replace(/\p{Lu}[\p{L}-]*-[\p{L}-]*\p{L}/gu, (nom) => (nom.length <= 16 ? nom.split('-').join(TU_INSECABLE) : nom));
  const sortie = html.replace(/<(h[123])((?:\s[^>]*)?)>([\s\S]*?)<\/\1>/g, (m, n, attr, t) => {
    const texte = t.replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, 'x').trim();
    if (texte.length < TITRE_LONG[n]) return m;
    const c = 'titre-long' + (n === 'h2' && texte.length >= 88 ? ' titre-tres-long' : '');
    const a = /\sclass="/.test(attr) ? attr.replace(/\sclass="/, ' class="' + c + ' ') : attr + ' class="' + c + '"';
    const corps = n !== 'h1' ? t : souder(t);
    return '<' + n + a + '>' + corps + '</' + n + '>';
  });
  if (!/<h2 [^>]*titre-long/.test(sortie)) return sortie;
  // « Nos communes en Seine-et-Marne, marché par marché » : le seul h2 réduit où le nom du département se coupait à 360 px.
  return sortie.replace(/(<h2(?:\s[^>]*)?>)([^<]*)(<\/h2>)/g, (m, o, t, f) => o + (/marché par marché$/.test(t.trim()) ? souder(t) : t) + f);
}
// Titres (h1, h2, h3) : un petit mot reste attaché au mot qui suit. La lecture des captures du 06/12/2026 voyait des
// titres de guides et de cartes finir sur « au », « d'un », « les », « à », « et » ou « ce qui » (« Rentabilité d'un
// Airbnb au / Val d'Europe : le calcul d'un / T2 »). Texte affiché seulement ; les noms composés restent sécables.
// Liste courte voulue : avec « de », « en », « pour » et « sur », huit titres passaient à 4 ou 5 lignes sur téléphone
// (contrôle TYP-06 du même jour, « Faut-il une autorisation pour louer en meublé de tourisme »). Si le bloc insécable qui
// suit (jusqu'au premier trait d'union ordinaire) dépasse 14 caractères, le petit mot reste libre : « à » soudé à
// « Marne‑la‑Vallée » (traits insécables) faisait passer le h1 du Val d'Europe de 4 à 5 lignes.
const RE_MOT_COURT_TITRE = new RegExp('(?<=^|[\\s' + APOSTROPHE + "'])(à|au|aux|et|le|la|les|un|une|ce|qui) (?=([^\\s]+))", 'giu');
const souderTitre = (s) => s.replace(RE_MOT_COURT_TITRE, (m, mot, suivant) => (suivant.split('-')[0].length > 14 ? m : mot + NBSP));
function insecables(html) {
  const morceaux = html.split(/(<[^>]*>)/);
  let bloc = null;
  let titre = 0;
  for (let i = 0; i < morceaux.length; i++) {
    const m = morceaux[i];
    if (m.charAt(0) === '<') {
      const t = m.match(/^<(\/?)([a-zA-Z][a-zA-Z0-9]*)/);
      if (t && /^(script|style|pre|code|textarea|title|option|svg)$/i.test(t[2])) bloc = t[1] ? null : t[2].toLowerCase();
      if (t && /^h[1-3]$/i.test(t[2])) titre = Math.max(0, titre + (t[1] ? -1 : 1));
      continue;
    }
    if (bloc || !m) continue;
    if (titre) morceaux[i] = morceaux[i].replace(/(\p{L})(?:'|&#39;)(?=\p{L})/gu, '$1' + APOSTROPHE);
    if (titre) morceaux[i] = souderTitre(morceaux[i]);
    morceaux[i] = morceaux[i]
      .replace(/([\p{L}\p{N}])(?:'|&#39;)(?=[\p{L}\p{N}«]|$)/gu, '$1' + APOSTROPHE)
      // Sans consommer le caractère qui précède : « » : » et une ponctuation en tête de nœud restaient sécables (03/12/2026).
      .replace(/(?<=\S|^) ([:;!?»])(?=\s|$)/g, NBSP + '$1')
      .replace(/« (?=\S)/g, '«' + NBSP)
      .replace(/(\d) (?=(€|%)(\s|$|[.,;:)/]))/g, '$1' + NBSP)
      // Nombres, unités, dates et téléphone soudés (lecture du 15/11/2026 : « sous 48 / h. »,
      // « le 5 / novembre 2026 », « 06 73 93 / 75 01 » coupés en fin de ligne).
      .replace(/(\d) (?=\d)/g, '$1' + NBSP)
      .replace(/(\d) (?=(h|min|km|ans?|jours?|nuits?|mois|m²)(?![\p{L}\d]))/gu, '$1' + NBSP)
      // Un nombre reste avec le mot qu'il compte (« 5 701 / établissements », « 11,1 M / d'excursions », lecture du 16/11/2026).
      .replace(/(\d) (?=\p{Ll}|(M|Md)(?![\p{L}]))/gu, '$1' + NBSP)
      .replace(/(\S) (?=\+(\s|$))/g, '$1' + NBSP)
      .replace(/n° (?=\d)/g, 'n°' + NBSP)
      // Inversion d'une question (« est-il », « paie-t-on ») : trait d'union insécable, la FAQ se coupait en « est- / il ».
      .replace(/(\p{L})-(t-)?(il|elle|ils|elles|on|je|nous|vous|tu)(?![\p{L}])/gu, (m, a, t, p) => a + TU_INSECABLE + (t ? 't' + TU_INSECABLE : '') + p)
      .replace(/(\d|1er) (?=(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)(?![\p{L}]))/gu, '$1' + NBSP)
      .replace(/(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre) (?=\d{4}(?!\d))/gu, '$1' + NBSP)
      // « €/m² » ne se coupe plus après la barre oblique (cases de chiffres à 360 px, lecture du 16/11/2026).
      .replace(/€\/m²/g, '€/' + String.fromCharCode(0x2060) + 'm²');
      // Noms composés laissés sécables au trait d'union : soudés le 16/11/2026, ils débordaient à 360 px
      // (« Chennevières-sur-Marne » dans un h1) et 28 pages débordaient sous l'espacement imposé (TYP-12).
  }
  return morceaux.join('');
}
// Les boutons de l'assistant sont créés par son script, hors du HTML contrôlé page par page.
for (const m of fs.readFileSync(path.join(ROOT, 'assets/js/chat.js'), 'utf8').matchAll(/(?:texte:|textContent\s*=)\s*'([^']+)'/g)) {
  if (INFINITIF_ACTION.test(m[1].trim())) err('assets/js/chat.js', `libellé de bouton à l'infinitif, l'écrire à l'impératif : « ${m[1].slice(0, 60)} »`);
}

function readJson(f) { return JSON.parse(fs.readFileSync(f, 'utf8')); }
function listFiles(dir, ext) { return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(ext)).map((f) => path.join(dir, f)) : []; }
function ensureDir(d) { fs.mkdirSync(d, { recursive: true }); }
function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  ensureDir(dst);
  for (const f of fs.readdirSync(src)) {
    const s = path.join(src, f), d = path.join(dst, f);
    if (fs.statSync(s).isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}
function hash8(buf) { return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8); }
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
function dateLabel(iso) { if (!iso) return ''; const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; }

// ---------- Site
const site = readJson(path.join(ROOT, 'content', 'site.json'));
site.env = ENV;

// ---------- Bandeau de consentement (12/10/2026) : la bascule du 11/10 avait perdu toute la configuration iubenda du site
// Softr. Restait une croix « Fermez cet avis pour consentir », sans Refuser ni Personnaliser ni retrait possible, et la
// croix lâchait GA4, GTM, Clarity, Hotjar et deux pixels Meta. Règles : CNIL (accepter et refuser avec la même simplicité,
// retrait aussi simple et accessible à tout moment, recommandation 2020-092 : choix conservé 6 mois) et doc iubenda.
function controlerConsentement(t) {
  if (!t) return;
  const c = t.iubendaConfig || {};
  const b = c.banner || {};
  const exige = [
    [c.perPurposeConsent === true, 'perPurposeConsent: true (choix par finalité)'],
    [b.acceptButtonDisplay === true, 'banner.acceptButtonDisplay: true (bouton Accepter)'],
    [b.rejectButtonDisplay === true, 'banner.rejectButtonDisplay: true (bouton Refuser au même niveau)'],
    [b.customizeButtonDisplay === true, 'banner.customizeButtonDisplay: true (bouton Personnaliser)'],
    [b.closeButtonDisplay === false || b.closeButtonRejects === true, 'banner.closeButtonDisplay: false ou closeButtonRejects: true (une croix ne vaut jamais consentement)'],
    [!!c.floatingPreferencesButtonDisplay, 'floatingPreferencesButtonDisplay (retrait du consentement à tout moment)'],
    [!!(c.preferenceCookie && c.preferenceCookie.expireAfter > 0 && c.preferenceCookie.expireAfter <= 183), 'preferenceCookie.expireAfter de 1 à 183 jours (choix conservé 6 mois)'],
    [c.askConsentAtCookiePolicyUpdate === true, 'askConsentAtCookiePolicyUpdate: true (nouveau consentement si la politique change)'],
    [!!(c.siteId && c.cookiePolicyId), 'siteId et cookiePolicyId'],
  ];
  exige.filter(([ok]) => !ok).forEach(([, m]) => err('bandeau cookies (site.json tracking.iubendaConfig)', 'option manquante ou fausse : ' + m));
}
controlerConsentement(site.tracking);
// Un traceur se reconnaît à son hôte ; un pixel publicitaire (Meta, ou le conteneur GTM qui en porte un) exige la finalité 5.
const TRACEUR = /googletagmanager\.com|clarity\.ms|hotjar\.com|connect\.facebook\.net/;
const PUBLICITAIRE = /connect\.facebook\.net|googletagmanager\.com\/gtm\.js/;
function controlerTraceurs(url, html, page) {
  const scripts = html.match(/<script\b[^>]*>[\s\S]*?<\/script>/g) || [];
  // Seule exception admise : le script Meta d'un hôte listé dans tracking.metaSansConsentement (décision du 30/11/2026,
  // templates/layout.js). Partout ailleurs, et pour tout autre traceur de ces pages, la règle reste bloquante.
  const exempte = !!(page && page.host && ((site.tracking || {}).metaSansConsentement || []).includes(page.host));
  let vus = 0;
  for (const s of scripts) {
    if (/application\/ld\+json/.test(s) || !TRACEUR.test(s)) continue;
    vus++;
    const ouvrante = s.slice(0, s.indexOf('>') + 1);
    if (exempte && /data-meta-sans-consentement/.test(ouvrante) && /connect\.facebook\.net/.test(s) && !/googletagmanager|clarity|hotjar/.test(s)) continue;
    if (!/type="text\/plain"/.test(ouvrante) || !/class="_iub_cs_activate"/.test(ouvrante)) err(url, 'traceur chargé sans blocage préalable : ' + ouvrante.slice(0, 90));
    const p = (ouvrante.match(/data-iub-purposes="([^"]*)"/) || [])[1];
    const finalites = p ? p.split(',').map((x) => x.trim()) : [];
    if (!finalites.length) err(url, 'traceur sans finalité iubenda (data-iub-purposes) : ' + s.slice(0, 90));
    else if (PUBLICITAIRE.test(s) && !finalites.includes('5')) err(url, `pixel publicitaire hors finalité Marketing (5) : data-iub-purposes="${p}"`);
  }
  if (vus && !html.includes('iubenda-cs-preferences-link')) err(url, 'traceurs présents sans lien de préférences cookies dans la page');
  if (vus && !html.includes('_iub.csConfiguration')) err(url, 'traceurs présents sans bandeau de consentement');
}
// Page d'atterrissage de campagne : aucune sortie hors du formulaire (demande du client du 07/12/2026 : ni WhatsApp, ni
// téléphone, ni autre lien). Seuls passent les ancres de la page et les liens légaux, qui doivent s'ouvrir dans un nouvel
// onglet pour ne pas faire perdre la saisie. Le contenu de <noscript> (visiteur sans JavaScript, formulaire inopérant)
// n'est pas jugé. Contrôlé avant la réécriture des liens vers le site principal, donc sur des adresses relatives.
function controlerSorties(url, html, quoi = 'page de campagne') {
  const visible = html.replace(/<noscript\b[\s\S]*?<\/noscript>/g, '');
  const liens = visible.match(/<a\b[^>]*>/g) || [];
  if (!liens.some((a) => /\shref="#simulateur"/.test(a))) err(url, quoi + ' sans bouton vers son formulaire (#simulateur)');
  for (const a of liens) {
    const m = /\shref=(?:"([^"]*)"|'([^']*)')/.exec(a);
    if (!m) continue;
    const href = m[1] !== undefined ? m[1] : m[2];
    if (href.charAt(0) === '#') continue;
    if (/^\/mentions-legales(?:#[a-z-]+)?$/.test(href)) {
      if (!/\starget="_blank"/.test(a)) err(url, quoi + ' : lien légal à ouvrir dans un nouvel onglet (la saisie serait perdue) : ' + href);
      continue;
    }
    err(url, quoi + ' : lien qui fait quitter le formulaire : ' + href);
  }
  if (/class="(?:wa-bubble|nav-phone|btn btn-whatsapp)"/.test(visible)) err(url, quoi + ' : bulle WhatsApp ou téléphone présents');
}
// Date LOCALE du poste, jamais toISOString (date UTC) : entre minuit et 2 h à Paris, un build se datait de la veille (vu le 11/10/2026).
function dateLocale(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
site.buildDate = dateLocale(new Date());
site.buildYear = site.buildDate.slice(0, 4);
if (ENV !== 'prod') site.baseUrl = site.devBaseUrl || site.baseUrl;

// ---------- Assets
if (fs.existsSync(OUT)) fs.rmSync(OUT, { recursive: true, force: true });
ensureDir(path.join(OUT, 'assets'));
copyDir(path.join(ROOT, 'assets', 'img'), path.join(OUT, 'assets', 'img'));
copyDir(path.join(ROOT, 'assets', 'livret'), path.join(OUT, 'assets', 'livret'));
if (site.livret && !fs.existsSync(path.join(OUT, site.livret.fichier))) throw new Error('livret absent : ' + site.livret.fichier);
const css = fs.readFileSync(path.join(ROOT, 'assets', 'css', 'site.css'));
const js = fs.readFileSync(path.join(ROOT, 'assets', 'js', 'site.js'));
site.assets.css = `/assets/site.${hash8(css)}.css`;
site.assets.js = `/assets/site.${hash8(js)}.js`;
fs.writeFileSync(path.join(OUT, site.assets.css), css);
fs.writeFileSync(path.join(OUT, site.assets.js), js);
// Assistant du site (prototype du 26/10/2026) : servi seulement dans les environnements listés par site.json
// (chat.environnements). Hors de ces environnements, le build ne produit ni son script, ni sa feuille de style, ni son index.
const CHAT = !!(site.chat && (site.chat.environnements || []).includes(ENV));
if (CHAT) {
  const cjs = fs.readFileSync(path.join(ROOT, 'assets', 'js', 'chat.js'));
  const ccss = fs.readFileSync(path.join(ROOT, 'assets', 'css', 'chat.css'));
  site.assets.chatJs = `/assets/chat.${hash8(cjs)}.js`;
  site.assets.chatCss = `/assets/chat.${hash8(ccss)}.css`;
  fs.writeFileSync(path.join(OUT, site.assets.chatJs), cjs);
  fs.writeFileSync(path.join(OUT, site.assets.chatCss), ccss);
}
// /favicon.ico à la racine : navigateurs et robots le demandent sans lire la balise link (404 mesuré sur la préprod le 11/10/2026).
fs.copyFileSync(path.join(ROOT, 'assets', 'favicon.ico'), path.join(OUT, 'favicon.ico'));
// Fichiers servis tels quels à la racine (assets/racine/) : clé IndexNow (publique par construction), fichiers de vérification.
for (const f of fs.existsSync(path.join(ROOT, 'assets', 'racine')) ? fs.readdirSync(path.join(ROOT, 'assets', 'racine')) : []) fs.copyFileSync(path.join(ROOT, 'assets', 'racine', f), path.join(OUT, f));

// ---------- Contenu
const allPages = [];
for (const f of listFiles(path.join(ROOT, 'content', 'pages'), '.json')) allPages.push(Object.assign({ _file: f }, readJson(f)));
for (const f of listFiles(path.join(ROOT, 'content', 'communes'), '.json')) allPages.push(Object.assign({ type: 'commune', _file: f }, readJson(f)));
for (const f of listFiles(path.join(ROOT, 'content', 'departements'), '.json')) allPages.push(Object.assign({ type: 'departement', _file: f }, readJson(f)));
for (const f of listFiles(path.join(ROOT, 'content', 'zones'), '.json')) allPages.push(Object.assign({ type: 'zone', _file: f }, readJson(f)));

// Page d'atterrissage de campagne (champ base) : elle reprend le contenu d'une page du site et ne surcharge que ses
// propres champs, pour qu'une correction de la page d'origine (chiffres, FAQ) passe aussi dans la campagne. Servie à la
// racine d'un sous-domaine dédié (champ host) par le Worker, jamais indexée : le Worker doit connaître le même couple.
const workerSrc = fs.readFileSync(path.join(ROOT, 'worker', 'index.js'), 'utf8');
for (const p of allPages.filter((x) => x.base)) {
  const b = allPages.find((x) => x.url === p.base && !x.base);
  if (!b) { err(p._file, `page de base introuvable : ${p.base}`); continue; }
  const propres = Object.assign({}, p);
  Object.assign(p, JSON.parse(JSON.stringify(Object.assign({}, b, { _file: undefined }))), propres);
  if (!p.noindex) err(p.url, 'page de campagne sans noindex : elle dupliquerait ' + p.base);
  if (p.host && !(workerSrc.includes(`'${p.host}': {`) && workerSrc.includes(`'${p.hostPath || '/'}': '${p.url}'`))) err(p.url, `${p.host}${p.hostPath || '/'} -> ${p.url} absent de CAMPAGNES dans worker/index.js`);
}

function extractArticleSections(html, headings) {
  // sépare les sections spéciales (L'essentiel, Le mot de Thierry, Questions fréquentes, Sources) du corps
  html = html.replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>\s*/, '');
  const out = { body: [], tldr: [], tribune: '', faq: [], sources: [], tribuneTitle: '' };
  const bq = html.match(/^\s*<blockquote>([\s\S]*?)<\/blockquote>/);
  if (bq && /(tl;dr|l'essentiel|à retenir|en bref)/i.test(stripTags(bq[1]).slice(0, 80))) {
    out.tldr = (bq[1].match(/<li>([\s\S]*?)<\/li>/g) || []).map((li) => li.replace(/<\/?li>/g, ''));
    html = html.replace(bq[0], '');
  }
  const parts = html.split(/(?=<h2 )/);
  for (const p of parts) {
    const m = p.match(/^<h2 id="([^"]+)">([^<]+)<\/h2>/);
    const title = m ? stripTags(m[2]).toLowerCase() : '';
    if (/^(l'essentiel|tl;dr|à retenir|en bref)/.test(title)) {
      // Seule la première liste fait le résumé. Ce qui l'entoure reste dans le corps : l'introduction de deux guides, écrite sous ce titre, n'était pas servie.
      const section = p.replace(m[0], '');
      const liste = section.match(/<ul>[\s\S]*?<\/ul>/);
      out.tldr = ((liste ? liste[0] : section).match(/<li>([\s\S]*?)<\/li>/g) || []).map((li) => li.replace(/<\/?li>/g, ''));
      const reste = (liste ? section.replace(liste[0], '') : section).trim();
      if (reste) out.body.push(reste);
    } else if (/^(le mot de thierry|tribune|le regard du fondateur|la parole du fondateur)/.test(title)) {
      out.tribuneTitle = stripTags(m[2]);
      out.tribune = (p.replace(m[0], '').match(/<p>([\s\S]*?)<\/p>/g) || []).map((x) => stripTags(x)).join('\n\n');
    } else if (/^(questions fréquentes|faq|vos questions)/.test(title)) {
      const qs = p.replace(m[0], '').split(/(?=<h3 )/).filter((x) => x.startsWith('<h3'));
      out.faq = qs.map((q) => { const qm = q.match(/^<h3 id="[^"]+">([\s\S]*?)<\/h3>/); return { q: stripTags(qm ? qm[1] : ''), a: q.replace(qm ? qm[0] : '', '').trim() }; });
      // Une FAQ écrite en questions en gras (sans ###) ne produit ni accordéon ni FAQPage : trois guides livrés ainsi le 03/09/2026, vu le 08/09.
      if (!out.faq.length) out.faqEmpty = true;
    } else if (/^sources?$/.test(title)) {
      out.sources = (p.match(/<li>([\s\S]*?)<\/li>/g) || []).map((li) => {
        const a = li.match(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
        // Le lien remonte en tête de puce ; s'il était entre parenthèses, la parenthèse restait ouverte sur une virgule
        // (« prix au m² (, estimation au 1er août 2026) », guide rentabilité, lecture du 16/11/2026).
        return a ? { href: a[1], label: stripTags(a[2]), date: stripTags(li.replace(a[0], '')).replace(/^[\s,;:]+/, '').replace(/\(\s*[,;:]\s*/g, '(').replace(/\s*\(\s*\)/g, '') } : { label: stripTags(li) };
      });
    } else out.body.push(p);
  }
  return out;
}

for (const f of listFiles(path.join(ROOT, 'content', 'articles'), '.md')) {
  const src = fs.readFileSync(f, 'utf8');
  const { meta, body } = md.parseFrontmatter(src);
  const slug = meta.slug || path.basename(f, '.md');
  const r = md.render(body);
  const ex = extractArticleSections(r.html, r.headings);
  const bodyHtml = ex.body.join('');
  const words = wordCount(bodyHtml + ' ' + ex.tribune + ' ' + ex.faq.map((q) => q.q + ' ' + q.a).join(' '));
  allPages.push({
    _file: f,
    type: 'article',
    url: meta.url || ('/blog/' + slug.replace(/^\/?blog\//, '')),
    title: meta.seo_title || meta.title,
    description: meta.meta_description || meta.description,
    h1: meta.title,
    chapo: meta.chapo || meta.excerpt,
    excerpt: meta.excerpt || meta.meta_description,
    image: meta.image,
    imageAlt: meta.image_alt,
    imageWidth: meta.image_width, imageHeight: meta.image_height, imagePetite: petiteImage(meta.image),
    datePublished: meta.date,
    dateModified: meta.updated || meta.date,
    category: meta.category || 'Guides',
    keywords: meta.keywords,
    relatedUrls: meta.related || [],
    tldr: ex.tldr,
    tribune: ex.tribune,
    tribuneTitle: ex.tribuneTitle,
    tribunePending: meta.tribune_a_valider === true || meta.tribune_a_valider === 'true',
    faq: ex.faq,
    faqEmpty: !!ex.faqEmpty,
    sources: ex.sources,
    bodyHtml,
    headings: r.headings.filter((h) => h.level === 2 && ex.body.some((p) => p.includes(`id="${h.id}"`))),
    wordCount: words,
    readingTime: Math.max(1, Math.round(words / 200)),
    noindex: meta.noindex === true,
    draft: meta.draft === true,
  });
}

const pagesByUrl = {};
for (const p of allPages) {
  if (!p.url) err(p._file, 'url manquante');
  if (pagesByUrl[p.url]) err(p.url, 'URL en double avec ' + pagesByUrl[p.url]._file);
  pagesByUrl[p.url] = p;
}

// ---------- Date de modification réelle de chaque page (lastmod du sitemap, dateModified du JSON-LD)
// Avant le 11/10/2026, toute page sans date portait la date de build : chaque déploiement annonçait 48 pages
// modifiées sur 57, et Google finit par ignorer un lastmod qui bouge sans raison. La date vient du dernier commit
// qui a touché le fichier de contenu (git), de la date du jour si le fichier est modifié et pas encore commité,
// et de la date du fichier sur un poste sans git. Un changement d'une donnée partagée (site.json) ne la fait pas
// bouger : c'est voulu, le texte de la page n'a pas changé. Un commit dont le titre porte « [forme] » (libellés de
// boutons, typographie) ne la fait pas bouger non plus : la page garde la date du dernier changement de fond
// (11/11/2026, passage des boutons à l'impératif dans 47 fichiers de contenu).
function datesGit() {
  const { execFileSync } = require('child_process');
  const opts = { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] };
  const dates = {}; const modifies = new Set();
  try {
    for (const l of execFileSync('git', ['status', '--porcelain', '--', 'content'], opts).split('\n')) if (l.trim()) modifies.add(l.slice(3).trim());
    let cur = null;
    for (const l of execFileSync('git', ['log', '--format=@@%cs %s', '--name-only', '--', 'content'], opts).split('\n')) {
      const t = l.trim();
      if (!t) continue;
      const c = t.match(/^@@(\d{4}-\d{2}-\d{2})(?: (.*))?$/);
      if (c) cur = (c[2] || '').includes('[forme]') ? null : c[1]; else if (cur && !dates[t]) dates[t] = cur;
    }
  } catch (e) { return null; }
  return { dates, modifies };
}
const git = datesGit();
for (const p of allPages) {
  if (p.dateModified) continue;
  const rel = path.relative(ROOT, p._file).split(path.sep).join('/');
  if (git && git.modifies.has(rel)) p.dateModified = site.buildDate;
  else if (git && git.dates[rel]) p.dateModified = git.dates[rel];
  else p.dateModified = dateLocale(fs.statSync(p._file).mtime);
}

// ---------- Données dérivées
const communes = allPages.filter((p) => p.type === 'commune').map((p) => Object.assign(p, { slug: p.slug || p.url.replace(/^\/conciergerie-airbnb-/, ''), deptName: (site.departements[p.dept] || {}).name })).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
const departements = allPages.filter((p) => p.type === 'departement').map((p) => Object.assign(p, { slug: p.slug || p.url.slice(1) })).sort((a, b) => String(a.code).localeCompare(String(b.code)));
const zones = allPages.filter((p) => p.type === 'zone').map((p) => Object.assign(p, { slug: p.slug || p.url.slice(1) }));
const articles = allPages.filter((p) => p.type === 'article' && !p.draft).map((a) => Object.assign(a, { dateLabel: dateLabel(a.datePublished), dateModifiedLabel: dateLabel(a.dateModified) })).sort((a, b) => (b.datePublished || '').localeCompare(a.datePublished || ''));
for (const a of articles) a.related = (a.relatedUrls || []).map((u) => pagesByUrl[u]).filter(Boolean).map((p) => ({ url: p.url, h1: p.h1 }));
// L'index du blog change quand un guide change : sa date suit le guide le plus récent.
for (const p of allPages) if (p.type === 'blog-index') p.dateModified = articles.reduce((m, a) => (a.dateModified > m ? a.dateModified : m), p.dateModified);
const data = { communes, departements, zones, articles, pages: pagesByUrl };
// Communes proposées à la première question du simulateur (09/12/2026) : toutes les communes d'Île-de-France, plus
// toute commune qui a une page (content/communes-idf.json, écrit par _build/tunnel-parfait-2026-12-09/maj-communes-idf.mjs).
// La liste part dans un fichier à empreinte chargé par le simulateur ; chaque page commune y est retrouvée par son nom et
// son département, et reçoit son code INSEE (sa fourchette suit le choix du visiteur dans le champ caché « estimation »).
{
  const fListe = path.join(ROOT, 'content', 'communes-idf.json');
  const liste = readJson(fListe);
  if (!Array.isArray(liste.communes) || liste.communes.length < 1200) err('content/communes-idf.json', `liste des communes suspecte : ${liste.communes && liste.communes.length} communes`);
  const normC = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const parNom = new Map(liste.communes.map((c) => [normC(c[0]) + '|' + c[1].slice(0, 2), c]));
  for (const c of communes) {
    const l = parNom.get(normC(c.name) + '|' + String(c.dept).slice(0, 2));
    if (!l) { err(c._file, `commune absente de content/communes-idf.json : relancer maj-communes-idf.mjs`); continue; }
    c.insee = l[1]; c.codesPostaux = l[2];
  }
  const brut = Buffer.from(JSON.stringify(liste.communes));
  site.listeCommunes = liste.communes;
  site.assets.communes = `/assets/communes.${hash8(brut)}.json`;
  fs.writeFileSync(path.join(OUT, site.assets.communes), brut);
}

// Photos réelles sous licence libre (skill photos-libres) : registre des crédits, affiché sous chaque
// photo et listé dans les mentions légales. Une entrée incomplète ou hors licence bloque le build,
// comme une photo du registre affichée sans son crédit (contrôle dans la boucle des pages).
const creditsFile = path.join(ROOT, 'content', 'credits-photos.json');
data.credits = fs.existsSync(creditsFile) ? readJson(creditsFile).photos || {} : {};
for (const [src, c] of Object.entries(data.credits)) {
  const manque = ['sujet', 'titre', 'auteur', 'licence', 'licenceUrl', 'source', 'plateforme'].filter((k) => !c[k]);
  if (manque.length) err('credits-photos.json', `${src} : champ(s) manquant(s) ${manque.join(', ')}`);
  if (!/^(CC0|CC BY \d|CC BY-SA \d|Public domain)/i.test(c.licence || '') || /\b(NC|ND)\b/.test(c.licence || '')) err('credits-photos.json', `${src} : licence hors liste blanche (${c.licence})`);
  if (!fs.existsSync(path.join(ROOT, src))) err('credits-photos.json', `${src} : fichier absent`);
  // Variante haute définition (srcset du héros) : même photo, plus large que le fichier de base, présente sur le disque.
  if (c.varianteHd && (!fs.existsSync(path.join(ROOT, c.varianteHd)) || !(c.largeurHd > c.largeur))) err('credits-photos.json', `${src} : variante haute définition absente ou pas plus large (${c.varianteHd})`);
}
for (const p of allPages) if (p.image && data.credits[p.image]) p.imageCredit = data.credits[p.image];

// Deux fichiers d'image identiques à l'octet sont une illustration réutilisée sous deux noms (vu le
// 11/10/2026 : deux guides avec la même image, et l'image Open Graph par défaut copiée d'un article).
{
  const crypto = require('crypto');
  const parEmpreinte = {};
  const marche = (d) => {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) marche(p);
      else if (/\.(webp|png|jpe?g|svg|avif)$/i.test(f)) {
        const h = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
        (parEmpreinte[h] = parEmpreinte[h] || []).push(path.relative(ROOT, p).split(path.sep).join('/'));
      }
    }
  };
  const dossierImages = path.join(ROOT, 'assets', 'img');
  if (fs.existsSync(dossierImages)) marche(dossierImages);
  // Variantes d'images déclarées : présentes sur le disque.
  for (const v of site.logements.flatMap((l) => [l.petite, l.grande]).concat(Object.values(data.pages).map((p) => p.imageHd)).filter(Boolean)) if (!fs.existsSync(path.join(ROOT, v))) err('assets/img', `variante d'image absente : ${v}`);
  for (const fichiers of Object.values(parEmpreinte)) if (fichiers.length > 1) err('assets/img', `image en double : ${fichiers.join(' = ')}`);
}

// plan du site automatique si absent
if (!pagesByUrl['/plan-du-site']) {
  const item = (p) => ({ title: p.h1 || p.title, href: p.url });
  const plan = {
    url: '/plan-du-site', type: 'sitemap', title: 'Plan du site Coolok | Conciergerie Airbnb Île-de-France', description: 'Toutes les pages du site Coolok : services, tarifs, simulateur de revenus, zones et communes couvertes en Île-de-France, guides de la location courte durée.', h1: 'Plan du site',
    hero: { lead: 'Toutes les pages de Coolok, par famille.' },
    groups: [
      { title: 'Coolok', items: allPages.filter((p) => ['home', 'service', 'tarifs', 'simulateur', 'contact', 'equipe', 'logements', 'generic'].includes(p.type)).map(item) },
      { title: 'Zones et départements', bg: 'cream', items: [...allPages.filter((p) => p.type === 'hub'), ...zones, ...departements].map(item) },
      { title: 'Communes', items: communes.map((c) => ({ title: c.name, href: c.url })) },
      { title: 'Guides', bg: 'cream', items: [pagesByUrl['/blog'], ...articles].filter(Boolean).map(item) },
    ],
  };
  allPages.push(plan); pagesByUrl[plan.url] = plan;
}

// fil d'Ariane
const HUB = '/conciergerie-airbnb-ile-de-france';
for (const p of allPages) {
  const crumbs = [{ name: 'Accueil', url: '/' }];
  const hub = pagesByUrl[HUB];
  if (p.type === 'home') p.breadcrumb = [];
  else if (p.type === 'hub') p.breadcrumb = [...crumbs, { name: p.breadcrumbName || 'Zones d\'intervention', url: p.url }];
  else if (p.type === 'departement') p.breadcrumb = [...crumbs, { name: 'Zones d\'intervention', url: HUB }, { name: p.name, url: p.url }];
  else if (p.type === 'zone' || p.type === 'commune') {
    const dept = departements.find((d) => d.code === p.dept);
    p.breadcrumb = [...crumbs, { name: 'Zones d\'intervention', url: HUB }];
    if (dept) p.breadcrumb.push({ name: dept.name, url: dept.url });
    if (p.type === 'commune' && p.zone) { const z = zones.find((z) => z.slug === p.zone); if (z) p.breadcrumb.push({ name: z.shortName || z.name, url: z.url }); }
    p.breadcrumb.push({ name: p.name, url: p.url });
  } else if (p.type === 'article') p.breadcrumb = [...crumbs, { name: 'Guides', url: '/blog' }, { name: p.breadcrumbName || truncate(p.h1, 60), url: p.url }];
  else p.breadcrumb = [...crumbs, { name: p.breadcrumbName || p.h1 || p.title, url: p.url }];
  if (!hub && (p.type === 'departement' || p.type === 'commune')) warn(p.url, 'hub Île-de-France absent, fil d\'Ariane incomplet');
}

// ---------- Rendu
function htmlToText(html) {
  return String(html)
    .replace(/(<figure class="figure"[^>]*>)<svg[\s\S]*?<\/svg>/gi, (m, f) => f + ((m.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '') + '\n')
    .replace(/<form[\s\S]*?<\/form>/gi, ' ')
    .replace(/<div class="livret-haut">[\s\S]*?<\/div><\/div>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav class="toc"[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<div class="barre-ia"[\s\S]*?<\/div>/gi, ' ')
    .replace(/<div class="questions-page[ "][\s\S]*?<p class="questions-page-note">[\s\S]*?<\/div>/gi, ' ')
    .replace(/<(h1)[^>]*>/gi, '\n# ').replace(/<(h2)[^>]*>/gi, '\n\n## ').replace(/<(h3)[^>]*>/gi, '\n\n### ').replace(/<(h4)[^>]*>/gi, '\n\n#### ')
    .replace(/<\/(h1|h2|h3|h4)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n- ').replace(/<\/(p|div|section|tr|blockquote|figure|figcaption|dt|dd|summary|details|article|aside|header)>/gi, '\n').replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/td>|<\/th>/gi, ' | ')
    .replace(/<[^>]+>/g, '')
    .split(String.fromCharCode(0x2060)).join('')
    .split(TU_INSECABLE).join('-')
    .split(APOSTROPHE).join("'")
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

// Une action = le motif de la recette (verify-livraison.js --cta, commande du README) : simulateur,
// contact, téléphone, e-mail, WhatsApp, rendez-vous, formulaire. Jusqu'au 25/09/2026 tout class="btn
// comptait (« Tous les guides », « Voir nos tarifs ») : build vert pendant que la recette sortait
// 36 pages géographiques à plus de 8 000 caractères sans action.
// Seul le téléphone de Coolok est une action (celui d'une mairie n'en est pas une) : numéro sans le signe plus, égal à org.telephoneRaw.
const CTA_RE = /href="(?:\/simulateur-locatif|\/contact)[#?"]|href="(?:tel:.33673937501|mailto:)|wa\.me\/|calendly\.com|<form/g;
if (!CTA_RE.source.includes('tel:.' + require('./content/site.json').org.telephoneRaw.slice(1) + '|')) throw new Error('CTA_RE et RE_ACTION ne portent plus le téléphone de site.json');
function ctaGaps(html) {
  const gaps = [];
  let last = 0;
  let m;
  const re = new RegExp(CTA_RE.source, 'g');
  while ((m = re.exec(html))) { gaps.push(stripTags(html.slice(last, m.index)).length); last = m.index; }
  gaps.push(stripTags(html.slice(last)).length);
  return gaps;
}

const manifest = [];
const llmsFull = [];
const validUrls = new Set(Object.keys(pagesByUrl).concat(['/api/lead', '/llms.txt', '/llms-full.txt', '/sitemap.xml', '/robots.txt']));

for (const page of allPages) {
  if (page.draft) continue;
  const ctx = { site, page, pages: pagesByUrl, data, md };
  let composed;
  try { composed = pages.compose(site, page, data); } catch (e) { err(page.url, e.message); continue; }
  // rendu bloc par bloc, sommaire décidé après coup
  let rendered;
  try { rendered = composed.blocks.map((b) => (b.type === 'toc' ? null : blocks.renderBlocks([b], ctx))); } catch (e) { err(page.url, e.message); continue; }
  const tocIdx = composed.blocks.findIndex((b) => b.type === 'toc');
  const joined = rendered.filter(Boolean).join('\n');
  const textLen = stripTags(joined).length;
  const h2s = [];
  const h2re = /<h2 id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g;
  let m;
  while ((m = h2re.exec(joined))) h2s.push({ id: m[1], text: stripTags(m[2]) });
  const tocItems = h2s.filter((h) => !/^(questions fréquentes|sources|les guides à lire|pour aller plus loin|ce que disent|nos conciergeries autour|les communes que nous)/i.test(h.text));
  if (tocIdx >= 0) rendered[tocIdx] = (textLen > 10000 && tocItems.length >= 3) ? blocks.renderBlocks([{ type: 'toc', items: tocItems, inline: composed.blocks[tocIdx].inline }], ctx) : '';
  const body = rendered.filter(Boolean).join('\n');

  // JSON-LD
  let jsonld = '';
  if (composed.schemas && composed.schemas.length) {
    const g = schema.graph(composed.schemas);
    jsonld = schema.serialize(g);
    const errs = schema.validate(JSON.parse(jsonld));
    errs.forEach((e) => err(page.url, 'JSON-LD : ' + e));
  }

  const html = insecables(titresLongs(layout.render(site, page, body, jsonld)));

  // Contrôles
  controlerTraceurs(page.url, html, page);
  if (page.type === 'campagne') controlerSorties(page.url, html);
  // Page d'audit (18/12/2026) : même règle, hors menu, fil d'Ariane et pied de page, qui restent pour le référencement.
  if (page.type === 'simulateur') {
    controlerSorties(page.url, html.replace(/<nav class="breadcrumb[\s\S]*?<\/nav>/, '').replace(/<ul class="nav-list">[\s\S]*?<\/ul>/, '').replace(/<a class="(?:brand)"[^>]*>/, '').replace(/<footer[\s\S]*?<\/footer>/, ''), "page d'audit");
    if (/data-chat\b/.test(html)) err(page.url, "page d'audit : l'assistant ne doit pas y être");
  }
  // Test de libellés : les boutons à variantes ne vivent que sur la page du test. Leur seul texte est le témoin, les
  // autres libellés sont en attributs : le texte jugé et publié (llms-full.txt, assistant) ne change pas.
  if (libelles.actif(site, page) !== html.includes('<span class="lv" data-lv-')) err(page.url, 'test de libellés : variantes ' + (libelles.actif(site, page) ? 'absentes de la page du test' : 'présentes hors de la page du test'));
  const main = (html.match(/<main id="contenu">([\s\S]*)<\/main>/) || [])[1] || '';
  const mainText = droites(stripTags(main));
  const words = wordCount(main);
  const m2s = page.data && page.data.prix_m2 ? page.data.prix_m2_source || {} : null;
  if (m2s && !(m2s.url && m2s.date && m2s.editeur && m2s.indicateur)) err(page.url, 'prix au m² sans source datée : renseigner data.prix_m2_source (editeur, indicateur, date, url)');
  if (!page.title) err(page.url, 'title manquant'); else if (page.title.length > 65) err(page.url, `title de ${page.title.length} caractères (max 65)`); else if (page.title.length < 20) warn(page.url, 'title très court');
  if (!page.description) err(page.url, 'meta description manquante'); else if (page.description.length > 160) err(page.url, `meta de ${page.description.length} caractères (max 160)`); else if (page.description.length < 70) warn(page.url, `meta courte (${page.description.length})`);
  const h1n = (main.match(/<h1[\s>]/g) || []).length;
  if (h1n !== 1) err(page.url, `${h1n} balise(s) H1 (attendu 1)`);
  if (page.type === 'article' && page.faqEmpty) err(page.url, 'section FAQ sans aucune question en ### (questions en gras ?) : ni accordéon ni FAQPage ne seraient produits');
  for (const f of FORBIDDEN) {
    const hay = (mainText + ' ' + page.title + ' ' + page.description).replace(/https?:\/\/\S+/g, ' ').replace(/[\w.-]+\.(fr|com|org|gouv\.fr|net)\/\S*/g, ' ');
    const mm = hay.match(f.re);
    if (mm) (f.warn ? warn : err)(page.url, `${f.why} : « ${hay.slice(Math.max(0, mm.index - 40), mm.index + 40).replace(/\s+/g, ' ')} »`);
  }
  for (const m of html.matchAll(RE_LIBELLE_ACTION)) {
    const t = droites(stripTags(m[1] || m[2] || '')).replace(/\s+/g, ' ').trim();
    if (INFINITIF_ACTION.test(t)) err(page.url, `libellé d'action à l'infinitif, l'écrire à l'impératif (« Demandez votre audit ») : « ${t.slice(0, 60)} »`);
  }
  // Un objet interpolé dans une chaîne est un défaut de génération, jamais un contenu voulu (17 pages le 03/09/2026).
  if (mainText.includes('[object Object]')) err(page.url, 'valeur non convertie en texte : « [object Object] »');
  // Le nombre d'avis Google écrit dans un texte suit le registre (21 dans 27 pages contre 22 dans la section des avis, vu le 16/11/2026).
  for (const m of mainText.matchAll(/(\d+)\s+avis/g)) if (site.org.rating && Number(m[1]) !== site.org.rating.count) err(page.url, `nombre d'avis Google différent du registre (${site.org.rating.count}) : « ${mainText.slice(Math.max(0, m.index - 40), m.index + 30).replace(/\s+/g, ' ')} »`);
  // Une adresse brute dans le corps du texte est illisible, et non sécable elle casse la mise en page mobile.
  const urlNue = mainText.match(/https?:\/\/[^\s<)]{12,}/);
  if (urlNue) err(page.url, `URL brute dans le texte, utiliser un lien : « ${urlNue[0].slice(0, 60)} »`);
  // Du HTML échappé deux fois s'affiche en toutes lettres au lecteur (« <strong> », « &#39; »).
  const echappe = main.match(/&lt;\/?(strong|em|a|p|ul|ol|li|br|h[1-6])[ &>]|&amp;#\d+;/i);
  if (echappe) err(page.url, `balise échappée visible dans le texte : « ${echappe[0]} »`);
  // Un acronyme ne prend pas d'accent : « INSée » venait d'une règle d'accentuation trop large.
  const acro = mainText.match(/[A-Z]{2,}[éèêàùô]/);
  if (acro) err(page.url, `acronyme accentué par erreur : « ${acro[0]} »`);
  // Un nom de domaine non plus : « sante.defense.gouv.fr » était devenu « santé.défense.gouv.fr ».
  const dom = mainText.match(/[a-z0-9-]*[éèêàûôç][a-z0-9-]*\.(fr|com|net|org|gouv|io|co)\b/i);
  if (dom) err(page.url, `nom de domaine accentué : « ${dom[0]} »`);
  // Une phrase tronquée en plein mot ou sur un mot-outil trahit une coupe automatique mal réglée.
  // « un. » et « une. » terminent des phrases correctes (« si vous en avez un. ») : hors liste.
  const coupe = mainText.match(/\s(de|du|des|et|ou|au|aux|pour|avec|sur|dans|par|à)\.(?=\s|$)/i);
  if (coupe) err(page.url, `phrase coupée sur un mot-outil : « ${coupe[0].trim()} »`);
  if (!['legal', 'merci', '404', 'sitemap'].includes(page.type)) {
    const gaps = ctaGaps(main);
    const worst = Math.max(...gaps);
    if (worst > 8000) err(page.url, `aucune action sur ${worst} caractères (max 8 000)`);
    if (gaps[0] > 1500) warn(page.url, `première action après ${gaps[0]} caractères`);
  }
  const hrefs = main.match(/href="([^"]+)"/g) || [];
  for (const h of hrefs) {
    const u = h.slice(6, -1);
    if (!u.startsWith('/') || u.startsWith('//')) continue;
    const p = u.split('#')[0].split('?')[0];
    if (p && !validUrls.has(p) && !p.startsWith('/assets/')) err(page.url, `lien interne mort : ${u}`);
  }
  const imgs = main.match(/<img [^>]+>/g) || [];
  for (const im of imgs) {
    const src = (im.match(/src="([^"]+)"/) || [])[1] || '';
    if (src.startsWith('/assets/') && !fs.existsSync(path.join(OUT, src))) err(page.url, `image absente : ${src}`);
    if (/alt=""/.test(im) && !/logo/i.test(src)) warn(page.url, `image sans alt : ${src}`);
    if (data.credits[src] && !main.includes(`data-credit="${src}"`)) err(page.url, `photo sous licence affichée sans son crédit : ${src}`);
  }
  if (!['legal', 'merci', '404', 'sitemap', 'contact', 'blog-index'].includes(page.type) && words < 300) warn(page.url, `page courte : ${words} mots`);
  if (['commune', 'departement', 'zone', 'hub'].includes(page.type) && (page.faq || []).length < 4) warn(page.url, `FAQ de ${(page.faq || []).length} question(s)`);

  // écriture
  const rel = page.type === '404' ? '404.html' : page.url === '/' ? 'index.html' : page.url.replace(/^\//, '') + '.html';
  ensureDir(path.dirname(path.join(OUT, rel)));
  // Page de campagne : sur son sous-domaine, le Worker ne sert que la page, le formulaire, les assets et les pages
  // merci ; ses liens vers le reste du site pointent donc vers le site principal (contrôlés plus haut en relatif).
  fs.writeFileSync(path.join(OUT, rel), page.host ? html.replace(/(href=")\/(?!\/|assets\/|favicon)/g, '$1' + site.baseUrl + '/') : html);
  manifest.push({ url: page.url, type: page.type, title: page.title, titleLen: page.title ? page.title.length : 0, descLen: page.description ? page.description.length : 0, h1: page.h1, words, chars: mainText.length, faq: (page.faq || []).length, noindex: !!page.noindex || page.type === '404', file: rel });
  if (!['legal', 'merci', '404', 'sitemap'].includes(page.type) && !page.noindex) {
    llmsFull.push({ url: page.url, type: page.type, h1: page.h1 || page.title, text: htmlToText(main) });
  }
}

// ---------- Fichiers de site
const indexable = manifest.filter((m) => !m.noindex);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexable.map((m) => { const p = pagesByUrl[m.url]; return `  <url><loc>${esc(schema.abs(site, m.url))}</loc><lastmod>${(p.dateModified || site.buildDate).slice(0, 10)}</lastmod></url>`; }).join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${site.baseUrl}/sitemap.xml\n\n# Contenu structuré pour agents IA / LLM :\n# ${site.baseUrl}/llms.txt\n# ${site.baseUrl}/llms-full.txt\n`);

// llms.txt
const L = site.llms;
const line = (p, d) => `- [${p.h1 || p.title}](${schema.abs(site, p.url)})${d ? ' : ' + d : ''}`;
const geoLines = departements.map((d) => {
  const cs = communes.filter((c) => c.dept === d.code);
  const zs = zones.filter((z) => z.dept === d.code);
  return `- [${d.name} (${d.code})](${schema.abs(site, d.url)})${zs.length ? ' · ' + zs.map((z) => `[${z.name}](${schema.abs(site, z.url)})`).join(', ') : ''}${cs.length ? ' : ' + cs.map((c) => `[${c.name}](${schema.abs(site, c.url)})`).join(', ') : ''}`;
});
const llms = `# ${site.org.name}\n\n> ${L.intro}\n\n${L.zonesIntro}\n\n## Pages clés\n${L.keyPages.map((u) => pagesByUrl[u]).filter(Boolean).map((p) => line(p, p.llmsLine || p.description)).join('\n')}\n\n## Zones d'intervention\n- [Île-de-France (hub)](${schema.abs(site, HUB)})\n${geoLines.join('\n')}\n\n## Guides location courte durée\n${articles.map((a) => line(a, a.llmsLine || a.description)).join('\n')}\n- [Tous les guides](${schema.abs(site, '/blog')})\n\n## Données citables\n- [Texte intégral et données par commune (llms-full.txt)](${site.baseUrl}/llms-full.txt) : ${L.fullLine}\n- Adresse ${site.baseUrl}/mcp : ${L.connecteur}\n\n## Contact\n- Email : ${site.org.email} · Téléphone : ${site.org.telephoneDisplay} · [Formulaire](${schema.abs(site, '/contact')}) · [Simulateur](${schema.abs(site, '/simulateur-locatif')})\n- Mentions : ${site.org.legalName}, SIREN ${site.org.siren}, ${site.org.address.street}, ${site.org.address.postalCode} ${site.org.address.locality}. Licence des données : ${L.licence}\n`;
fs.writeFileSync(path.join(OUT, 'llms.txt'), llms);
const order = { home: 0, service: 1, tarifs: 2, simulateur: 3, equipe: 4, logements: 5, hub: 6, zone: 7, departement: 8, commune: 9, 'blog-index': 10, article: 11 };
llmsFull.sort((a, b) => (order[a.type] || 50) - (order[b.type] || 50) || a.url.localeCompare(b.url));
fs.writeFileSync(path.join(OUT, 'llms-full.txt'), `# ${site.org.name} : texte intégral du site\n\n> ${L.intro}\n\nGénéré le ${site.buildDate}. Index : ${site.baseUrl}/llms.txt · Sitemap : ${site.baseUrl}/sitemap.xml · Licence : ${L.licence}\n\n` + llmsFull.map((p) => `\n\n---\n\n# ${p.h1}\nURL : ${schema.abs(site, p.url)}\n\n${p.text.replace(/^# .*\n/, '')}`).join('') + '\n');

// Index de l'assistant : lu par le Worker (binding ASSETS), jamais servi au public (le Worker répond 404 sur /_chat/).
if (CHAT) {
  const o = site.org;
  const virgule = (n) => String(n).replace('.', ',');
  const [ay, am, ad] = String(o.rating.date || '').split('-').map(Number);
  const faits = [
    o.description,
    'Tarif : ' + o.commissionText,
    // Libellé du site lui-même (section « Un seul tarif, tout compris » de /services et de l'accueil) : la page /tarifs
    // précise ce que paie le voyageur (ménage et linge refacturés), ce que l'assistant doit pouvoir rapporter tel quel.
    'Liste publiée sous « Un seul tarif, tout compris » (/services et /) : ' + site.included.join(' ; ') + '. Le détail de ce qui est inclus, de ce que paie le voyageur et de ce que vous payez est sur /tarifs.',
    `Fondateur : ${site.founder.name}, ${site.founder.description.charAt(0).toLowerCase() + site.founder.description.slice(1)}`,
    `Avis Google : ${virgule(o.rating.value)} sur 5, sur ${o.rating.count} avis (relevé du ${ad} ${MONTHS[am - 1]} ${ay}).`,
    'Zones d\'intervention : ' + site.areaServed.join(', ') + '.',
    'Audit chiffré gratuit, reçu sous 48 h, demandé par le simulateur de revenus : /simulateur-locatif.',
    `Contact : téléphone ${o.telephoneDisplay}, e-mail ${o.email}, WhatsApp, rendez-vous téléphonique de 30 minutes avec ${site.founder.name.split(' ')[0]}, formulaire /contact.`,
    'Pages utiles : /tarifs, /services, /simulateur-locatif, /contact, /qui-sommes-nous, /blog (guides).',
  ];
  const geoChat = [...departements, ...zones, ...communes].filter((p) => !p.noindex && !p.draft);
  const connaissances = chat.construireConnaissances({
    coeur: llmsFull.filter((p) => !['commune', 'departement', 'zone', 'article', 'blog-index'].includes(p.type)),
    geo: geoChat,
    guides: articles.filter((a) => !a.noindex),
    faits,
    date: site.buildDate,
  });
  const details = chat.construireDetails(geoChat);
  for (const r of FORBIDDEN.filter((x) => !x.warn)) { const m = connaissances.match(r.re); if (m) warn('/_chat/index.json', `${r.why} dans la fiche de connaissances : « ${connaissances.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' ')} »`); }
  // Palier de prix : au-delà de 100 000 jetons par requête, Claude Haiku 5.5 coûte cinq fois plus cher. Mesuré le 26/10/2026 :
  // 2,2 caractères par jeton sur ce texte. La fiche doit laisser la place aux détails, passages et à l'historique.
  if (connaissances.length > 160 * 1024) err('/_chat/index.json', `fiche de connaissances de ${(connaissances.length / 1024).toFixed(0)} Ko : au-delà de 160 Ko (environ 75 000 jetons), la requête risque de passer le palier de 100 000 jetons`);
  const index = chat.construireIndex({
    connaissances,
    details,
    pages: llmsFull,
    interdits: FORBIDDEN.filter((f) => !f.warn).map((f) => f.re),
    faits,
    contact: { telephone: o.telephoneDisplay, telephoneRaw: o.telephoneRaw, whatsapp: o.whatsappUrl, calendly: o.calendly, prenom: site.founder.name.split(' ')[0] },
    date: site.buildDate,
  });
  if (index.blocs.length < 50) err('/_chat/index.json', `index de l'assistant trop maigre : ${index.blocs.length} blocs`);
  for (const f of faits) for (const r of FORBIDDEN.filter((x) => !x.warn)) if (r.re.test(f)) err('/_chat/index.json', `${r.why} dans un fait de l'assistant : « ${f.slice(0, 80)} »`);
  ensureDir(path.join(OUT, '_chat'));
  const brut = JSON.stringify(index);
  fs.writeFileSync(path.join(OUT, '_chat', 'index.json'), brut);
  console.log(`  assistant : ${index.blocs.length} blocs, ${Object.keys(index.termes).length} termes, ${(brut.length / 1024).toFixed(0)} Ko ; fiche de connaissances ${(connaissances.length / 1024).toFixed(0)} Ko (environ ${Math.round(connaissances.length / 2200)} k jetons, à 2,2 caractères par jeton mesurés) ; détail de ${details.length} pages géographiques, ${(details.reduce((s, d) => s + d.texte.length, 0) / 1024).toFixed(0)} Ko`);
}

// Outils pour agents IA (13/12/2026) : données lues par le serveur MCP (/mcp du Worker) et par WebMCP, modules du
// navigateur, annonce /.well-known/ard.json. Une règle manquante ou une annonce hors format arrête le build.
agents.controlerJetons(site, err, warn);
for (const m of libelles.controler(site, INFINITIF_ACTION, fs.readFileSync(path.join(ROOT, 'worker', 'index.js'), 'utf8'), fs.readFileSync(path.join(ROOT, 'assets', 'js', 'site.js'), 'utf8'))) err('/', m);
try {
  const dossier = path.join(OUT, 'agents');
  ensureDir(dossier);
  const donnees = JSON.stringify(agents.construireDonnees({ site, communes, departements, zones, articles, tarifs: pagesByUrl['/tarifs'], listeCommunes: site.listeCommunes }));
  fs.writeFileSync(path.join(dossier, 'donnees.json'), donnees);
  for (const f of ['catalogue.mjs', 'outils.mjs', 'webmcp.mjs']) fs.copyFileSync(path.join(ROOT, 'worker', 'agents', f), path.join(dossier, f));
  require('child_process').execFileSync(process.execPath, [path.join(ROOT, 'lib', 'generer-ard.mjs'), OUT], { stdio: ['ignore', 'ignore', 'pipe'] });
  // Les adresses contiennent des mots sans accent (/blog/declaration-meuble-de-tourisme) : elles sortent du contrôle.
  const textes = [['/agents/donnees.json', donnees], ['worker/agents/catalogue.mjs', fs.readFileSync(path.join(ROOT, 'worker', 'agents', 'catalogue.mjs'), 'utf8')], ['worker/agents/outils.mjs', fs.readFileSync(path.join(ROOT, 'worker', 'agents', 'outils.mjs'), 'utf8').split('const MOTS_VIDES')[0]]];
  for (const [ou, brut] of textes) {
    const t = brut.replace(/https?:[^\s"',)]+|"\/[a-z0-9/-]+"/g, '').replace(/proches: \[[\s\S]*?\],|motsCommuns: \[[^\]]*\],/g, '');
    for (const r of FORBIDDEN.filter((x) => !x.warn)) { const m = t.match(r.re); if (m) err(ou, `${r.why} : « ${t.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' ')} »`); }
  }
  console.log(`  agents IA : ${JSON.parse(donnees).fiches.length} fiches de règles, ${(donnees.length / 1024).toFixed(0)} Ko`);
} catch (e) { err('outils pour agents IA', String((e.stderr && e.stderr.toString().trim()) || e.message)); }

// _headers et _redirects
fs.writeFileSync(path.join(OUT, '_headers'), `/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n`);
fs.writeFileSync(path.join(OUT, '_redirects'), (site.redirects || []).map((r) => `${r.from} ${r.to} 301`).join('\n') + '\n');
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ env: ENV, buildDate: site.buildDate, pages: manifest }, null, 1));

// ---------- Rapport
const byType = {};
manifest.forEach((m) => { byType[m.type] = (byType[m.type] || 0) + 1; });
console.log(`Coolok build (${ENV}) : ${manifest.length} pages -> ${OUT}`);
console.log('  ' + Object.entries(byType).map(([t, n]) => `${t}=${n}`).join(' · '));
console.log(`  mots : ${manifest.reduce((s, m) => s + m.words, 0)} · sitemap : ${indexable.length} URLs · llms-full : ${llmsFull.length} pages`);
if (warnings.length) { console.log(`\nAvertissements (${warnings.length}) :`); warnings.forEach((w) => console.log('  ! ' + w)); }
if (errors.length) { console.log(`\nERREURS (${errors.length}) :`); errors.forEach((e) => console.log('  x ' + e)); process.exit(1); }
if (STRICT && warnings.length) process.exit(1);
console.log('\nOK : aucune erreur.');
