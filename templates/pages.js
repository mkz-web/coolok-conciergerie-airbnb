'use strict';
/*
 * Composition des pages par type : transforme le JSON de contenu d'une page en liste de blocs
 * (voir blocks.js) et en liste de schémas JSON-LD. Le générateur (build.js) rend ensuite les blocs.
 * Runtime : Node >= 14 natif. Dépendances : aucune.
 */
const schema = require('../lib/schema');
const { esc, inline, paragraphs, stripTags } = require('../lib/html');
const md = require('../lib/md');
const { btn, ic, B, creditPhoto, srcsetGuide } = require('./blocks');
const { icon } = require('./layout');
const { encartQuestions } = require('../lib/questions-assistant');

// Rythme des actions (règle de parcours de la recette livraison-web : une action au plus tous les
// 8 000 caractères de texte, attention dès 5 000). Mesuré le 25/09/2026 : les 36 pages géographiques
// tenaient 8 600 à 13 400 caractères sans lien d'action entre le héros et la bande finale, parce que
// les sections écrites pour chaque commune n'en portent pas. Le gabarit rend donc chaque bloc, compte
// son texte visible, et insère un rappel d'action (bloc midcta) avant le bloc qui ferait dépasser
// ACTION_MAX caractères. Deux compteurs : toute action (le simulateur compris) et contact direct
// seul (WhatsApp, rendez-vous, téléphone, e-mail, formulaire), chaque rappel portant les deux.
const ACTION_MAX = 4000;
const ACTION_ECART_MIN = 1200; // jamais un rappel collé à une action qui vient de passer
// Seul le téléphone de Coolok est une action (celui d'une mairie n'en est pas une) : numéro sans le signe plus, égal à org.telephoneRaw.
const RE_ACTION = /data-kind="livret"|href="(?:\/simulateur-locatif|\/contact)[#?"]|href="(?:tel:.33673937501|mailto:)|wa\.me\/|calendly\.com/g;
const RE_CONTACT = /data-kind="livret"|href="\/contact[#?"]|href="(?:tel:.33673937501|mailto:)|wa\.me\/|calendly\.com/g;

// Un tableau se lit en cartes sous 768 px (site.css) : chaque cellule y affiche son en-tête et prend
// sa propre boîte. Mesuré le 19/10/2026 à 375 px sur les 71 tableaux du site : la prose fait 1,52
// caractère par pixel, et une cellule en carte occupe l'équivalent de 53 caractères en plus de son
// texte et de son étiquette (erreur de l'estimation : 12 % au plus). Sans ce poids, le rythme ne
// voyait que le texte des tableaux et laissait s'allonger l'écart entre deux actions sur les pages
// qui en portent.
const POIDS_CELLULE = 55;
function poidsTableaux(html) {
  let n = 0;
  for (const m of html.matchAll(/<td[^>]*data-label="([^"]*)"/g)) n += m[1].length + POIDS_CELLULE;
  return n;
}
function longueurTexte(html) { return stripTags(html).length + poidsTableaux(html); }

function mesurerActions(html, re) {
  const pos = [];
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(html))) pos.push(m.index);
  if (!pos.length) return { avant: longueurTexte(html), apres: null };
  return { avant: longueurTexte(html.slice(0, pos[0])), apres: longueurTexte(html.slice(pos[pos.length - 1])) };
}

// Titres d'audit (04/12/2026) : un petit mot (à, au, en, dans, le, la, les, et) reste attaché au mot qui suit, sinon
// « à » finissait la ligne (« Faites chiffrer votre bien à / Chennevières-sur-Marne » à 768 px). Souder TOUS les espaces
// d'un lieu long empêchait la coupure naturelle et le coupait au trait d'union (« Marne- / la-Vallée » à 360 px).
const ESPACE_INSECABLE = String.fromCharCode(160);
const RE_MOT_COURT = new RegExp('(^|[ ' + ESPACE_INSECABLE + '])(à|au|aux|en|dans|le|la|les|et) ', 'g');
const souderMotsCourts = (s) => s.replace(RE_MOT_COURT, (m, a, b) => a + b + ESPACE_INSECABLE).replace(RE_MOT_COURT, (m, a, b) => a + b + ESPACE_INSECABLE);

function rappelsAction(site, page) {
  const lieu = page.inName || 'à ' + page.name;
  // Titre d'encart : un lieu court est soudé en entier, traits d'union compris (« Val- / de-Marne » se coupait à
  // 360 px) ; un lieu long garde ses traits d'union sécables, sinon il déborderait de l'encart.
  const lieuSoude = lieu.length <= 24 ? souderMotsCourts(lieu).replace(/-/g, String.fromCharCode(0x2011)) : souderMotsCourts(lieu);
  // « Posez votre question sur WhatsApp » passait sur deux lignes à 360 px une fois l'icône ajoutée (contrôle du 16/11/2026).
  const wa = { label: 'Écrivez-nous sur WhatsApp', href: site.org.whatsappUrl, style: 'ghost', icon: 'whatsapp' };
  const simu = { label: 'Demandez votre audit', href: '/simulateur-locatif', style: 'primary', icon: 'calc' };
  return [
    { title: `Combien rapporterait votre logement ${lieu} ?`, text: page.data && page.data.revenu_mensuel ? 'Décrivez votre logement en deux minutes : Thierry vous envoie sous 48 h un [audit chiffré](/simulateur-locatif) de ce qu\'il peut rapporter, sans engagement.' : 'Décrivez votre commune et votre logement en deux minutes : Thierry vous envoie un [audit chiffré](/simulateur-locatif) sous 48 h, sans engagement.', ctas: [simu, wa] },
    { title: 'Parlez de votre projet directement au fondateur', text: 'Un appel de 30 minutes, gratuit, pour poser vos questions sur la réglementation locale et votre logement.', ctas: [{ label: 'Réservez un appel de 30 min', href: site.org.calendly, style: 'primary', icon: 'calendar' }, Object.assign({}, simu, { style: 'ghost' })] },
    { title: `Une question sur la location courte durée ${lieu} ?`, text: 'Réponse directe par WhatsApp ou au téléphone, sans démarchage.', ctas: [{ label: 'Écrivez-nous sur WhatsApp', href: site.org.whatsappUrl, style: 'primary', icon: 'whatsapp' }, { label: 'Appelez le ' + site.org.telephoneDisplay, href: 'tel:' + site.org.telephoneRaw, style: 'ghost', icon: 'phone' }] },
    // Quatrième rappel : une page à grands tableaux en porte quatre à 375 px (Val-de-Marne, 19/10/2026).
    { title: `Votre audit chiffré ${lieuSoude}`, text: 'Gratuit et sans engagement, réalisé par le fondateur sous 48 h.', ctas: [simu, { label: 'Contactez-nous', href: '/contact', style: 'ghost' }] },
  ];
}

function rythmerActions(blocks, site, page, data) {
  const ctx = { site, page, pages: data.pages, data, md };
  const rappels = rappelsAction(site, page);
  // Le sommaire est décidé après coup par build.js : on compte ses titres comme s'il était affiché.
  const tocLen = 10 + (page.sections || []).reduce((s, b) => s + (b.h2 ? String(b.h2).length + 1 : 0), 0);
  let fin = blocks.length;
  for (let i = blocks.length - 1; i >= 0; i--) if (blocks[i].type === 'cta') { fin = i; break; }
  const out = [];
  let ecartTout = 0, ecartContact = 0, n = 0, parti = false, fond;
  blocks.forEach((b, i) => {
    const html = b.type === 'toc' ? '' : B[b.type](b, ctx);
    const tout = b.type === 'toc' ? { avant: tocLen, apres: null } : mesurerActions(html, RE_ACTION);
    const contact = b.type === 'toc' ? { avant: tocLen, apres: null } : mesurerActions(html, RE_CONTACT);
    const deborde = ecartTout + tout.avant > ACTION_MAX || ecartContact + contact.avant > ACTION_MAX;
    if (parti && i < fin && deborde && ecartTout >= ACTION_ECART_MIN) {
      out.push(Object.assign({ type: 'midcta', bg: fond }, rappels[n % rappels.length]));
      n++;
      ecartTout = 0;
      ecartContact = 0;
    }
    out.push(b);
    ecartTout = tout.apres === null ? ecartTout + tout.avant : tout.apres;
    ecartContact = contact.apres === null ? ecartContact + contact.avant : contact.apres;
    if (b.type === 'hero') parti = true;
    fond = b.bg;
  });
  return out;
}

function defaultCtas(site, page) {
  return [
    Object.assign({}, site.defaultCta),
    { label: 'Contactez-nous', href: '/contact', style: 'secondary' },
  ];
}

function heroFor(site, page) {
  const h = Object.assign({ type: 'hero' }, page.hero || {});
  h.h1 = h.h1 || page.h1;
  if (!h.ctas) h.ctas = defaultCtas(site, page);
  if (h.trust === undefined) h.trust = site.trustShort;
  if (!h.image && page.image) h.image = { src: page.image, alt: page.imageAlt || '', width: page.imageWidth || 960, height: page.imageHeight || 640, hd: page.imageHd, hdWidth: page.imageHdWidth, petite: page.imageWidth && Math.max(page.imageWidth, page.imageHdWidth || 0) < 900 };
  // Première question du simulateur dans le héros (24/12/2026), à la place du bouton d'audit : la case de la commune sur
  // l'accueil, le type de logement sur une page commune.
  if (page.type === 'home') h.entree = { emplacement: 'accueil', question: 'Où se trouve votre logement ?' };
  if (page.type === 'commune') h.entree = { emplacement: 'commune', commune: page.slug, question: 'Quel type de logement ?' };
  if (h.entree) h.ctas = h.ctas.filter((c) => c.href !== '/simulateur-locatif');
  return h;
}

function relatedLinks(page, data) {
  const items = [];
  const add = (p, text) => { if (p && p.url !== page.url && !items.find((x) => x.href === p.url)) items.push({ title: p.linkTitle || p.name || p.h1, href: p.url, text: text || p.linkText || '' }); };
  if (page.type === 'commune') {
    const zone = page.zone ? data.zones.find((z) => z.slug === page.zone) : null;
    const dept = data.departements.find((d) => d.code === page.dept);
    if (zone) add(zone, 'Toute la zone');
    if (dept) add(dept, 'Le département');
    const sisters = data.communes.filter((c) => c.url !== page.url && (page.zone ? c.zone === page.zone : c.dept === page.dept));
    sisters.forEach((c) => add(c, c.linkText || ''));
    if (items.length < 4) data.communes.filter((c) => c.dept === page.dept && c.url !== page.url).forEach((c) => add(c));
  } else if (page.type === 'departement') {
    data.zones.filter((z) => z.dept === page.code).forEach((z) => add(z, 'Toute la zone'));
    data.communes.filter((c) => c.dept === page.code).forEach((c) => add(c));
    add(data.pages['/conciergerie-airbnb-ile-de-france'], 'Toute la région');
    // Un département sans commune ne montrait que la carte de la région : on complète par les voisins.
    if (items.length < 4) data.departements.filter((d) => d.url !== page.url).forEach((d) => add(d, d.linkText || 'Le département'));
  } else if (page.type === 'zone') {
    data.communes.filter((c) => c.zone === page.slug).forEach((c) => add(c));
    const dept = data.departements.find((d) => d.code === page.dept);
    if (dept) add(dept, 'Le département');
  } else if (page.type === 'hub') {
    data.zones.forEach((z) => add(z, 'Zone'));
    data.departements.forEach((d) => add(d, d.linkText || ''));
  }
  return items;
}

// Questions prêtes pour l'assistant, haut dans la page : sur téléphone, son bouton flottant n'apparaît qu'après le héros.
function blocQuestions(site, page) {
  const html = encartQuestions(site, page);
  return html ? [{ type: 'html', html: `<div class="container questions-page-cadre">${html}</div>` }] : [];
}

function geoPage(site, page, data) {
  const blocks = [{ type: 'breadcrumb' }, heroFor(site, page)];
  if (page.data && page.data.revenu_mensuel && page.showData !== false) blocks.push({ type: 'datacard', intro: page.dataIntro, source: page.data.source, cta: { label: 'Demandez votre audit ' + (page.inName || 'à ' + page.name), href: '/simulateur-locatif', style: 'primary' } });
  blocks.push({ type: 'toc' });
  blocks.push(...(page.sections || []));
  if (site.livret && site.livret.pages.includes(page.url)) {
    const loi = blocks.findIndex((b) => b.type === 'callout' && /^Ce que dit la loi/.test(b.title || ''));
    if (loi < 0) throw new Error('livret demandé (site.livret.pages) sur une page sans bloc « Ce que dit la loi »');
    blocks.splice(loi + 1, 0, { type: 'livret', bg: blocks[loi].bg });
  }
  if (page.quote) blocks.push(Object.assign({ type: 'quote', bg: 'cream' }, page.quote));
  if (page.pricing !== false) blocks.push(Object.assign({ type: 'pricing', bg: 'white' }, page.pricing || {}));
  const testis = page.testimonials || (page.type === 'commune' ? { limit: 3 } : { limit: 3 });
  blocks.push(Object.assign({ type: 'testimonials', bg: 'cream' }, testis));
  if ((page.faq || []).length) blocks.push({ type: 'faq', bg: 'white', h2: page.faqTitle || `Questions fréquentes sur la location courte durée ${page.inName || 'à ' + page.name}` });
  const rel = relatedLinks(page, data);
  if (rel.length) blocks.push({ type: 'links', bg: 'cream', h2: page.relatedTitle || (page.type === 'commune' ? 'Nos conciergeries autour ' + (/^[aeiouyàâéèêîïôûh]/i.test(page.name) ? "d'" : 'de ') + page.name : page.type === 'hub' ? 'Nos zones d\'intervention' : page.type === 'departement' ? 'Nos zones d\'intervention' : 'Les communes que nous couvrons'), items: rel, cols: 3 });
  blocks.push(Object.assign({ type: 'cta', variant: 'dark' }, page.ctaBand || { h2: `Faites chiffrer votre bien ${souderMotsCourts(page.inName || 'à ' + page.name)}`, text: 'Deux minutes pour décrire votre bien, puis un audit chiffré gratuit par le fondateur sous 48 h.', ctas: [site.defaultCta, { label: 'Discutez sur WhatsApp', href: site.org.whatsappUrl, style: 'ghost-light', icon: 'whatsapp' }] }));
  blocks.push({ type: 'articles', bg: 'white', limit: 3, h2: 'Pour aller plus loin' });
  const rythmes = rythmerActions(blocks, site, page, data);
  // Posé après le calcul du rythme des rappels, qu'il ne doit pas déplacer.
  rythmes.splice(rythmes.findIndex((b) => b.type === 'hero') + 1, 0, ...blocQuestions(site, page));

  const area = page.type === 'commune'
    ? { '@type': 'City', name: page.name, containedInPlace: { '@type': 'AdministrativeArea', name: page.deptName } }
    : page.type === 'departement' ? { '@type': 'AdministrativeArea', name: page.name }
    : { '@type': 'AdministrativeArea', name: page.name };
  const schemas = [
    schema.webPage(site, page),
    schema.service(site, page, area),
    schema.breadcrumb(site, page.breadcrumb),
  ];
  if ((page.faq || []).length) schemas.push(schema.faqPage(site, page, page.faq));
  if (rel.length && page.type !== 'commune') schemas.push(schema.itemList(site, page.h1, rel.map((r) => ({ name: r.title, url: r.href, type: 'WebPage' }))));
  return { blocks: rythmes, schemas };
}

function servicePage(site, page, data) {
  const blocks = [{ type: 'breadcrumb' }, heroFor(site, page), ...blocQuestions(site, page), { type: 'toc' }, ...(page.sections || [])];
  if (page.quote) blocks.push(Object.assign({ type: 'quote', bg: 'cream' }, page.quote));
  if ((page.faq || []).length) blocks.push({ type: 'faq', bg: 'white', h2: page.faqTitle || 'Questions fréquentes' });
  if (page.ctaBand !== false) blocks.push(Object.assign({ type: 'cta', variant: 'dark' }, page.ctaBand || { h2: 'Et si votre bien travaillait pour vous ?', text: 'Deux minutes pour décrire votre bien, un audit chiffré gratuit sous 48 h par le fondateur.', ctas: [site.defaultCta, { label: 'Contactez-nous', href: '/contact', style: 'ghost-light' }] }));
  if (page.articles !== false) blocks.push({ type: 'articles', bg: 'white', limit: 3 });
  const schemas = [schema.webPage(site, page), schema.breadcrumb(site, page.breadcrumb)];
  if (page.type === 'service' || page.type === 'tarifs') schemas.push(schema.service(site, page, (site.areaServed || []).map((n) => ({ '@type': 'AdministrativeArea', name: n }))));
  if ((page.faq || []).length) schemas.push(schema.faqPage(site, page, page.faq));
  return { blocks, schemas };
}

function homePage(site, page, data) {
  // Sommaire après la barre de confiance, sauf si le contenu le place lui-même (section { "type": "toc" } : depuis le
  // 17/12/2026, l'accueil le met avant « Nos guides pour décider », pour ne rien poser entre le héros et l'audit).
  // build.js ne l'affiche qu'au-delà de 10 000 caractères.
  const sections = page.sections || [];
  const place = sections.some((s) => s.type === 'toc');
  const apres = sections.length && sections[0].type === 'trustbar' ? 1 : 0;
  const blocks = place
    ? [heroFor(site, page), ...blocQuestions(site, page), ...sections]
    : [heroFor(site, page), ...blocQuestions(site, page), ...sections.slice(0, apres), { type: 'toc' }, ...sections.slice(apres)];
  if ((page.faq || []).length) blocks.push({ type: 'faq', bg: 'white' });
  const schemas = [schema.organization(site), schema.website(site), schema.webPage(site, page)];
  if ((page.faq || []).length) schemas.push(schema.faqPage(site, page, page.faq));
  return { blocks, schemas };
}

function simulateurPage(site, page, data) {
  // Aucune sortie dans le corps (18/12/2026) : ni relance WhatsApp et téléphone sous la FAQ, ni grille de guides.
  // etapes : compteur d'étapes sans cookie (09/12/2026), comme sur la page de campagne, sans les événements Meta.
  // La première question est dans le premier écran depuis le 24/12/2026 (B.heroQuestion).
  const blocks = [{ type: 'breadcrumb' }, Object.assign(heroFor(site, page), { type: 'heroQuestion', simulateur: { etapes: true } }), ...(page.sections || [])];
  if (page.quote) blocks.push(Object.assign({ type: 'quote', bg: 'cream' }, page.quote));
  if ((page.faq || []).length) blocks.push({ type: 'faq', bg: 'white', more: false });
  const schemas = [schema.webPage(site, page, { '@type': 'WebPage' }), {
    '@type': 'WebApplication', name: page.h1, url: schema.abs(site, page.url), applicationCategory: 'FinanceApplication', operatingSystem: 'Web', isAccessibleForFree: true, provider: { '@id': site.baseUrl + '/#organization' }, description: page.description,
  }, schema.breadcrumb(site, page.breadcrumb)];
  if ((page.faq || []).length) schemas.push(schema.faqPage(site, page, page.faq));
  return { blocks, schemas };
}

// Page d'atterrissage d'une campagne publicitaire (sous-domaine dédié, noindex) : le simulateur et ses explications,
// sans fil d'Ariane ni grille de guides, pour que le visiteur reste sur l'action et que chaque demande reste attribuable.
// Mobile d'abord (mesuré à 375 × 812 le 14/10/2026 : héros de 869 px, premier champ du simulateur à 1 109 px) : héros
// resserré sans photo ni boutons, le simulateur juste dessous et compact, puis les avis Google choisis (champ avis).
// Depuis le 07/12/2026 (demande de Thierry Moraldo : rien qui distrait), aucune sortie : plus de lien de rendez-vous sous
// le formulaire, note Google en texte, FAQ sans relance WhatsApp ni téléphone, et les liens du contenu repris de la page
// d'origine (champ base) sont réduits à leur texte. build.js (controlerSorties) refuse tout lien qui resterait.
function sansLiens(v) {
  if (typeof v === 'string') return v.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1').replace(/<a\b[^>]*>([\s\S]*?)<\/a>/g, '$1');
  if (Array.isArray(v)) return v.map(sansLiens);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sansLiens(x)]));
  return v;
}
function campagnePage(site, page, data) {
  const hero = Object.assign(heroFor(site, page), { variant: 'campagne', image: null, ctas: [] });
  const blocks = [hero, { type: 'simulateur', bg: 'cream', tight: true, compact: true, preuve: true, nomFacultatif: true, suivi: 'campagne' }];
  const avis = (page.avis || []).map((n) => site.testimonials.find((t) => t.name === n)).filter(Boolean);
  if (avis.length) blocks.push({ type: 'testimonials', bg: 'white', items: avis, limit: avis.length, ratingLink: false });
  blocks.push(...sansLiens(page.sections || []));
  if (page.quote) blocks.push(Object.assign({ type: 'quote', bg: 'cream' }, sansLiens(page.quote)));
  if ((page.faq || []).length) blocks.push({ type: 'faq', bg: 'white', items: sansLiens(page.faq), more: false });
  return { blocks, schemas: [] };
}

function contactPage(site, page, data) {
  const blocks = [{ type: 'breadcrumb' }, Object.assign(heroFor(site, page), { ctas: page.hero && page.hero.ctas ? page.hero.ctas : [{ label: 'Réservez un appel de 30 min', href: site.org.calendly, style: 'primary', icon: 'calendar' }, { label: 'WhatsApp', href: site.org.whatsappUrl, style: 'secondary' }] }), { type: 'contactForm', bg: 'cream', h2: page.formTitle || 'Écrivez-nous', intro: page.formIntro }, ...blocQuestions(site, page), ...(page.sections || [])];
  if ((page.faq || []).length) blocks.push({ type: 'faq', bg: 'white' });
  const schemas = [schema.webPage(site, page, { '@type': 'ContactPage' }), schema.breadcrumb(site, page.breadcrumb)];
  if ((page.faq || []).length) schemas.push(schema.faqPage(site, page, page.faq));
  return { blocks, schemas };
}

function equipePage(site, page, data) {
  const blocks = [{ type: 'breadcrumb' }, heroFor(site, page), ...(page.sections || [])];
  if (page.quote) blocks.push(Object.assign({ type: 'quote', bg: 'cream' }, page.quote));
  blocks.push({ type: 'testimonials', bg: 'white', limit: 3 });
  if ((page.faq || []).length) blocks.push({ type: 'faq', bg: 'cream' });
  blocks.push(Object.assign({ type: 'cta', variant: 'dark' }, page.ctaBand || { h2: 'Un projet de location courte durée ?', text: 'Parlez-en directement au fondateur : appel de 30 minutes, gratuit.', ctas: [{ label: 'Réservez un appel', href: site.org.calendly, style: 'primary', icon: 'calendar' }, site.defaultCta] }));
  const schemas = [schema.webPage(site, page, { '@type': 'AboutPage' }), schema.person(site), schema.breadcrumb(site, page.breadcrumb)];
  if ((page.faq || []).length) schemas.push(schema.faqPage(site, page, page.faq));
  return { blocks, schemas };
}

function logementsPage(site, page, data) {
  const blocks = [{ type: 'breadcrumb' }, heroFor(site, page), { type: 'logements', bg: 'white', h2: page.galleryTitle || 'À chaque logement sa clientèle', intro: page.galleryIntro, limit: 12 }, ...(page.sections || [])];
  blocks.push({ type: 'testimonials', bg: 'cream', limit: 3 });
  if ((page.faq || []).length) blocks.push({ type: 'faq', bg: 'white' });
  blocks.push(Object.assign({ type: 'cta', variant: 'dark' }, page.ctaBand || { h2: 'Votre logement pourrait figurer ici', text: 'Un audit chiffré gratuit de votre logement sous 48 h.', ctas: [site.defaultCta, { label: 'Contactez-nous', href: '/contact', style: 'ghost-light' }] }));
  const schemas = [schema.webPage(site, page, { '@type': 'CollectionPage' }), schema.breadcrumb(site, page.breadcrumb)];
  if ((page.faq || []).length) schemas.push(schema.faqPage(site, page, page.faq));
  return { blocks, schemas };
}

function blogIndexPage(site, page, data) {
  const arts = data.articles;
  const cats = {};
  arts.forEach((a) => { (cats[a.category || 'Guides'] = cats[a.category || 'Guides'] || []).push(a); });
  const blocks = [{ type: 'breadcrumb' }, Object.assign(heroFor(site, page), { image: null, trust: null })];
  blocks.push(...(page.sections || []));
  for (const cat of Object.keys(cats)) {
    blocks.push({ type: 'html', html: `<section class="section articles bg-white"><div class="container"><h2 class="section-title is-left" id="${esc(cat.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}">${esc(cat)}</h2><div class="grid grid-3 article-grid">${cats[cat].map((a) => `<article class="article-card"><a href="${esc(a.url)}"><img src="${esc(a.image)}"${srcsetGuide(a)} alt="${esc(a.imageAlt || '')}" width="640" height="400" loading="lazy"><h3>${esc(a.h1)}</h3><p>${esc(a.excerpt || a.description)}</p><span class="card-meta">${esc(a.dateLabel)} · ${a.readingTime} min de lecture</span></a></article>`).join('')}</div></div></section>` });
  }
  blocks.push(Object.assign({ type: 'cta', variant: 'dark' }, page.ctaBand || { h2: 'Des questions sur votre projet ?', text: 'Le fondateur vous répond, chiffres en main.', ctas: [site.defaultCta, { label: 'Contactez-nous', href: '/contact', style: 'ghost-light' }] }));
  const schemas = [schema.webPage(site, page, { '@type': 'CollectionPage', mainEntity: schema.itemList(site, page.h1, arts.map((a) => ({ name: a.h1, url: a.url, type: 'Article', date: a.datePublished, image: a.image, description: a.description }))) }), schema.person(site), schema.editeur(site), schema.breadcrumb(site, page.breadcrumb)];
  return { blocks, schemas };
}

// Entre les boutons du héros d'un guide et le début de son corps, à 375 px : image et marges (348 px,
// 155 sans image), résumé « L'essentiel » (60 px plus 0,85 px par caractère) et sommaire (140 px plus
// 0,95 px par caractère), mesurés le 19/10/2026 sur les 10 guides, soit 1 556 à 2 400 px que le
// compteur ignorait : le premier rappel du corps arrivait à plus de 5 000 px de ces boutons sur trois
// guides. Converti en caractères de prose (1,52 par pixel), c'est le point de départ du compteur.
const DENSITE_PROSE = 1.52;
// Barre « Résumer avec l'IA » posée au-dessus de « L'essentiel » : 162 px et 20 px de marge à 375 px, mesurés
// le 16/12/2026 avec ses cinq puces (libellé sur une ligne, puces sur deux rangées).
const BARRE_IA_PX = 182;
function departArticle(page, tldr) {
  const titres = [...String(page.bodyHtml || '').matchAll(/<h2 [^>]*>([\s\S]*?)<\/h2>/g)].map((m) => stripTags(m[1]));
  const sommaire = titres.length >= 3 ? 140 + 0.95 * titres.reduce((s, t) => s + t.length, 0) : 0;
  const px = (page.image ? 348 : 155) + BARRE_IA_PX + (tldr ? 60 + 0.85 * stripTags(tldr).length : 0) + sommaire;
  return Math.round(px * DENSITE_PROSE);
}

// Barre « Résumer avec l'IA » des articles, la même que sur TrouveTonAppart et MKZ (skill barre-resume-ia) :
// chaque puce ouvre l'assistant avec une invite qui contient l'URL canonique de la page, l'assistant va la lire.
// Aucun de ces liens n'est documenté par son éditeur : re-mesurer chaque puce en cliquant depuis une page servie,
// dans un navigateur connecté, avant tout déploiement qui les touche et dès qu'une puce semble morte.
// ChatGPT exige « q » seul (hints=search emporte l'invite) ET noreferrer (avec un referrer tiers il refuse
// d'envoyer) ; les autres sont mesurés verts sans noreferrer, d'où le rel réglé par assistant.
// Google AI et Grok ajoutés le 16/12/2026 (décision de Mickaël) : « Google AI » ouvre le Mode IA de Google (udm=50),
// qui demande une confirmation avant de répondre ; Grok sans compte demande parfois une inscription.
// Pas de Gemini : gemini.google.com ne prend aucune invite par URL, et une puce porte le nom du service où elle mène.
// Pas de Mistral depuis le 01/11/2026 (décision de Mickaël, sur les trois sites) : chat.mistral.ai renvoie vers sa
// page de connexion dès qu'une invite arrive par l'URL, mesuré dans deux navigateurs, et rien ne garantit que
// l'invite revienne après connexion.
// La barre est du chrome, pas du contenu : build.js la retire du texte des fichiers llms et de l'index de l'assistant.
// Action propre à chaque famille de guides (05/12/2026) : jusque-là, tous les boutons des articles disaient
// « Demandez votre audit ». Chaque famille met en avant le point qui distingue Coolok pour ce lecteur : la règle de la commune
// vérifiée pendant l'audit (accueil : « la réglementation de votre commune » ; /services : logements refusés quand la
// règle ne permet pas de les exploiter), le chiffrage du bien, un audit à poser à côté des autres devis. Tous mènent
// au simulateur, comme avant. La clé part dans l'événement GA4 cta_article (site.js).
// Une catégorie absente de la table garde l'action par défaut (les textes d'avant ce lot).
// Trois formulations par famille : l'encart du corps, celui de fin et la colonne de côté ne disent jamais la même
// chose mot pour mot (un encart identique deux fois dans la page est un bloc répété, vu au contrôle du 05/12/2026).
const ACTIONS_ARTICLE = {
  'Réglementation': {
    cle: 'reglementation', label: 'Faites vérifier votre commune',
    corps: ['Votre commune autorise-t-elle votre projet ?', 'Pendant l\'audit gratuit, le fondateur vérifie la règle de votre commune et vous dit, avant toute signature, si votre logement peut être loué.'],
    fin: ['Avant d\'investir, la règle de votre commune', 'Décrivez votre logement en deux minutes : le fondateur vous rappelle sous 48 h avec la règle qui s\'applique chez vous et ce qu\'il faut préparer.'],
    cote: ['Et dans votre commune ?', 'La règle vérifiée pendant un audit gratuit, sous 48 h.'],
    // La colonne de côté fait 258 px à 1 280 px : le libellé complet y passait sur deux lignes (CMP-09, 05/12/2026).
    labelCote: 'Faites-la vérifier',
    // Le titre du bandeau sombre du bas suit la famille : « Faites chiffrer votre propre bien » contredisait le
    // bouton du haut des guides de règles (lecture des captures en production, 05/12/2026).
    bandeau: 'La règle de votre commune, vérifiée avant de signer',
  },
  'Rentabilité et investissement': {
    cle: 'rentabilite', label: 'Faites chiffrer votre bien',
    corps: ['Combien rapporterait votre bien ?', 'Décrivez votre bien en deux minutes : le fondateur vous envoie un audit chiffré sous 48 h, gratuit.'],
    fin: ['Vous avez un bien en tête ?', 'Le fondateur, investisseur immobilier depuis plus de dix ans, chiffre votre logement réel sous 48 h, gratuitement.'],
    cote: ['Combien rapporte votre bien ?', 'Un audit chiffré de votre logement réel, sous 48 h.'],
    // Avec l'icône, « Faites chiffrer votre bien » passait sur deux lignes dans la colonne de côté (CMP-09, 05/12/2026).
    labelCote: 'Faites-le chiffrer',
    bandeau: 'Faites chiffrer votre propre bien',
  },
  'Tarifs et contrat': {
    cle: 'tarifs', label: 'Comparez avec notre audit',
    corps: ['Un devis de conciergerie à comparer ?', 'Décrivez votre bien : le fondateur vous rappelle sous 48 h avec un audit chiffré gratuit, à poser à côté de vos autres devis.'],
    fin: ['Comparez sur pièces', '20 % HT des revenus encaissés, après frais des plateformes : demandez notre audit chiffré et posez-le à côté des autres devis.'],
    cote: ['Un devis à comparer ?', 'Notre audit chiffré gratuit, sous 48 h, à poser à côté des autres.'],
    labelCote: 'Comparez-le',
    bandeau: 'Un audit chiffré à poser à côté de vos devis',
  },
};
const ACTION_ARTICLE_DEFAUT = {
  cle: 'autre', label: 'Demandez votre audit',
  corps: ['Combien rapporterait votre bien ?', 'Décrivez votre bien en deux minutes : le fondateur vous envoie un audit chiffré sous 48 h.'],
  fin: ['Vous avez un bien en tête ?', 'Décrivez votre bien en deux minutes : le fondateur vous envoie un audit chiffré sous 48 h, gratuit.'],
  cote: ['Combien rapporte votre bien ?', 'Un audit chiffré de votre logement, sous 48 h.'],
  bandeau: 'Faites chiffrer votre propre bien',
};
// Un guide dont la règle n'est pas d'abord communale garde sa famille (même clé GA4) mais pas la formule « votre
// commune » : le DPE relève surtout de la loi nationale (remarque de la lecture des captures, 05/12/2026).
const ACTIONS_PAR_GUIDE = {
  // Rangé dans « Conciergerie » (18/12/2026), ce guide s'adresse à un lecteur qui compare : il garde les boutons et la
  // clé de mesure de la famille « Tarifs et contrat ».
  '/blog/co-hote-airbnb': ACTIONS_ARTICLE['Tarifs et contrat'],
  '/blog/dpe-airbnb': {
    label: 'Faites vérifier votre bien',
    corps: ['Votre DPE permet-il de louer ?', "Pendant l'audit gratuit, le fondateur regarde le DPE de votre logement et vous dit, avant toute signature, s'il peut être loué en meublé de tourisme."],
    fin: ["Avant d'investir, le DPE du logement", "Décrivez votre logement en deux minutes : le fondateur vous rappelle sous 48 h avec ce que son DPE permet et ce qu'il faut préparer."],
    cote: ['Et votre logement ?', 'Son DPE vérifié pendant un audit gratuit, sous 48 h.'],
    labelCote: 'Faites-le vérifier',
    bandeau: 'Le DPE de votre bien, vérifié avant de signer',
  },
};
// Les deux derniers mots d'un titre d'encart restent ensemble, et un petit mot reste attaché au suivant : à 360 px,
// « projet ? » finissait seul sur sa ligne et « à » terminait une ligne (lecture des captures, 05/12/2026).
// La ponctuation finale se détache d'abord : une seule expression gourmande soudait le seul « ? » (« projet ? » restait
// seul à 360 px, lecture des captures de la passe apres3).
function souderTitre(t) {
  const m = souderMotsCourts(t).match(/^(.*?)(?: ([?!:;]))?$/);
  // Un dernier groupe déjà soudé (« à comparer ») ne s'attache pas en plus au mot d'avant : « conciergerie à comparer »
  // d'un bloc laissait « Un devis de » seul sur sa ligne à 360 px (passe apres4).
  const dernier = m[1].slice(m[1].lastIndexOf(' ') + 1);
  const base = dernier.indexOf(ESPACE_INSECABLE) >= 0 ? m[1] : m[1].replace(/ (?=[^ ]*$)/, ESPACE_INSECABLE);
  return base + (m[2] ? ESPACE_INSECABLE + m[2] : '');
}
function actionArticle(page) {
  const a = Object.assign({}, ACTIONS_ARTICLE[page.category] || ACTION_ARTICLE_DEFAUT, ACTIONS_PAR_GUIDE[page.url] || {});
  return Object.assign({}, a, { corps: [souderTitre(a.corps[0]), a.corps[1]], fin: [souderTitre(a.fin[0]), a.fin[1]], cote: [souderTitre(a.cote[0]), a.cote[1]], bandeau: souderTitre(a.bandeau) });
}

const ASSISTANTS_IA = [
  ['Claude', 'claude', (q) => `https://claude.ai/new?q=${q}`],
  ['ChatGPT', 'chatgpt', (q) => `https://chatgpt.com/?q=${q}`, 'noopener noreferrer nofollow'],
  ['Perplexity', 'perplexity', (q) => `https://www.perplexity.ai/search?q=${q}`],
  ['Google AI', 'google', (q) => `https://www.google.com/search?udm=50&q=${q}`],
  ['Grok', 'grok', (q) => `https://grok.com/?q=${q}`],
];
function barreIa(site, page) {
  const url = schema.abs(site, page.canonical || page.url);
  const q = encodeURIComponent(`Lis ${url} et fais-m'en un résumé clair : qui est concerné, les chiffres clés et les démarches à suivre. Puis réponds à mes questions dessus.`);
  const puces = ASSISTANTS_IA.map(([nom, cle, href, rel]) => `<a class="chip-ia" data-resume-ia="${cle}" href="${esc(href(q))}" target="_blank" rel="${rel || 'noopener nofollow'}" aria-label="Résumer avec ${nom} (nouvel onglet)">${nom}</a>`).join('');
  return `<div class="barre-ia" role="group" aria-label="Résumer cette page avec une intelligence artificielle"><span class="barre-ia-titre">Pressé&nbsp;? Faites-le lire à votre assistant IA&nbsp;:</span>${puces}</div>`;
}

function insertMidCtas(html, site, page, depart) {
  // insère un encart d'action avant un <h2> dès que 6 500 caractères de texte se sont écoulés depuis la dernière action
  const parts = html.split(/(?=<h2 |<h3 |<h4 |<p>|<ul>|<ol>|<blockquote>|<div class="table-wrap">)/);
  let acc = depart || 0;
  const out = [];
  const action = actionArticle(page);
  const ctas = page.midCtas || [
    // Tout bouton d'audit des guides porte l'icône du bouton du haut (bloc-notes coché, posée le 04/12/2026).
    // Le premier encart pose la première question du simulateur (24/12/2026) ; les autres gardent un bouton.
    { title: action.corps[0], text: action.corps[1], label: action.label, href: '/simulateur-locatif', suivi: `${action.cle}:corps`, icon: 'calc', entree: true },
    { title: 'Une question sur votre situation ?', text: 'Réponse directe, sans démarchage.', label: 'Écrivez-nous sur WhatsApp', href: site.org.whatsappUrl },
    // Troisième et quatrième rappels, repris des pages géographiques : un guide long en porte
    // jusqu'à quatre à 375 px, et deux encarts identiques dans une page sont un bloc répété.
    { title: 'Parlez de votre projet directement au fondateur', text: 'Un appel de 30 minutes, gratuit, pour poser vos questions sur la réglementation locale et votre logement.', label: 'Réservez un appel de 30 min', href: site.org.calendly },
    { title: 'Une question sur la location courte durée ?', text: 'Réponse directe au téléphone, sans démarchage.', label: 'Appelez le ' + site.org.telephoneDisplay, href: 'tel:' + site.org.telephoneRaw },
    { title: 'Tarif tout compris, 20 % HT', text: 'Ce qui est inclus, ce qui ne l\'est jamais, et comment comparer.', label: 'Consultez nos tarifs', href: '/tarifs' },
  ];
  // Seuls les encarts qui mènent à une action (simulateur, contact, téléphone, e-mail, WhatsApp,
  // rendez-vous) servent le rythme : « Voir nos tarifs » ne remet pas à zéro le compteur de la
  // recette, et un troisième rappel dans un guide faisait échouer le build (8 926 caractères sans
  // action, 19/10/2026). Il n'était jamais apparu dans les 10 guides.
  const rotation = ctas.filter((c) => new RegExp(RE_ACTION.source).test(`href="${esc(c.href)}"`));
  // Un titre ne se sépare jamais de ce qui le suit : un rappel posé entre un H2 et son premier H3
  // coupait la lecture (même jour, guide rentabilité).
  const unites = [];
  for (const p of parts) {
    const prec = unites[unites.length - 1];
    if (prec !== undefined && /^<h[2-4] /.test(prec) && /<\/h[2-4]>\s*$/.test(prec)) unites[unites.length - 1] = prec + p;
    // Ni entre un tableau et le paragraphe qui le suit, sa légende (« Calcul Coolok… ») : un rappel
    // s'y glissait dans le guide de la commission Airbnb (lecture du 15/11/2026).
    else if (prec !== undefined && /^<div class="table-wrap">/.test(prec) && /^<p>/.test(p)) unites[unites.length - 1] = prec + p;
    else unites.push(p);
  }
  let k = 0;
  for (const p of unites) {
    const len = longueurTexte(p);
    if (acc > 0 && ((acc + len > 3800 && /^<h[23] /.test(p)) || acc > 4800)) {
      const liste = rotation.length ? rotation : ctas;
      const c = liste[k % liste.length]; k++;
      if (c.entree && k === 1) out.push(`<aside class="mid-cta mid-cta-entree"><div><strong>${inline(c.title)}</strong><p>${inline(c.text)}</p></div>${B.entreeSimulateur({ emplacement: 'guide', question: 'Où se trouve votre logement ?', suivi: c.suivi }, { site, page })}</aside>`);
      else out.push(`<aside class="mid-cta"><div><strong>${inline(c.title)}</strong><p>${inline(c.text)}</p></div>${btn({ label: c.label, href: c.href, style: 'primary', suivi: c.suivi, icon: c.icon }, 'btn-sm')}</aside>`);
      acc = 0;
    }
    out.push(p);
    acc += len;
  }
  return out.join('');
}

function articlePage(site, page, data) {
  const body = page.bodyHtml;
  const f = site.founder;
  const action = actionArticle(page);
  const versAudit = (emplacement, style) => ({ label: action.label, href: '/simulateur-locatif', style: style || 'primary', suivi: `${action.cle}:${emplacement}`, icon: 'calc' });
  // La date de mise à jour passe en premier : Google affichait la date de publication en résultat
  // (« 11 nov. 2025 » pour un guide mis à jour le 20/10/2026, mesuré le 25/10/2026).
  const temps = (iso, label) => `<time datetime="${esc(String(iso).slice(0, 10))}">${esc(label)}</time>`;
  const majour = page.dateModified && page.dateModified !== page.datePublished;
  const dates = majour ? `Mis à jour le ${temps(page.dateModified, page.dateModifiedLabel)} · Publié le ${temps(page.datePublished, page.dateLabel)}` : `Publié le ${temps(page.datePublished, page.dateLabel)}`;
  const byline = `<p class="byline">Par <a href="/qui-sommes-nous">${esc(f.name)}</a>, ${esc(f.jobTitle)} · ${dates} · ${page.readingTime} min de lecture</p>`;
  // Les items viennent déjà rendus par le Markdown (build.js) : les repasser dans inline() les
  // ré-échappait, et « <strong> » s'affichait en toutes lettres au lecteur (mesuré le 03/09/2026).
  const tldr = page.tldr && page.tldr.length ? `<div class="tldr"><p class="tldr-title">L'essentiel</p><ul>${page.tldr.map((t) => `<li>${ic('check')}${t}</li>`).join('')}</ul></div>` : '';
  const blocks = [{ type: 'breadcrumb' }, { type: 'html', html: `<header class="article-hero"><div class="container"><div class="article-hero-text"><p class="eyebrow">${esc(page.category || 'Guide')}</p><h1>${inline(page.h1)}</h1>${page.chapo ? `<p class="lead">${inline(page.chapo)}</p>` : ''}${byline}<p class="cta-row article-cta">${btn(Object.assign(versAudit('haut'), { icon: 'calc' }), 'btn-sm')}${btn({ label: 'Une question ? WhatsApp', href: site.org.whatsappUrl, style: 'ghost', icon: 'whatsapp' }, 'btn-sm')}</p></div>${page.image ? `<figure class="article-hero-media${page.imagePetite && page.imagePetite.largeur < 1061 ? ' image-juste' : ''}"><img src="${esc(page.image)}" alt="${esc(page.imageAlt || '')}" width="${page.imageWidth || 1200}" height="${page.imageHeight || 700}" fetchpriority="high">${creditPhoto(page.image, { data }) ? `<figcaption>${creditPhoto(page.image, { data })}</figcaption>` : ''}</figure>` : ''}</div></header>` }, { type: 'html', html: `<div class="container article-layout"><div class="prose article-body">${encartQuestions(site, page)}${barreIa(site, page)}${tldr}` }, { type: 'toc', inline: true }, { type: 'html', html: insertMidCtas(body, site, page, departArticle(page, tldr)) }];
  if (page.tribune) blocks.push({ type: 'html', html: `<figure class="founder-quote in-article"><img src="${esc(f.image)}" alt="${esc(f.name)}" width="120" height="120" loading="lazy"><blockquote>${ic('quote', 'ic-quote')}<p class="quote-title">${esc(page.tribuneTitle || 'Le mot de Thierry')}</p>${paragraphs(page.tribune)}</blockquote><figcaption><strong>${esc(f.name)}</strong>, ${esc(f.jobTitle)}</figcaption></figure>` });
  blocks.push({ type: 'html', html: `<aside class="mid-cta"><div><strong>${inline(action.fin[0])}</strong><p>${inline(action.fin[1])}</p></div>${btn(versAudit('fin'), 'btn-sm')}</aside>` });
  if ((page.faq || []).length) blocks.push({ type: 'html', html: `<section class="faq in-article"><h2 id="questions-frequentes">${esc(page.faqTitle || 'Questions fréquentes')}</h2><div class="faq-list">${page.faq.map((q) => `<details class="faq-item"><summary><h3>${inline(q.q)}</h3>${icon('chevron')}</summary><div class="faq-answer">${md.render(q.a).html}</div></details>`).join('')}</div><p class="faq-more"><span class="faq-more-question">Une question qui n'est pas dans la liste ?</span> <a href="${esc(site.org.whatsappUrl)}" rel="noopener" target="_blank">Posez-la sur WhatsApp</a> ou <a href="tel:${esc(site.org.telephoneRaw)}">appelez le ${esc(site.org.telephoneDisplay)}</a>.</p></section>` });
  if ((page.sources || []).length) blocks.push({ type: 'html', html: `<section class="sources"><h2 id="sources">Sources</h2><ul>${page.sources.map((s) => `<li>${s.href ? `<a href="${esc(s.href)}" rel="noopener nofollow" target="_blank">${esc(s.label)}</a>` : esc(s.label)}${s.date ? `${/^[.,;:]/.test(s.date) ? '' : /^\(/.test(s.date) ? ' ' : ', '}${esc(s.date)}` : ''}</li>`).join('')}</ul></section>` });
  blocks.push({ type: 'html', html: `<aside class="author-box"><img src="${esc(f.image)}" alt="${esc(f.name)}" width="96" height="96" loading="lazy"><div><p class="author-name">${esc(f.name)}</p><p>${esc(f.bio)}</p><p><a href="/qui-sommes-nous">Découvrez Coolok</a> · <a href="/simulateur-locatif" data-cta="${esc(action.cle)}:auteur">Demandez votre audit</a></p></div></aside></div><aside class="article-side"><div class="side-card"><p class="side-title">${inline(action.cote[0])}</p><p>${inline(action.cote[1])}</p>${btn(Object.assign(versAudit('cote'), action.labelCote ? { label: action.labelCote } : {}))}<p class="side-alt"><a href="${esc(site.org.whatsappUrl)}" rel="noopener" target="_blank">Une question ? WhatsApp</a></p></div>${page.related && page.related.length ? `<div class="side-card side-links"><p class="side-title">À lire aussi</p><ul>${page.related.map((r) => `<li><a href="${esc(r.url)}">${esc(r.h1)}</a></li>`).join('')}</ul></div>` : ''}</aside></div>` });
  // Les guides déjà proposés dans « À lire aussi » ne reviennent pas dans la grille : le même titre
  // listé deux fois dans une page est un bloc répété (blog/conciergerie-courte-duree, 25/09/2026).
  blocks.push({ type: 'articles', bg: 'cream', limit: 3, h2: 'Les guides à lire avant de décider', exclude: (page.related || []).map((r) => r.url) });
  blocks.push(Object.assign({ type: 'cta', variant: 'dark' }, page.ctaBand || { h2: action.bandeau, text: 'Deux minutes pour décrire votre bien, un audit chiffré gratuit par le fondateur sous 48 h.', ctas: [Object.assign({}, site.defaultCta, { suivi: `${action.cle}:bandeau` }), { label: 'Contactez-nous', href: '/contact', style: 'ghost-light' }] }));
  // La page, le site, le fondateur et l'éditeur voyagent avec l'article : un @id cité doit se lire dans la page.
  const schemas = [schema.webPage(site, page), schema.article(site, page), schema.person(site), schema.editeur(site), schema.website(site), schema.breadcrumb(site, page.breadcrumb)];
  if ((page.faq || []).length) schemas.push(schema.faqPage(site, page, page.faq));
  return { blocks, schemas };
}

function legalPage(site, page, data) {
  const blocks = [{ type: 'breadcrumb' }, Object.assign(heroFor(site, page), { image: null, trust: null, ctas: [] }), { type: 'toc' }, ...(page.sections || [])];
  return { blocks, schemas: [schema.webPage(site, page), schema.breadcrumb(site, page.breadcrumb)] };
}

function merciPage(site, page, data) {
  const blocks = [{ type: 'html', html: `<section class="section merci"><div class="container narrow"><h1>${inline(page.h1)}</h1>${paragraphs(page.text)}<ul class="check-list">${(page.next || []).map((n) => `<li>${ic('check')}${inline(n)}</li>`).join('')}</ul><div class="cta-row">${(page.ctas || []).map((c) => btn(c)).join('')}</div>${page.misesAJour ? `<h2>${inline(page.misesAJour.h2)}</h2><p>${inline(page.misesAJour.intro)}</p><ul>${page.misesAJour.items.map((n) => `<li>${inline(n)}</li>`).join('')}</ul>${page.misesAJour.cta ? `<div class="cta-row">${btn(page.misesAJour.cta)}</div>` : ''}` : ''}</div></section>` }];
  // Page merci de campagne (articles: false) : l'appel avec le fondateur plutôt que des guides qui font quitter la page.
  // Sur téléphone et tablette, les guides tombent dans le premier écran : leurs trois images se chargent tout de suite
  // (contrôle IMG-06, une image à 360 px et la deuxième à 768 px).
  if (page.articles !== false) blocks.push({ type: 'articles', bg: 'cream', limit: 3, h2: page.articlesTitle || 'En attendant notre réponse', imagesImmediates: true });
  return { blocks, schemas: [schema.webPage(site, page)] };
}

function notFoundPage(site, page, data) {
  const blocks = [{ type: 'html', html: `<section class="section merci"><div class="container narrow"><h1>${inline(page.h1)}</h1>${paragraphs(page.text)}<div class="cta-row">${(page.ctas || []).map((c) => btn(c)).join('')}</div></div></section>` }, { type: 'links', bg: 'cream', h2: 'Les pages les plus consultées', items: page.links || [], cols: 3 }];
  return { blocks, schemas: [] };
}

function sitemapPage(site, page, data) {
  const groups = page.groups || [];
  const blocks = [{ type: 'breadcrumb' }, Object.assign(heroFor(site, page), { image: null, trust: null, ctas: [] })];
  for (const g of groups) blocks.push({ type: 'links', bg: g.bg || 'white', h2: g.title, items: g.items, cols: 3 });
  return { blocks, schemas: [schema.webPage(site, page), schema.breadcrumb(site, page.breadcrumb)] };
}

const COMPOSERS = {
  home: homePage,
  service: servicePage,
  tarifs: servicePage,
  simulateur: simulateurPage,
  campagne: campagnePage,
  contact: contactPage,
  equipe: equipePage,
  logements: logementsPage,
  hub: geoPage,
  zone: geoPage,
  departement: geoPage,
  commune: geoPage,
  'blog-index': blogIndexPage,
  article: articlePage,
  legal: legalPage,
  merci: merciPage,
  '404': notFoundPage,
  sitemap: sitemapPage,
  generic: servicePage,
};

function compose(site, page, data) {
  const fn = COMPOSERS[page.type];
  if (!fn) throw new Error(`Type de page inconnu « ${page.type} » (${page.url})`);
  return fn(site, page, data);
}

module.exports = { compose, relatedLinks };
