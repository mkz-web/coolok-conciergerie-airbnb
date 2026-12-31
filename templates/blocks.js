'use strict';
/*
 * Bibliothèque de blocs (sections) du site Coolok.
 * Chaque bloc : fonction (block, ctx) -> HTML. ctx = { site, page, pages, data, md }.
 * Runtime : Node >= 14 natif. Dépendances : aucune.
 */
const { esc, inline, paragraphs, slugify, nf, typo } = require('../lib/html');
const md = require('../lib/md');
const { icon } = require('./layout');

const ICONS = {
  // Même tracé que l'icône WhatsApp du gabarit (layout.js) : le bouton « Écrivez-nous sur WhatsApp » des rappels
  // n'avait pas d'icône à côté de « Appelez le … », qui en a une (lecture du 16/11/2026).
  whatsapp: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 12 12 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2s.2-1.1.2-1.2c-.1-.1-.3-.2-.5-.3z"/></svg>',
  key:'<svg viewBox="0 0 24 24"><path d="M14 2a6 6 0 0 0-5.7 7.9L2 16.2V22h5.8l1-1v-2h2v-2h2l1.6-1.6A6 6 0 1 0 14 2zm2 6a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"/></svg>',
  clean: '<svg viewBox="0 0 24 24"><path d="M15 2 9 8l1.5 1.5-7 7A2 2 0 0 0 5 20h1.5a2 2 0 0 0 1.4-.6l7-7L16.4 14l6-6-1.4-1.4-1.3 1.3-4.6-4.6L16.4 2z"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M3 20h18v2H3zM5 10h3v8H5zm5-6h3v14h-3zm5 4h3v10h-3z"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3zm-1.5 14-3.5-3.5 1.4-1.4 2.1 2.1 5.1-5.1 1.4 1.4-6.5 6.5z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 11h-2V6h2v5.6l3.5 2-1 1.7L13 13z"/></svg>',
  euro: '<svg viewBox="0 0 24 24"><path d="M15 4a8 8 0 0 0-7.4 5H5v2h2.1a8 8 0 0 0 0 2H5v2h2.6A8 8 0 0 0 15 20c1.6 0 3-.4 4.3-1.2l-1-1.7A6 6 0 0 1 10 15h6v-2H9.6a6 6 0 0 1 0-2H16V9H10a6 6 0 0 1 8.3-2.1l1-1.7A8 8 0 0 0 15 4z"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="m12 3 9 8h-3v9h-4v-6h-4v6H6v-9H3z"/></svg>',
  map: '<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1L6.6 10.8z"/></svg>',
  calendar: '<svg viewBox="0 0 24 24"><path d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V2zm12 8H5v9h14v-9z"/></svg>',
  doc: '<svg viewBox="0 0 24 24"><path d="M6 2h8l6 6v14H6zm7 1.5V9h5.5zM8 12h8v2H8zm0 4h8v2H8z"/></svg>',
  calc: '<svg viewBox="0 0 24 24"><path d="M9 2h6a1 1 0 0 1 1 1v1h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2V3a1 1 0 0 1 1-1zm1 2v2h4V4h-4zM6 6v14h12V6h-2v1a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V6H6zm9.3 4.3 1.4 1.4-5.2 5.2-3.2-3.2 1.4-1.4 1.8 1.8 3.8-3.8z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m9.5 16.2-3.7-3.7-1.4 1.4 5.1 5.1L20.6 8l-1.4-1.4z"/></svg>',
  camera: '<svg viewBox="0 0 24 24"><path d="M9 3 7.2 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9zm3 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>',
  users: '<svg viewBox="0 0 24 24"><path d="M16 11a4 4 0 1 0-4-4 4 4 0 0 0 4 4zM8 12a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm8 1c-2.7 0-8 1.3-8 4v3h16v-3c0-2.7-5.3-4-8-4zM8 13c-.4 0-.8 0-1.2.1C7.6 14 8 15.2 8 16.5V20H0v-2.5C0 14.8 5.3 13 8 13z"/></svg>',
  train: '<svg viewBox="0 0 24 24"><path d="M12 2C8 2 4 2.5 4 6v9.5A3.5 3.5 0 0 0 7.5 19L6 20.5V21h12v-.5L16.5 19a3.5 3.5 0 0 0 3.5-3.5V6c0-3.5-4-4-8-4zM7.5 17a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3.5-7H6V6h5v4zm5.5 7a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm1.5-7h-5V6h5v4z"/></svg>',
  law: '<svg viewBox="0 0 24 24"><path d="M12 3 2 8l1 2 1.5-.8L2 15c0 1.7 2 3 4 3s4-1.3 4-3L7.5 9.2 11 7.4V19H6v2h12v-2h-5V7.4l3.5 1.8L14 15c0 1.7 2 3 4 3s4-1.3 4-3l-2.5-5.8L21 10l1-2z"/></svg>',
  bed: '<svg viewBox="0 0 24 24"><path d="M2 5h2v8h8V7h6a4 4 0 0 1 4 4v8h-2v-3H4v3H2zm4 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/></svg>',
  wallet: '<svg viewBox="0 0 24 24"><path d="M20 7H4a1 1 0 0 1 0-2h15V3H4a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h16a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1zm-3 8a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>',
  target: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm0-13a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm0-4a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/></svg>',
  info: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2zm0-8h-2V7h2z"/></svg>',
  warning: '<svg viewBox="0 0 24 24"><path d="M12 2 1 21h22zm1 15h-2v-2h2zm0-4h-2V9h2z"/></svg>',
  quote: '<svg viewBox="0 0 24 24"><path d="M6 17h3l2-4V7H5v6h3zm8 0h3l2-4V7h-6v6h3z"/></svg>',
};

function ic(name, cls) {
  return `<span class="ic${cls ? ' ' + cls : ''}" aria-hidden="true">${ICONS[name] || ICONS.check}</span>`;
}

function heading(block, level, cls) {
  const text = block['h' + level] || block.h2 || block.title;
  if (!text) return '';
  const id = block.id || slugify(text);
  return `<h${level} id="${esc(id)}"${cls ? ` class="${cls}"` : ''}>${inline(text)}</h${level}>`;
}

function btn(c, cls) {
  if (!c) return '';
  const style = c.style || 'primary';
  const ext = /^https?:/.test(c.href || '');
  // c.suivi : « type:emplacement » d'un bouton d'article, lu par site.js pour l'événement GA4 cta_article.
  return `<a class="btn btn-${esc(style)}${cls ? ' ' + cls : ''}" href="${esc(c.href)}"${ext ? ' rel="noopener" target="_blank"' : ''}${c.suivi ? ` data-cta="${esc(c.suivi)}"` : ''}>${c.icon ? ic(c.icon) : ''}<span>${esc(c.label).replace(/^(Demandez votre audit)( (?:à|au|en|dans) .+)$/, '$1<span class="btn-lieu">$2</span>')}</span></a>`;
}

function sectionOpen(block, cls) {
  const bg = block.bg ? ` bg-${block.bg}` : '';
  const id = block.anchor ? ` id="${esc(block.anchor)}"` : '';
  return `<section class="section ${cls}${bg}${block.tight ? ' tight' : ''}"${id}><div class="container">`;
}
const sectionClose = '</div></section>';

// Crédit d'une photo sous licence libre (registre content/credits-photos.json, écrit par le skill
// photos-libres). La licence CC BY et CC BY-SA exige l'auteur, la licence et un lien vers l'œuvre :
// on les affiche au plus près de la photo, et build.js refuse une photo du registre sans son crédit.
// Les licences CC gardent leur nom international ; le domaine public se dit en français.
const libelleLicence = (l) => String(l || '').replace(/^Public domain$/i, 'Domaine public');

function creditPhoto(src, ctx) {
  const c = ctx && ctx.data && ctx.data.credits && ctx.data.credits[src];
  if (!c) return '';
  return `<span class="credit-photo" data-credit="${esc(src)}">Photo&nbsp;: <a href="${esc(c.source)}" rel="noopener nofollow" target="_blank">${esc(c.auteur)}</a>, <a href="${esc(c.licenceUrl)}" rel="license noopener nofollow" target="_blank">${esc(libelleLicence(c.licence))}</a>, via ${esc(c.plateforme)}</span>`;
}

// Variante haute définition d'une photo du registre (champ varianteHd, 12/11/2026) : le navigateur ne la charge que
// si l'écran en a besoin (héros affiché sur 707 px à 768 px en densité 2, soit 1 061 px demandés) ; le téléphone
// garde le fichier léger. Largeur affichée : 92vw sous 900 px (gouttières de 4vw), 480 px au plus au-delà.
function srcsetHd(src, ctx) {
  const c = ctx && ctx.data && ctx.data.credits && ctx.data.credits[src];
  if (!c || !c.varianteHd || !c.largeur || !c.largeurHd) return '';
  return ` srcset="${esc(src)} ${c.largeur}w, ${esc(c.varianteHd)} ${c.largeurHd}w" sizes="(min-width: 900px) 480px, 92vw"`;
}

// Photos de logements (site.json, champs largeur, petite et largeurPetite) : 257 px affichés sur un écran d'ordinateur,
// 480 px de fichier suffisent ; les écrans denses gardent la photo de base (ou celle du champ grande).
// Versailles a sa propre grande photo de carte : celle du héros, déjà chargée, était reprise en 800 px pour 257.
function srcsetLogement(l) {
  if (!l.petite || !l.largeur || !l.largeurPetite) return '';
  return ` srcset="${esc(l.petite)} ${l.largeurPetite}w, ${esc(l.grande || l.src)} ${l.largeur}w" sizes="(min-width: 1000px) 260px, (min-width: 640px) 46vw, 92vw"`;
}

// Cartes de guides : 350 px affichés sur ordinateur, 640 px de fichier suffisent ; les écrans denses gardent l'image entière.
function srcsetGuide(a) {
  if (!a.imagePetite) return '';
  return ` srcset="${esc(a.imagePetite.src)} 640w, ${esc(a.image)} ${a.imagePetite.largeur}w" sizes="(min-width: 1000px) 350px, (min-width: 640px) 46vw, 92vw"`;
}

function mdHtml(text, ctx) {
  if (!text) return '';
  return md.render(text, { shiftHeadings: 0 }).html;
}

const B = {};

// Première question du simulateur posée ailleurs que sur sa page (24/12/2026) : la réponse ouvre le simulateur à la question
// suivante. Page commune : la commune est connue, on demande le type de logement, par deux liens. Accueil et guides : la case
// de la commune, avec les propositions du simulateur (assets/js/site.js). Le bouton est un vrai lien : sans script, il mène
// au simulateur. La réponse passe dans le fragment de l'adresse, jamais en paramètre : aucune adresse nouvelle pour Google.
function entreeSimulateur(e, ctx) {
  if (e.commune) {
    const lien = (type, texte) => `<a class="entree-tuile" href="/simulateur-locatif#commune=${esc(e.commune)}&amp;type=${type}">${texte}</a>`;
    return `<div class="entree" data-entree="${esc(e.emplacement)}" role="group" aria-labelledby="entree-${esc(e.emplacement)}"><p class="entree-q" id="entree-${esc(e.emplacement)}">${inline(e.question)}</p><div class="entree-tuiles">${lien('appartement', 'Appartement')}${lien('maison', 'Maison')}</div></div>`;
  }
  const id = 'entree-' + e.emplacement;
  return `<div class="entree" data-entree="${esc(e.emplacement)}" data-liste="${esc(ctx.site.assets.communes)}"><label class="entree-q" for="${esc(id)}">${inline(e.question)}</label><div class="entree-ligne"><div class="entree-champ"><input type="text" id="${esc(id)}" class="sim-saisie" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Commune ou code postal" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${esc(id)}-liste" aria-describedby="${esc(id)}-statut"><ul class="sim-liste" id="${esc(id)}-liste" role="listbox" aria-label="Communes proposées" hidden></ul><p class="sim-statut" id="${esc(id)}-statut" aria-live="polite"></p></div>${btn({ label: e.bouton || 'Continuez', href: '/simulateur-locatif', style: 'primary', suivi: e.suivi })}</div></div>`;
}
B.entreeSimulateur = entreeSimulateur;

// Haut de la page du simulateur (24/12/2026) : le titre, puis tout de suite la première question. Avant, sur téléphone,
// elle commençait à 1 292 px, sous un écran de texte et une photo. Le texte et la photo suivent ; sur ordinateur, la
// question tient la colonne de droite.
B.heroQuestion = (b, ctx) => {
  const img = b.image;
  const trust = (b.trust || []).map((t) => `<li>${ic('check')}${inline(t)}</li>`).join('');
  return `<section class="hero hero-question"><div class="container hq">
  <div class="hq-titre">${b.eyebrow ? `<p class="eyebrow">${inline(b.eyebrow)}</p>` : ''}<h1>${inline(b.h1 || ctx.page.h1)}</h1></div>
  <div class="hq-sim">${corpsSimulateur(b.simulateur, ctx)}</div>
  <div class="hq-reste">${b.lead ? `<p class="lead">${inline(b.lead)}</p>` : ''}${trust ? `<ul class="trust-list">${trust}</ul>` : ''}${img ? `<figure class="hero-media"><img src="${esc(img.src)}"${srcsetHd(img.src, ctx)} alt="${esc(img.alt || '')}" width="${img.width || 960}" height="${img.height || 640}" decoding="async"></figure>` : ''}</div>
</div></section>`;
};

B.hero = (b, ctx) => {
  const img = b.image;
  const trust = (b.trust || []).map((t) => `<li>${ic('check')}${inline(t)}</li>`).join('');
  return `<section class="hero${b.variant ? ' hero-' + esc(b.variant) : ''}"><div class="container hero-inner${img && img.petite && !srcsetHd(img.src, ctx) ? ' petite-photo' : ''}">
  <div class="hero-text">
    ${b.eyebrow ? `<p class="eyebrow">${inline(b.eyebrow)}</p>` : ''}
    <h1>${inline(b.h1 || ctx.page.h1)}</h1>
    ${b.lead ? `<p class="lead">${inline(b.lead)}</p>` : ''}
    ${b.entree ? entreeSimulateur(b.entree, ctx) : ''}
    ${b.ctas && b.ctas.length ? `<div class="cta-row">${b.ctas.map((c, i) => btn(c, i === 0 ? '' : '')).join('')}</div>` : ''}
    ${trust ? `<ul class="trust-list">${trust}</ul>` : ''}
  </div>
  ${img ? `<figure class="hero-media"><img src="${esc(img.src)}"${img.hd && img.hdWidth ? ` srcset="${esc(img.src)} ${img.width}w, ${esc(img.hd)} ${img.hdWidth}w" sizes="(min-width: 900px) 480px, 92vw"` : srcsetHd(img.src, ctx)} alt="${esc(img.alt || '')}" width="${img.width || 960}" height="${img.height || 640}" fetchpriority="high" decoding="async">${creditPhoto(img.src, ctx) ? `<figcaption>${creditPhoto(img.src, ctx)}</figcaption>` : ''}</figure>` : ''}
</div></section>`;
};

B.trustbar = (b, ctx) => {
  const items = b.items || ctx.site.trust;
  return `<section class="trustbar" aria-label="Chiffres clés"><div class="container"><ul>${items.map((t) => `<li>${t.href ? `<a href="${esc(t.href)}"${/^https?:/.test(t.href) ? ' rel="noopener nofollow" target="_blank"' : ''}>` : ''}<strong>${esc(t.value)}</strong><span>${esc(t.label)}</span>${t.href ? '</a>' : ''}</li>`).join('')}</ul></div></section>`;
};

B.rich = (b, ctx) => `${sectionOpen(b, 'rich')}<div class="prose${b.narrow ? ' narrow' : ''}">${heading(b, 2)}${b.intro ? `<p class="lead">${inline(b.intro)}</p>` : ''}${mdHtml(b.md, ctx)}${b.cta ? `<p class="cta-inline${b.cta2 ? ' cta-row' : ''}">${btn(b.cta)}${b.cta2 ? btn(Object.assign({ style: 'ghost' }, b.cta2)) : ''}</p>` : ''}</div>${sectionClose}`;

B.cards = (b, ctx) => {
  const cols = b.cols || 3;
  const items = (b.items || []).map((it) => {
    const inner = `${it.icon ? ic(it.icon, 'ic-lg') : ''}<h3>${inline(it.title)}</h3>${it.text ? `<p>${inline(it.text)}</p>` : ''}${it.list ? `<ul class="check-list">${it.list.map((l) => `<li>${ic('check')}${inline(l)}</li>`).join('')}</ul>` : ''}${it.href ? `<span class="card-link">${esc(it.linkLabel || 'En savoir plus')} ${icon('arrow')}</span>` : ''}`;
    return it.href ? `<a class="card card-link-wrap" href="${esc(it.href)}">${inner}</a>` : `<div class="card">${inner}</div>`;
  }).join('');
  return `${sectionOpen(b, 'cards')}${heading(b, 2, 'section-title')}${b.intro ? `<p class="section-intro">${inline(b.intro)}</p>` : ''}<div class="grid grid-${cols}">${items}</div>${b.cta ? `<p class="section-cta">${btn(b.cta)}</p>` : ''}${sectionClose}`;
};

B.steps = (b, ctx) => `${sectionOpen(b, 'steps')}${heading(b, 2, 'section-title')}${b.intro ? `<p class="section-intro">${inline(b.intro)}</p>` : ''}<ol class="steps-list">${(b.items || []).map((s, i) => `<li><span class="step-num">${i + 1}</span><div><h3>${inline(s.title)}</h3><p>${inline(s.text)}</p></div></li>`).join('')}</ol>${b.cta ? `<p class="section-cta">${btn(b.cta)}</p>` : ''}${sectionClose}`;

B.stats = (b, ctx) => `${sectionOpen(b, 'stats')}${heading(b, 2, 'section-title')}${b.intro ? `<p class="section-intro">${inline(b.intro)}</p>` : ''}<dl class="stats-grid${(b.items || []).length === 3 ? ' stats-3' : ''}">${(b.items || []).map((s) => `<div class="stat"><dt>${inline(s.label)}</dt><dd>${esc(s.value)}</dd>${s.note ? `<p class="stat-note">${inline(s.note)}</p>` : ''}</div>`).join('')}</dl>${b.source ? `<p class="source">${inline(b.source)}</p>` : ''}${sectionClose}`;

B.table = (b, ctx) => {
  const head = b.head || [];
  const rows = (b.rows || []).map((r) => `<tr>${r.map((c, i) => `<td data-label="${esc(head[i] || '')}">${inline(String(c))}</td>`).join('')}</tr>`).join('');
  return `${sectionOpen(b, 'table-section')}<div class="prose">${heading(b, 2)}${b.intro ? `<p>${inline(b.intro)}</p>` : ''}<div class="table-wrap"><table>${b.caption ? `<caption>${inline(b.caption)}</caption>` : ''}<thead><tr>${head.map((h) => `<th>${inline(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>${b.source ? `<p class="source">${inline(b.source)}</p>` : ''}${b.after ? mdHtml(b.after, ctx) : ''}</div>${sectionClose}`;
};

B.callout = (b, ctx) => `${sectionOpen(b, 'callout-section')}<div class="callout callout-${esc(b.variant || 'info')}">${ic(b.icon || (b.variant === 'warning' ? 'warning' : 'info'), 'ic-lg')}<div>${b.title ? `<h3>${inline(b.title)}</h3>` : ''}${mdHtml(b.md, ctx)}${b.cta ? `<p class="cta-inline">${btn(b.cta, 'btn-sm')}</p>` : ''}</div></div>${sectionClose}`;

B.quote = (b, ctx) => {
  const f = ctx.site.founder;
  const author = b.author || f.name;
  const role = b.role || f.jobTitle;
  const img = b.image || f.image;
  return `${sectionOpen(b, 'quote-section')}<figure class="founder-quote"><img src="${esc(img)}" alt="${esc(author)}" width="120" height="120" loading="lazy"><blockquote>${ic('quote', 'ic-quote')}${paragraphs(b.text)}</blockquote><figcaption><strong>${esc(author)}</strong>, ${esc(role)}</figcaption></figure>${sectionClose}`;
};

B.testimonials = (b, ctx) => {
  const items = (b.items || ctx.site.testimonials).slice(0, b.limit || 6);
  const r = ctx.site.org.rating;
  return `${sectionOpen(b, 'testimonials')}${heading(Object.assign({ h2: 'Ce que disent les propriétaires' }, b), 2, 'section-title')}<p class="section-intro">${r ? `${b.ratingLink === false ? '<span class="rating-link">' : `<a class="rating-link" href="${esc(r.url)}" rel="noopener nofollow" target="_blank">`}<span class="stars" aria-hidden="true">★★★★★</span> ${esc(String(r.value).replace('.', ','))}/5 sur ${r.count} avis Google${b.ratingLink === false ? '</span>' : '</a>'}` : ''}${b.intro ? ' ' + inline(b.intro) : ''}</p><div class="grid grid-3 testimonial-grid">${items.map((t) => `<blockquote class="testimonial"><p>${inline(t.text)}</p><footer><span><strong>${esc(t.name)}</strong>${t.place ? `, ${esc(t.place)}` : ''}</span><span class="stars" aria-label="${t.stars || 5} étoiles sur 5">${'★'.repeat(t.stars || 5)}</span></footer></blockquote>`).join('')}</div>${sectionClose}`;
};

B.logos = (b, ctx) => {
  const items = b.items || ctx.site.partners;
  return `${sectionOpen(b, 'logos')}${heading(Object.assign({ h2: 'Nos outils et partenaires' }, b), 2, 'section-title')}${b.intro ? `<p class="section-intro">${inline(b.intro)}</p>` : ''}<ul class="logo-list">${items.map((p) => `<li><a href="${esc(p.href)}" rel="noopener nofollow" target="_blank" title="${esc(p.name)}"><img src="${esc(p.src)}" alt="${esc(p.name)}" width="${p.width || 120}" height="${p.height || 48}" loading="lazy"></a></li>`).join('')}</ul>${sectionClose}`;
};

B.pricing = (b, ctx) => {
  const o = ctx.site.org;
  // Second bouton par défaut : un contact direct à côté du prix (rendez-vous de 30 minutes avec le
  // fondateur), pour que le bloc tarif porte aussi une action de contact. `cta2: false` le retire.
  // Libellé court : « Réserver un appel de 30 min » passait sur deux lignes dans la carte à 375 px.
  const cta2 = b.cta2 === undefined ? { label: 'Réservez un appel', href: o.calendly, icon: 'calendar' } : b.cta2;
  return `${sectionOpen(b, 'pricing')}${heading(Object.assign({ h2: 'Une commission unique, tout compris' }, b), 2, 'section-title')}${b.intro ? `<p class="section-intro">${inline(b.intro)}</p>` : ''}<div class="price-card"><div class="price-head"><span class="price-value">${esc(o.commissionDisplay)}</span><span class="price-unit">${esc(b.unit || 'des revenus locatifs, au résultat')}</span></div><ul class="check-list two-cols">${(b.included || ctx.site.included).map((x) => `<li>${ic('check')}${inline(x)}</li>`).join('')}</ul>${b.note ? `<p class="price-note">${inline(b.note)}</p>` : ''}<div class="cta-row">${btn(b.cta || ctx.site.defaultCta)}${cta2 ? btn(Object.assign({ style: 'secondary' }, cta2)) : ''}</div></div>${sectionClose}`;
};

B.faq = (b, ctx) => {
  const items = b.items || ctx.page.faq || [];
  if (!items.length) return '';
  // Relance de fin de FAQ, comme dans les guides : la question suivante du visiteur a un canal direct.
  const o = ctx.site.org;
  const more = b.more === false ? '' : `<p class="faq-more"><span class="faq-more-question">Une question qui n'est pas dans la liste ?</span> <a href="${esc(o.whatsappUrl)}" rel="noopener" target="_blank">Posez-la sur WhatsApp</a> ou <a href="tel:${esc(o.telephoneRaw)}">appelez le ${esc(o.telephoneDisplay)}</a>.</p>`;
  return `${sectionOpen(b, 'faq')}${heading(Object.assign({ h2: 'Questions fréquentes' }, b), 2, 'section-title')}${b.intro ? `<p class="section-intro">${inline(b.intro)}</p>` : ''}<div class="faq-list">${items.map((q) => `<details class="faq-item"><summary><h3>${inline(q.q)}</h3>${icon('chevron')}</summary><div class="faq-answer">${/<[a-z]/.test(q.a) ? q.a : mdHtml(q.a, ctx)}</div></details>`).join('')}</div>${more}${sectionClose}`;
};

// Rappel d'action inséré par le gabarit entre deux blocs (pages.js, rythmerActions) : un titre, une
// phrase, deux boutons dont toujours un contact direct (WhatsApp, rendez-vous, téléphone).
B.midcta = (b, ctx) => `${sectionOpen(b, 'midcta-section')}<aside class="mid-cta"><div><p class="mid-cta-title">${inline(b.title)}</p>${b.text ? `<p>${inline(b.text)}</p>` : ''}</div><div class="cta-row">${(b.ctas || []).map((c) => btn(c, 'btn-sm')).join('')}</div></aside>${sectionClose}`;

B.cta = (b, ctx) => `<section class="cta-band cta-${esc(b.variant || 'dark')}${b.anchor ? '' : ''}"${b.anchor ? ` id="${esc(b.anchor)}"` : ''}><div class="container cta-inner"><div>${b.h2 ? `<h2>${inline(b.h2)}</h2>` : ''}${b.text ? `<p>${inline(b.text)}</p>` : ''}</div><div class="cta-row">${(b.ctas || [ctx.site.defaultCta]).map((c) => btn(c)).join('')}</div></div></section>`;

B.links = (b, ctx) => `${sectionOpen(b, 'links')}${heading(b, 2, 'section-title')}${b.intro ? `<p class="section-intro">${inline(b.intro)}</p>` : ''}<ul class="link-grid grid-${b.cols || 3}">${(b.items || []).map((l) => `<li><a href="${esc(l.href)}"><strong>${esc(l.title)}</strong>${l.text ? `<span>${inline(l.text)}</span>` : ''}</a></li>`).join('')}</ul>${sectionClose}`;

B.articles = (b, ctx) => {
  // Les guides prioritaires (site.json) passent devant, le reste suit par date : sans cela, chaque
  // publication retirait les liens d'une cinquantaine de pages au guide le plus ancien des trois.
  const candidats = ctx.data.articles.filter((a) => a.url !== ctx.page.url && !(b.exclude || []).includes(a.url));
  const prioritaires = (ctx.site.guidesPrioritaires || []).map((u) => candidats.find((a) => a.url === u)).filter(Boolean);
  // Sur une page géographique, le guide propre au lieu (son nom dans le titre du guide, ou la page
  // citée dans les pages liées du guide) passe avant le plus récent : sans cela, chaque publication
  // chassait le guide de Paris, du Val d'Europe ou de Serris de leur propre page (lecture du 15/11/2026).
  const geo = ['commune', 'departement', 'hub', 'zone'].includes(ctx.page.type) && ctx.page.name;
  // Une commune d'une zone (Chessy, Bailly, Magny dans le Val d'Europe) hérite du guide de sa zone.
  const zone = geo && ctx.page.zone ? (ctx.data.zones || []).find((z) => z.slug === ctx.page.zone) : null;
  const lieux = [ctx.page.url].concat(zone ? [zone.url] : []);
  const noms = [ctx.page.name].concat(zone && zone.name ? [zone.name] : []);
  const locaux = geo ? candidats.filter((a) => !prioritaires.includes(a) && (noms.some((n) => String(a.h1 || '').includes(n)) || (a.relatedUrls || []).some((u) => lieux.includes(u)))) : [];
  const list = prioritaires.concat(locaux, candidats.filter((a) => !prioritaires.includes(a) && !locaux.includes(a))).slice(0, b.limit || 3);
  return `${sectionOpen(b, 'articles')}${heading(Object.assign({ h2: 'Nos guides de la location courte durée' }, b), 2, 'section-title')}<div class="grid grid-3 article-grid">${list.map((a, i) => `<article class="article-card"><a href="${esc(a.url)}"><img src="${esc(a.image)}"${srcsetGuide(a)} alt="${esc(a.imageAlt || '')}" width="640" height="400" loading="${b.imagesImmediates ? 'eager' : 'lazy'}"><h3>${esc(a.h1)}</h3><p>${esc(a.excerpt || a.description)}</p><span class="card-link">Lisez le guide ${icon('arrow')}</span></a></article>`).join('')}</div>${b.all !== false ? `<p class="section-cta"><a class="btn btn-secondary" href="/blog">Tous les guides</a></p>` : ''}${sectionClose}`;
};

B.logements = (b, ctx) => {
  const list = (b.items || ctx.site.logements).slice(0, b.limit || 8);
  return `${sectionOpen(b, 'logements')}${heading(Object.assign({ h2: 'Des logements que nous faisons vivre' }, b), 2, 'section-title')}${b.intro ? `<p class="section-intro">${inline(b.intro)}</p>` : ''}<div class="grid grid-4 logement-grid">${list.map((l) => `<figure class="logement-card"><img src="${esc(l.src)}"${srcsetLogement(l)} alt="${esc(l.alt)}" width="640" height="480" loading="lazy"><figcaption><span class="logement-place">${esc(l.place)}</span><strong>${esc(l.title)}</strong>${l.text ? `<p>${inline(l.text)}</p>` : ''}</figcaption></figure>`).join('')}</div>${b.cta ? `<p class="section-cta${b.cta2 ? ' cta-row' : ''}">${btn(b.cta)}${b.cta2 ? btn(b.cta2) : ''}</p>` : ''}${sectionClose}`;
};

// Livret de Thierry « Louer en règle en petite couronne » (16/12/2026), sous « Ce que dit la loi » des pages qu'il couvre
// (site.livret.pages). E-mail obligatoire (décision du 13/12/2026), deux accords facultatifs jamais cochés d'avance :
// télécharger un document ne vaut pas accord pour être écrit ou appelé. Le Worker redirige vers /merci-livret.
B.livret = (b, ctx) => {
  const id = 'livret';
  return `${sectionOpen(b, 'livret-section')}<div class="livret" id="${id}"><div class="livret-haut"><img src="${esc(ctx.site.livret.image)}" alt="Couverture du livret Coolok : votre logement est-il prêt à être loué ?" width="720" height="504" loading="lazy" decoding="async"><div><h3>Emportez les règles : le livret de Thierry</h3><p>Plafonds de jours, autorisations commune par commune à Paris et en petite couronne, et une checklist en cinq étapes.</p></div></div>
<form class="lead-form" method="post" action="/api/lead" data-kind="livret" toolname="preparer_demande_livret" tooldescription="Prépare la demande du livret gratuit de Coolok « Louer en règle en petite couronne » (PDF) : plafonds de jours et autorisations à Paris et en petite couronne. L'agent remplit l'e-mail, la personne relit et envoie elle-même. Prepares a free PDF guide request; the person reviews and sends it.">
  <input type="hidden" name="kind" value="livret"><input type="hidden" name="page" value="${esc(ctx.page.url)}"><input type="hidden" name="commune" value="${esc(ctx.page.name)}"><input type="hidden" name="duree" value=""><div class="hp" aria-hidden="true"><label>Site web<input type="text" name="website" tabindex="-1" autocomplete="off" toolparamdescription="Laisser vide"></label></div>
  <label>Votre e-mail<input type="email" name="email" required autocomplete="email" inputmode="email" toolparamdescription="Adresse e-mail de la personne"></label>
  <label class="consent"><input type="checkbox" name="ecrire" toolparamdescription="Donner false : la personne coche elle-même si elle accepte que Coolok lui écrive"> <span>Coolok peut m'écrire au sujet de mon logement (facultatif).</span></label>
  <label class="consent"><input type="checkbox" name="rappel" data-ouvre="telephone" toolparamdescription="Donner false : la personne coche elle-même si elle veut être rappelée"> <span>Je souhaite que Thierry me rappelle (facultatif).</span></label>
  <label class="livret-tel" hidden>Votre téléphone<input type="tel" name="telephone" autocomplete="tel" inputmode="tel" toolparamdescription="Laisser vide : la personne le saisit si elle demande à être rappelée"></label>
  <button class="btn btn-primary btn-lg" type="submit">Téléchargez le livret</button>
  <p class="form-note">Gratuit, PDF de 11 pages. Relevé du 3 septembre 2026 : les règles changées depuis sont indiquées avec le livret. <a href="/mentions-legales#donnees-personnelles">Données personnelles</a></p>
  <noscript><p class="callout callout-info">Le téléchargement demande JavaScript. Écrivez-nous à <a href="mailto:${esc(ctx.site.org.email)}">${esc(ctx.site.org.email)}</a>.</p></noscript>
</form></div>${sectionClose}`;
};

B.contactForm = (b, ctx) => {
  const s = ctx.site;
  return `${sectionOpen(b, 'contact-section')}<div class="contact-grid"><div class="contact-side">${heading(Object.assign({ h2: 'Parlons de votre bien' }, b), 2)}${b.intro ? paragraphs(b.intro) : ''}<ul class="contact-list"><li>${ic('phone')}<a href="tel:${esc(s.org.telephoneRaw)}">${esc(s.org.telephoneDisplay)}</a></li><li>${ic('check')}<a href="${esc(s.org.whatsappUrl)}" rel="noopener" target="_blank">WhatsApp, réponse rapide</a></li><li>${ic('calendar')}<a href="${esc(s.org.calendly)}" rel="noopener" target="_blank">Réservez un appel de 30 minutes</a></li><li>${ic('doc')}<a href="mailto:${esc(s.org.email)}">${esc(s.org.email)}</a></li></ul></div>
<form class="lead-form" method="post" action="/api/lead" data-kind="contact" toolname="preparer_message_contact" tooldescription="Prépare un message à Coolok, conciergerie Airbnb en Île-de-France, pour un propriétaire. L'agent remplit, la personne relit, coche son accord et envoie elle-même. Réponse sous 24 h ouvrées. Prepares a contact message; the person reviews and sends it.">
  <input type="hidden" name="kind" value="contact"><input type="hidden" name="page" value="${esc(ctx.page.url)}"><input type="hidden" name="duree" value=""><div class="hp" aria-hidden="true"><label>Site web<input type="text" name="website" tabindex="-1" autocomplete="off" toolparamdescription="Laisser vide"></label></div>
  <div class="form-row"><label>Prénom<input type="text" name="prenom" required autocomplete="given-name" toolparamdescription="Prénom de la personne"></label><label>Nom<input type="text" name="nom" required autocomplete="family-name" toolparamdescription="Nom de famille de la personne"></label></div>
  <div class="form-row"><label>Email<input type="email" name="email" required autocomplete="email" toolparamdescription="Adresse e-mail où recevoir la réponse"></label><label>Téléphone (facultatif)<input type="tel" name="telephone" autocomplete="tel" inputmode="tel" toolparamdescription="Téléphone, facultatif"></label></div>
  <label>Commune du bien<input type="text" name="commune" autocomplete="address-level2" placeholder="Ex. : Serris, Vincennes" toolparamdescription="Commune du logement à louer"></label>
  <label>Votre message<textarea name="message" rows="4" required placeholder="Type de bien, situation actuelle, ce que vous attendez de nous" toolparamdescription="Type de bien, situation actuelle et demande, sans lien autre que vers l'annonce"></textarea></label>
  <label class="consent"><input type="checkbox" name="consent" required toolparamdescription="Donner false : la personne coche elle-même son accord pour être recontactée"> <span>J'accepte que Coolok me recontacte au sujet de ma demande (<a href="/mentions-legales#donnees-personnelles">données personnelles</a>).</span></label>
  <button class="btn btn-primary btn-lg" type="submit">${esc(b.submit || 'Envoyez votre demande')}</button>
  <p class="form-note">${esc(b.note || 'Réponse sous 24 h ouvrées. Aucun engagement.')}</p>
  <noscript><p class="callout callout-info">Le formulaire demande JavaScript. Écrivez-nous à <a href="mailto:${esc(s.org.email)}">${esc(s.org.email)}</a> ou appelez le ${esc(s.org.telephoneDisplay)}.</p></noscript>
</form></div>${sectionClose}`;
};

B.simulateur = (b, ctx) => `${sectionOpen(b, 'simulateur-section')}${corpsSimulateur(b, ctx)}${sectionClose}`;
function corpsSimulateur(b, ctx) {
  // Toutes les pages communes, avec ou sans fourchette publiée (Créteil, Vitry-sur-Seine et Fontainebleau n'en ont pas) :
  // la fourchette ne sert plus qu'au champ caché « estimation » lu par Thierry.
  // i : code INSEE, cp : codes postaux (build.js, content/communes-idf.json).
  const communes = ctx.data.communes.map((c) => { const d = c.data || {}; return { n: c.name, s: c.slug, d: c.dept, i: c.insee, cp: c.codesPostaux, r: d.revenu_mensuel, p: d.prix_nuitee, o: d.taux_occupation, u: c.url }; });
  // Options : nomFacultatif (le Worker n'exige que le prénom), suivi (événements d'étape GA4 et Meta, assets/js/site.js),
  // compact (page de campagne), alt (lien de rendez-vous sous le formulaire).
  // etapes (ou suivi) : compteur d'étapes sans cookie vers /api/etape (data-etapes, assets/js/site.js, mentions légales 5.9).
  // Depuis le 09/12/2026, le fondateur et la note Google sont sur tous les simulateurs (l'option preuve n'a plus d'effet).
  const f = ctx.site.founder;
  const nom = b.nomFacultatif ? '<label>Nom (facultatif)<input type="text" name="nom" autocomplete="family-name"></label>' : `<label>Nom<input type="text" name="nom" required autocomplete="family-name"${ctx.page.host ? '' : ' toolparamdescription="Nom de famille de la personne"'}></label>`;
  const alt = b.alt ? `\n  <p class="sim-alt">${inline(b.alt.text)} <a href="${esc(b.alt.href)}" rel="noopener" target="_blank">${inline(b.alt.label)}</a></p>` : '';
  // Tunnel à une question par écran (09/12/2026, d'après les meilleurs tunnels relevés : HostnFly, Airbnb, Venture Harbour,
  // NN/g ; note _build/tunnel-parfait-2026-12-09/) : la commune, puis quatre réponses au toucher, l'adresse, enfin les
  // coordonnées. Une tuile est un bouton radio habillé ; un toucher passe à la question suivante (assets/js/site.js).
  const tuiles = (name, items, cols) => `<div class="sim-tuiles sim-tuiles-${cols}" role="radiogroup">${items.map(([v, grand, petit]) => `<label class="sim-tuile"><input type="radio" name="${name}" value="${esc(v)}" required><span><strong>${esc(grand)}</strong>${petit ? `${agent ? ' ' : ''}<small>${esc(petit)}</small>` : ''}</span></label>`).join('')}</div>`;
  // Commune et adresse : une case de saisie avec propositions (09/12/2026, demande de Mickaël : « privilégier l'ensemble
  // des villes ») : toutes les communes d'Île-de-France (liste du build, chargée par le script), puis les adresses de la
  // Base Adresse Nationale de la commune choisie (/api/adresse du Worker). Les cases visibles n'ont pas de nom : seuls
  // les champs cachés, remplis au choix d'une proposition, partent avec le formulaire.
  // Outil WebMCP « preparer_demande_audit » (16/12/2026) : seulement là où les outils du site sont chargés, donc jamais sur la
  // page de campagne. Les cases sans nom y en reçoivent un pour entrer dans le schéma lu par l'agent ; le script ne les
  // envoie pas (serialize), il en tire la commune et l'adresse des champs cachés, comme pour un visiteur.
  const agent = !ctx.page.host;
  const dit = (texte) => agent ? ` toolparamdescription="${esc(texte)}"` : '';
  const combo = (id, libelle, placeholder, nomAgent, texteAgent) => `<div class="sim-combo">
        <label for="${id}">${libelle}</label>
        <input type="text" id="${id}"${agent ? ` name="${nomAgent}"` : ''} class="sim-saisie" required autocomplete="off" autocapitalize="off" spellcheck="false"${dit(texteAgent)} placeholder="${esc(placeholder)}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-liste" aria-describedby="${id}-statut">
        <ul class="sim-liste" id="${id}-liste" role="listbox" aria-label="${esc(libelle)}" hidden></ul>
        <p class="sim-statut" id="${id}-statut" aria-live="polite"></p>
      </div>`;
  const NB = 7;
  const q = (n, titre, corps, aide, texteAgent) => `<fieldset class="sim-step" data-step="${n}"${n > 1 ? ' hidden' : ''}${texteAgent ? dit(texteAgent) : ''}><legend class="sim-q" tabindex="-1">${titre}</legend>${aide ? `<p class="sim-aide">${aide}</p>` : ''}
      ${corps}
    </fieldset>`;
  return `<div class="sim sim-quiz${b.compact ? ' sim-compact' : ''}" id="simulateur" data-nb="${NB}"${b.suivi ? ` data-suivi="${esc(b.suivi)}"` : ''}${b.suivi || b.etapes ? ' data-etapes' : ''} data-communes='${esc(JSON.stringify(communes))}' data-liste="${esc(ctx.site.assets.communes)}">
  <div class="sim-tete"><button class="sim-retour" type="button" data-prev hidden>‹ Retour</button><p class="sim-compteur" aria-live="polite">Question <span class="sim-n">1</span> sur ${NB}</p><div class="sim-barre" aria-hidden="true"><span style="width:${Math.round(100 / (NB + 1))}%"></span></div></div>
  <form class="lead-form sim-form" method="post" action="/api/lead" data-kind="simulateur" novalidate${agent ? ` toolname="preparer_demande_audit" tooldescription="${esc("Prépare une demande d'audit gratuit d'un logement à louer en courte durée en Île-de-France, étudiée par le fondateur de Coolok sous 48 h ouvrées. Pour le propriétaire du logement. Demander à la personne chaque information, ne rien inventer. L'agent remplit, la personne relit, coche son accord et envoie elle-même. Prepares a free rental audit request; the person reviews and sends it.")}"` : ''}>
    <input type="hidden" name="kind" value="simulateur"><input type="hidden" name="page" value="${esc(ctx.page.leadPage || ctx.page.url)}"><input type="hidden" name="estimation" value=""><input type="hidden" name="duree" value=""><div class="hp" aria-hidden="true"><label>Site web<input type="text" name="website" tabindex="-1" autocomplete="off"${dit('Laisser vide')}></label></div>
    ${q(1, 'Où se trouve votre logement ?', `<input type="hidden" name="commune" value=""><input type="hidden" name="commune_insee" value="">
      ${combo('sim-commune', 'Commune du logement', 'Nom ou code postal', 'commune_saisie', "Commune du logement, en Île-de-France : son nom, sans code postal")}
      <button class="btn btn-primary btn-lg" type="button" data-next="2">Continuez</button>`)}
    ${q(2, 'Quel type de logement ?', tuiles('type_bien', [['appartement', 'Appartement'], ['maison', 'Maison']], 2), '', 'Type de logement')}
    ${q(3, 'Combien de chambres ?', tuiles('chambres', [['0', 'Studio', 'sans chambre'], ['1', '1', 'chambre'], ['2', '2', 'chambres'], ['3', '3', 'chambres'], ['4', '4', 'chambres'], ['5', '5 et +', 'chambres']], 3), '', 'Nombre de chambres : 0 pour un studio, 5 pour cinq et plus')}
    ${q(4, 'Combien de salles de bain ?', tuiles('salles_de_bain', [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4 et +']], 4), '', 'Nombre de salles de bain : 4 pour quatre et plus')}
    ${q(5, 'Où en est le logement aujourd’hui ?', tuiles('situation', [['vide', 'Vide ou en cours d’achat'], ['secondaire', 'Résidence secondaire', 'que j’utilise parfois'], ['classique', 'Loué à l’année', 'location classique'], ['airbnb-solo', 'Déjà en courte durée', 'je m’en occupe seul'], ['conciergerie', 'Confié à une conciergerie', 'je veux changer']], 1), '', "Situation actuelle. vide : vide ou en cours d'achat ; secondaire : résidence secondaire ; classique : loué à l'année ; airbnb-solo : déjà en courte durée, sans aide ; conciergerie : confié à une conciergerie")}
    ${q(6, 'Quelle est son adresse ?', `<input type="hidden" name="adresse" value=""><input type="hidden" name="adresse_id" value=""><input type="hidden" name="adresse_libre" value="">
      ${combo('sim-adresse', 'Numéro et rue', 'Numéro puis nom de la rue', 'adresse_saisie', 'Numéro puis nom de la rue du logement, sans la commune')}
      <label class="consent sim-libre"><input type="checkbox"${agent ? ' name="adresse_hors_liste"' : ''}${dit("Donner false : la personne la coche elle-même si son adresse n'est pas proposée")}> <span>Mon adresse n’est pas proposée</span></label>
      <button class="btn btn-primary btn-lg" type="button" data-next="7">Continuez</button>`, 'Thierry compare votre logement aux annonces de votre quartier. Elle ne sert qu’à cet audit.')}
    ${q(7, 'Où vous envoyer votre audit ?', `<div class="sim-preuve"><img src="${esc(f.image)}" alt="${esc(f.name)}" width="56" height="56" loading="lazy"><p><strong>${esc(f.name)}, le fondateur, étudie votre logement lui-même.</strong> Il vous appelle une fois pour vous présenter l’audit, jamais pour du démarchage.</p></div>
      <div class="form-row"><label>Prénom<input type="text" name="prenom" required autocomplete="given-name"${dit('Prénom de la personne')}></label>${nom}</div>
      <div class="form-row"><label>Email<input type="email" name="email" required autocomplete="email"${dit("Adresse e-mail où recevoir l'audit")}></label><label>Téléphone<input type="tel" name="telephone" required autocomplete="tel" inputmode="tel"${dit("Téléphone où Thierry présente l'audit, un seul appel")}></label></div>
      <label class="consent"><input type="checkbox" name="consent" required${dit('Donner false : la personne coche elle-même son accord pour être recontactée')}> <span>J'accepte que Coolok me recontacte pour cet audit (<a href="/mentions-legales#donnees-personnelles" rel="noopener" target="_blank">données personnelles</a>).</span></label>
      <button class="btn btn-primary btn-lg" type="submit">Recevez votre audit sous 48 h</button>
      <p class="form-note">Gratuit, sans engagement. Audit envoyé sous 48 h ouvrées.</p>`)}
  </form>${alt}
  <noscript><p class="callout callout-info">Le simulateur interactif demande JavaScript. Vous pouvez aussi <a href="/contact">nous écrire</a> ou appeler le ${esc(ctx.site.org.telephoneDisplay)} : Thierry fait l'audit avec vous.</p></noscript>
</div>`;
}

B.image = (b, ctx) => {
  const credit = creditPhoto(b.src, ctx);
  const legende = [b.caption ? inline(b.caption) : '', credit].filter(Boolean).join(' ');
  return `${sectionOpen(b, 'image-section')}<figure class="figure"><img src="${esc(b.src)}" alt="${esc(b.alt || '')}" width="${b.width || 1200}" height="${b.height || 700}" loading="lazy">${legende ? `<figcaption>${legende}</figcaption>` : ''}</figure>${sectionClose}`;
};

// Liste complète des crédits photos (mentions légales) : titre, auteur, licence, source et
// modifications, ce que la légende courte sous chaque photo ne peut pas porter.
B.creditsPhotos = (b, ctx) => {
  const items = Object.entries((ctx.data && ctx.data.credits) || {}).sort((x, y) => String(x[1].sujet).localeCompare(String(y[1].sujet), 'fr'));
  if (!items.length) return '';
  const modif = (m) => (m ? ' ' + esc(m.charAt(0).toUpperCase() + m.slice(1)) + '.' : '');
  const lien = (href, texte, rel) => `<a href="${esc(href)}" rel="${rel || 'noopener nofollow'}" target="_blank">${esc(texte)}</a>`;
  return `${sectionOpen(b, 'rich')}<div class="prose">${heading(b, 2)}${b.intro ? `<p>${inline(b.intro)}</p>` : ''}<ul class="credits-list">${items.map(([, c]) => `<li><strong>${esc(c.sujet)}</strong> : photo ${lien(c.source, '« ' + c.titre + ' »')} de ${c.auteurUrl ? lien(c.auteurUrl, c.auteur) : esc(c.auteur)}, ${/^Public domain$/i.test(c.licence) ? 'placée dans le ' + lien(c.licenceUrl, 'domaine public', 'license noopener nofollow') + ' par son auteur' : 'sous licence ' + lien(c.licenceUrl, c.licence, 'license noopener nofollow')}, via ${esc(c.plateforme)}.${modif(c.modifications)}</li>`).join('')}</ul></div>${sectionClose}`;
};

B.checklist = (b, ctx) => `${sectionOpen(b, 'checklist')}<div class="prose">${heading(b, 2)}${b.intro ? `<p>${inline(b.intro)}</p>` : ''}<ul class="check-list">${(b.items || []).map((x) => `<li>${ic('check')}${inline(x)}</li>`).join('')}</ul>${b.cta ? `<p class="cta-inline">${btn(b.cta)}</p>` : ''}</div>${sectionClose}`;

B.html = (b) => b.html || '';

B.breadcrumb = (b, ctx) => {
  const items = b.items || ctx.page.breadcrumb || [];
  if (items.length < 2) return '';
  return `<nav class="breadcrumb" aria-label="Fil d'Ariane"><div class="container"><ol>${items.map((it, i) => i < items.length - 1 ? `<li><a href="${esc(it.url)}">${esc(it.name)}</a></li>` : `<li aria-current="page">${esc(it.name)}</li>`).join('')}</ol></div></nav>`;
};

B.toc = (b, ctx) => {
  const items = b.items || [];
  if (items.length < 3) return '';
  const box = `<div class="toc-box"><p class="toc-title">Sommaire</p><ol>${items.map((h) => `<li><a href="#${esc(h.id)}">${esc(h.text)}</a></li>`).join('')}</ol></div>`;
  return b.inline ? `<nav class="toc toc-inline" aria-label="Sommaire">${box}</nav>` : `<nav class="toc" aria-label="Sommaire"><div class="container">${box}</div></nav>`;
};

B.datacard = (b, ctx) => {
  const d = b.data || ctx.page.data || {};
  const rows = [
    [d.occupation_estimee ? 'Prix par nuit affiché' : 'Prix par nuit observé', d.prix_nuitee],
    [d.occupation_estimee ? 'Occupation retenue' : 'Taux d\'occupation observé', d.taux_occupation],
    ['Revenu mensuel estimé (logement entier)', d.revenu_mensuel],
    ['Prix médian à l\'achat', d.prix_m2],
  ].filter((r) => r[1]);
  // Le prix d'achat ne vient pas d'AirDNA (qui ne mesure que la location) : il porte sa propre source datée,
  // exigée par build.js dès que prix_m2 est renseigné.
  const s = d.prix_m2 && d.prix_m2_source;
  const sourceM2 = s ? ` Prix d'achat : ${s.indicateur} estimé par [${s.editeur}](${s.url}) au ${s.date}${s.representativite ? `, avec un indice de représentativité du marché de ${s.representativite} selon l'éditeur` : ''}.` : '';
  return `${sectionOpen(b, 'datacard-section')}<div class="datacard">${heading(Object.assign({ h2: `${ctx.page.name} en chiffres` }, b), 2)}${b.intro ? `<p>${inline(b.intro)}</p>` : ''}<dl class="stats-grid stats-4">${rows.map((r) => `<div class="stat"><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl><p class="source">${inline((b.source || d.source || ctx.site.dataSource) + sourceM2)}</p>${b.cta ? `<p class="cta-inline">${btn(b.cta)}</p>` : ''}</div>${sectionClose}`;
};

function renderBlocks(blocks, ctx) {
  return (blocks || []).map((b) => {
    const fn = B[b.type];
    if (!fn) throw new Error(`Bloc inconnu « ${b.type} » sur ${ctx.page.url}`);
    return fn(b, ctx);
  }).join('\n');
}

module.exports = { B, renderBlocks, btn, ic, ICONS, creditPhoto, srcsetGuide };
