'use strict';
/*
 * Gabarit de page (head, header, footer, scripts) du site Coolok.
 * Runtime : Node >= 14 natif. Dépendances : aucune.
 */
const { esc, attrs } = require('../lib/html');
const schema = require('../lib/schema');

function icon(name) {
  const I = {
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1L6.6 10.8z"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 12 12 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2s.2-1.1.2-1.2c-.1-.1-.3-.2-.5-.3z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1 3.2V17h16V8.2l-8 5-8-5zM4.6 7l7.4 4.6L19.4 7H4.6z"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V2zm12 8H5v9h14v-9z"/></svg>',
    menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7l1.4-1.4 6.3 6.3 6.3-6.3z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11h11.2l-4.6-4.6L13 5l7 7-7 7-1.4-1.4 4.6-4.6H5z"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6z"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 16.2-3.7-3.7-1.4 1.4 5.1 5.1L20.6 8l-1.4-1.4z"/></svg>',
    calc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2h6a1 1 0 0 1 1 1v1h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2V3a1 1 0 0 1 1-1zm1 2v2h4V4h-4zM6 6v14h12V6h-2v1a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V6H6zm9.3 4.3 1.4 1.4-5.2 5.2-3.2-3.2 1.4-1.4 1.8 1.8 3.8-3.8z"/></svg>',
  };
  return I[name] || '';
}

// Page d'atterrissage d'une campagne (type campagne, sur son sous-domaine) : aucune sortie hors du formulaire. Demande de
// Thierry Moraldo transmise par Mickaël le 07/12/2026 : « enlever tout ce qui distrait : WhatsApp, autre lien, téléphone ».
// Restent le bouton vers le formulaire de la page et les liens légaux, ouverts dans un nouvel onglet pour ne pas perdre
// la saisie ; build.js (controlerSorties) refuse tout autre lien. La page merci de campagne garde ses moyens de contact.
function sansSortie(page) {
  return !!(page && page.host && page.type === 'campagne');
}

// Page d'audit du site (type simulateur) : tout mène au formulaire. Demande transmise par Mickaël le 18/12/2026 : « full gaz
// sur l'audit, rien de plus, pour ne pas avoir de déperdition ». Le menu et le pied de page restent, la page sert aussi au
// référencement ; le téléphone de l'en-tête, la bulle WhatsApp, l'assistant et les deux icônes de la barre du téléphone
// n'y sont plus, et les boutons d'audit descendent au formulaire au lieu de recharger la page. build.js le contrôle.
const libelles = require('../lib/libelles');

function pageAudit(page) {
  return !!(page && page.type === 'simulateur');
}

function header(site, page) {
  // Logo sans lien ; à partir de 768 px, où la barre collante n'existe pas, le bouton vers le formulaire (classe header-cta).
  if (sansSortie(page)) return `<header class="site-header" id="haut">
  <div class="container header-inner">
    <span class="brand"><img src="${esc(site.assets.logo)}" alt="${esc(site.org.name)}" width="${site.assets.logoW}" height="${site.assets.logoH}"></span>
    <a class="btn btn-primary header-cta" href="#simulateur">${icon('calc')}<span>${esc(site.nav.cta.shortLabel || site.nav.cta.label)}</span></a>
  </div>
</header>`;
  // Page merci de campagne (sous-domaine) : ni menu ni bouton vers le simulateur du site, le logo et le téléphone seulement.
  if (page.host) return `<header class="site-header" id="haut">
  <div class="container header-inner">
    <a class="brand" href="/" aria-label="${esc(site.org.name)}, le site de Coolok"><img src="${esc(site.assets.logo)}" alt="${esc(site.org.name)}" width="${site.assets.logoW}" height="${site.assets.logoH}"></a>
    <a class="nav-phone" href="tel:${esc(site.org.telephoneRaw)}">${icon('phone')}<span>${esc(site.org.telephoneDisplay)}</span></a>
  </div>
</header>`;
  const nav = site.nav.header.map((it) => {
    const active = page.url === it.href || (it.href !== '/' && page.url.startsWith(it.href + (it.href.endsWith('/') ? '' : '/'))) || (it.match && page.url.startsWith(it.match));
    return `<li><a href="${esc(it.href)}"${active ? ' aria-current="page"' : ''}>${esc(it.label)}</a></li>`;
  }).join('');
  const cta = pageAudit(page) ? Object.assign({}, site.nav.cta, { href: '#simulateur' }) : site.nav.cta;
  return `<header class="site-header" id="haut">
  <div class="container header-inner">
    <a class="brand" href="/" aria-label="${esc(site.org.name)}, retour à l'accueil"><img src="${esc(site.assets.logo)}" alt="${esc(site.org.name)}" width="${site.assets.logoW}" height="${site.assets.logoH}"></a>
    <nav class="main-nav" aria-label="Navigation principale">
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="menu-principal"><span class="nav-toggle-open">${icon('menu')}</span><span class="nav-toggle-close">${icon('close')}</span><span class="sr-only">Menu</span></button>
      <div class="nav-panel" id="menu-principal">
        <ul class="nav-list">${nav}</ul>
        <div class="nav-actions">
          <a class="btn btn-primary" href="${esc(cta.href)}">${icon('calc')}<span>${esc(cta.label)}</span></a>${pageAudit(page) ? '' : `
          <a class="nav-phone" href="tel:${esc(site.org.telephoneRaw)}">${icon('phone')}<span>${esc(site.org.telephoneDisplay)}</span></a>`}
        </div>
      </div>
    </nav>
  </div>
</header>`;
}

function footer(site, page) {
  // Titre de colonne en paragraphe, pas en h2 : à 13,6 px, il passait sous les h3 de la page (contrôle TYP-09).
  const col = (title, items) => `<div class="footer-col"><p class="footer-title">${esc(title)}</p><ul>${items.map((l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`).join('')}</ul></div>`;
  // Page de campagne : pied de page réduit à l'identité et aux liens légaux, bouton collant vers le simulateur de la page.
  const cols = page.host ? '' : site.nav.footer.map((c) => col(c.title, c.items)).join('');
  // Sur la page merci de campagne, plus de simulateur : le bouton collant propose l'appel avec le fondateur.
  const collant = !page.host ? { href: pageAudit(page) ? '#simulateur' : site.nav.cta.href, label: site.nav.cta.shortLabel || site.nav.cta.label, icon: 'calc' }
    : page.type === 'merci' ? { href: site.org.calendly, label: 'Réservez un appel', icon: 'calendar', ext: true }
    : { href: '#simulateur', label: site.nav.cta.shortLabel || site.nav.cta.label, icon: 'calc' };
  const social = (site.org.sameAs || []).map((u) => {
    const n = /facebook/.test(u) ? 'Facebook' : /linkedin/.test(u) ? 'LinkedIn' : /instagram/.test(u) ? 'Instagram' : 'Site';
    return `<a href="${esc(u)}" rel="noopener nofollow" target="_blank">${n}</a>`;
  }).join(' · ');
  // Page d'atterrissage de campagne : identité sans lien, liens légaux en nouvel onglet, barre réduite au bouton du formulaire.
  if (sansSortie(page)) return `<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-col footer-about">
        <span class="footer-brand"><img src="${esc(site.assets.logoLight || site.assets.logo)}" alt="${esc(site.org.name)}" width="${site.assets.logoW}" height="${site.assets.logoH}" loading="lazy"></span>
        <p>${esc(site.org.tagline)}</p>
        <address>${esc(site.org.legalName)}<br>${esc(site.org.address.street)}<br>${esc(site.org.address.postalCode)} ${esc(site.org.address.locality)}</address>
      </div>
    </div>
    <div class="footer-bottom">
      <p>${esc(site.org.disclaimer)}</p>
      <nav aria-label="Liens légaux"><p>© ${site.buildYear} ${esc(site.org.name)} · <a href="/mentions-legales" rel="noopener" target="_blank">Mentions légales</a> · <a href="/mentions-legales#donnees-personnelles" rel="noopener" target="_blank">Données personnelles</a>${site.env === 'prod' && site.tracking ? ' · <button type="button" class="iubenda-cs-preferences-link footer-linkbtn">Préférences cookies</button>' : ''}</p></nav>
    </div>
  </div>
</footer>
<div class="sticky-cta" aria-label="Action rapide">
  <a class="btn btn-primary" href="${esc(collant.href)}">${icon(collant.icon)}<span>${esc(collant.label)}</span></a>
</div>`;
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-col footer-about">
        <a href="/" class="footer-brand"><img src="${esc(site.assets.logoLight || site.assets.logo)}" alt="${esc(site.org.name)}" width="${site.assets.logoW}" height="${site.assets.logoH}" loading="lazy"></a>
        <p>${esc(site.org.tagline)}</p>
        <address>${esc(site.org.legalName)}<br>${esc(site.org.address.street)}<br>${esc(site.org.address.postalCode)} ${esc(site.org.address.locality)}</address>
        <p class="footer-contact"><a href="tel:${esc(site.org.telephoneRaw)}">${esc(site.org.telephoneDisplay)}</a><br><a href="mailto:${esc(site.org.email)}">${esc(site.org.email)}</a></p>
        <p class="footer-social">${social}</p>
      </div>
      ${cols}
    </div>
    <div class="footer-bottom">
      <p>${esc(site.org.disclaimer)}</p>
      <${page.host ? 'nav aria-label="Liens légaux"' : 'div'}><p>© ${site.buildYear} ${esc(site.org.name)} · <a href="/mentions-legales">Mentions légales</a> · <a href="/mentions-legales#donnees-personnelles">Données personnelles</a>${site.env === 'prod' && site.tracking ? ' · <button type="button" class="iubenda-cs-preferences-link footer-linkbtn">Préférences cookies</button>' : ''} · <a href="/contact">Contact</a>${page.host ? ' · <a href="/">Le site de Coolok</a>' : ' · <a href="/plan-du-site">Plan du site</a>'}</p></${page.host ? 'nav' : 'div'}>
    </div>
  </div>
</footer>
<div class="sticky-cta" aria-label="Actions rapides">
  <a class="btn btn-primary" href="${esc(collant.href)}"${collant.ext ? ' rel="noopener" target="_blank"' : ''}>${icon(collant.icon)}<span>${esc(collant.label)}</span></a>${pageAudit(page) ? '\n</div>' : `
  <a class="btn btn-ghost" href="tel:${esc(site.org.telephoneRaw)}" aria-label="Appeler Coolok">${icon('phone')}</a>
  <a class="btn btn-whatsapp" href="${esc(site.org.whatsappUrl)}" aria-label="Écrire à Coolok sur WhatsApp" rel="noopener" target="_blank">${icon('whatsapp')}</a>
</div>
<a class="wa-bubble" href="${esc(site.org.whatsappUrl)}" aria-label="Contacter Coolok sur WhatsApp" rel="noopener" target="_blank">${icon('whatsapp')}</a>`}`;
}

// Finalités iubenda (doc « manual tagging ») : 4 = Mesure (audience, cartes de chaleur, enregistrement de session),
// 5 = Marketing (publicité, suivi des conversions). Un script à plusieurs finalités ne part que si TOUTES sont acceptées :
// le conteneur GTM porte un second pixel Meta (balise HTML, événements PageView et Lead) en plus d'un Clarity, d'où « 4,5 ».
// build.js refuse un traceur sans blocage préalable et un pixel publicitaire hors finalité 5.
function tracking(site, page) {
  if (site.env !== 'prod' || !site.tracking) return '';
  const t = site.tracking;
  // Page de campagne (bandeauEnBas) : le bandeau se pose en bas de l'écran pour laisser visibles le titre et la promesse
  // de l'annonce (en haut, il couvrait 51 % d'un écran de 375 × 812, mesuré le 14/10/2026). Seule la position change.
  const conf = page && page.bandeauEnBas ? Object.assign({}, t.iubendaConfig, { banner: Object.assign({}, t.iubendaConfig.banner, { position: 'float-bottom-center' }) }) : t.iubendaConfig;
  // Hôte où le pixel Meta part SANS attendre le consentement (tracking.metaSansConsentement) : décision de Thierry Moraldo,
  // transmise par Mickaël le 30/11/2026, pour le seul sous-domaine de campagne, contre l'avis écrit donné le même jour
  // (article 82 de la loi Informatique et Libertés). LISTE VIDE depuis le 07/12/2026 : Thierry a demandé de remettre tous
  // les cookies derrière le bandeau ; le mécanisme reste, éteint. Sur les pages d'un hôte listé, le script de blocage
  // AUTOMATIQUE d'iubenda n'est pas chargé (il arrêtait le pixel jusqu'à « Accepter », mesuré le 30/11/2026) et le script
  // Meta n'est pas bloqué ; le bandeau et le blocage MANUEL restent pour GA4, Clarity et Hotjar.
  const sansConsentement = !!(page && page.host && (t.metaSansConsentement || []).includes(page.host));
  // Hôte à script Meta UNIQUE (tracking.metaScriptUnique, le sous-domaine de campagne) : GTM n'y est pas chargé. Il ne porte
  // qu'une balise, le pixel tracking.metaPixelDuGtm (PageView, et Lead sur /merci-simulateur ; relu le 07/12/2026 par
  // _build/estimation-sans-distraction-2026-12-07/lire-conteneur-gtm.mjs, à rejouer avant tout changement du conteneur),
  // repris dans le script Meta ci-dessous, sous la finalité 5. Raison, mesurée le 07/12/2026 avec le vrai bandeau : quand
  // GTM et le script Meta sont activés au même moment par « Accepter », la balise GTM passe devant et son Lead n'atteint
  // ni le pixel du site ni celui de la campagne (0 Lead sur 1 pour chacun, visiteur qui accepte sur la page merci). Un
  // seul script fixe l'ordre : chaque pixel reçoit chaque événement une fois, et le Lead ne demande que Marketing.
  const scriptUnique = sansConsentement || !!(page && page.host && (t.metaScriptUnique || []).includes(page.host));
  const iub = `<script type="text/javascript">var _iub = _iub || []; _iub.csConfiguration = ${JSON.stringify(conf)};</script>
${sansConsentement ? '' : `<script type="text/javascript" src="https://cs.iubenda.com/autoblocking/${t.iubendaSiteId}.js"></script>\n`}<script type="text/javascript" src="https://cdn.iubenda.com/cs/iubenda_cs.js" charset="UTF-8" async></script>`;
  const ga =`<script data-iub-purposes="4" class="_iub_cs_activate" type="text/plain" async src="https://www.googletagmanager.com/gtag/js?id=${t.ga4}"></script>
<script data-iub-purposes="4" class="_iub_cs_activate" type="text/plain">window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${t.ga4}',{'anonymize_ip':true});</script>`;
  const gtm =t.gtm && !scriptUnique ? `<script data-iub-purposes="4,5" class="_iub_cs_activate" type="text/plain">(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${t.gtm}');</script>` : '';
  const clarity = t.clarity ? `<script data-iub-purposes="4" class="_iub_cs_activate" type="text/plain">(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${t.clarity}");</script>` : '';
  const hotjar = t.hotjar ? `<script data-iub-purposes="4" class="_iub_cs_activate" type="text/plain">(function(h,o,t,j,a,r){h.hj=h.hj||function(){(h.hj.q=h.hj.q||[]).push(arguments)};h._hjSettings={hjid:${t.hotjar},hjsv:6};a=o.getElementsByTagName('head')[0];r=o.createElement('script');r.async=1;r.src=t+h._hjSettings.hjid+j+h._hjSettings.hjsv;a.appendChild(r);})(window,document,'https://static.hotjar.com/c/hotjar-','.js?sv=');</script>` : '';
  // Pixels Meta : celui du site partout, plus ceux d'un hôte de campagne (tracking.facebookPixelsParHote, demandé le
  // 29/11/2026 par le gérant de la campagne Meta d'estimation.coolok.co). Tous sont initialisés dans le même script, sous la
  // finalité 5 : chaque fbq('track') qui suit (PageView ici, ViewContent et FormulaireAudit de site.js, Lead ci-dessous sur
  // un hôte à script unique, Lead de la balise GTM ailleurs) part vers chacun d'eux, sans Lead en double.
  const pixels = [t.facebookPixel].concat((page && page.host && (t.facebookPixelsParHote || {})[page.host]) || [], scriptUnique ? [t.metaPixelDuGtm] : []).filter(Boolean);
  pixels.forEach((id) => { if (!/^\d{12,20}$/.test(String(id))) throw new Error(`site.json tracking : identifiant de pixel Meta invalide « ${id} »`); });
  if (scriptUnique && !t.metaPixelDuGtm) throw new Error('site.json tracking.metaScriptUnique et metaSansConsentement exigent tracking.metaPixelDuGtm (le GTM n\'est pas chargé sur ces pages)');
  // Lead : sans GTM, il part d'ici, une fois, sur la page merci de l'hôte (type merci = demande d'audit envoyée).
  const lead = scriptUnique && page.type === 'merci' ? "fbq('track','Lead');" : '';
  const ouvrante = sansConsentement ? '<script data-meta-sans-consentement>' : '<script data-iub-purposes="5" class="_iub_cs_activate" type="text/plain">';
  const fb = pixels.length ? `${ouvrante}!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');${pixels.map((id) => `fbq('init','${id}');`).join('')}fbq('track','PageView');${lead}</script>` : '';
  return [iub, ga, gtm, clarity, hotjar, fb].join('\n');
}

// Assistant du site : présent quand build.js a produit ses fichiers (environnement listé dans site.json chat.environnements),
// jamais sur une page de campagne (atterrissage sans distraction), sur la page d'audit ni sur une page merci.
function chatActif(site, page) {
  return !!(site.assets.chatJs && site.chat && !page.host && page.type !== 'merci' && !pageAudit(page));
}
function chatScript(site, page) {
  if (!chatActif(site, page)) return '';
  const c = site.chat;
  // Mots de la mention qui portent le lien vers les données personnelles : ils doivent y figurer tels quels.
  if (c.mentionLien && !String(c.mention || '').includes(c.mentionLien)) throw new Error(`site.json chat.mentionLien « ${c.mentionLien} » absent de chat.mention`);
  const a = {
    src: site.assets.chatJs, defer: true, 'data-chat': true,
    'data-titre': c.titre, 'data-accueil': c.accueil, 'data-mention': c.mention, ...(c.mentionLien ? { 'data-mention-lien': c.mentionLien } : {}), 'data-suggestions': JSON.stringify(c.suggestions || []),
    'data-whatsapp': site.org.whatsappUrl, 'data-telephone': site.org.telephoneDisplay, 'data-telephone-raw': site.org.telephoneRaw,
    'data-prenom': site.founder.name.split(' ')[0],
    // Liens de la barre sous la saisie (« rappel », « whatsapp ») ; les deux quand site.json n'en dit rien.
    'data-actions': (Array.isArray(c.actions) ? c.actions : ['rappel', 'whatsapp']).join(','),
  };
  return '\n<script ' + Object.entries(a).map(([k, v]) => (v === true ? k : `${k}="${esc(v)}"`)).join(' ') + '></script>';
}

// Outils pour agents IA (WebMCP) : partout sauf les pages de campagne (hôte à part, sans /agents/) et les pages merci.
const agentsActifs = (page) => !page.host && page.type !== 'merci';
// Jetons d'essai qui activent WebMCP chez les visiteurs de Chrome et d'Edge (site.json agents.jetons, limités à
// www.coolok.co). Par balise, JAMAIS par en-tête HTTP : avec l'en-tête, un script qui écrit un cookie au tout début du
// chargement laisse la page inerte (mesuré le 12/12/2026 sur un autre site, Chrome 158 et Edge 159).
function jetonsEssai(site, page) {
  if (site.env !== 'prod' || !agentsActifs(page)) return '';
  return ((site.agents && site.agents.jetons) || []).map((j) => `\n<meta http-equiv="origin-trial" content="${esc(j.jeton)}">`).join('');
}

function head(site, page, jsonld) {
  // Page de campagne : servie à la racine de son sous-domaine (noindex), elle se désigne elle-même.
  const canonical = page.host ? `https://${page.host}${page.hostPath || '/'}` : schema.abs(site, page.canonical || page.url);
  const img = page.image ? schema.abs(site, page.image) : schema.abs(site, site.assets.ogDefault);
  const robots = page.noindex || site.env !== 'prod' ? '<meta name="robots" content="noindex, nofollow">' : '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">';
  // Jeton de validation de la propriété Search Console, repris de l'ancien site : Google revérifie régulièrement
  // sa présence et retire la validation s'il disparaît.
  const gsv = site.env === 'prod' && site.tracking && site.tracking.googleSiteVerification ? `\n<meta name="google-site-verification" content="${esc(site.tracking.googleSiteVerification)}">` : '';
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">${jetonsEssai(site, page)}
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
${robots}${gsv}
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:locale" content="fr_FR">
<meta property="og:type" content="${page.type === 'article' ? 'article' : 'website'}">
<meta property="og:site_name" content="${esc(site.org.name)}">
<meta property="og:title" content="${esc(page.socialTitle || page.title)}">
<meta property="og:description" content="${esc(page.socialDescription || page.description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(page.socialTitle || page.title)}">
<meta name="twitter:description" content="${esc(page.socialDescription || page.description)}">
<meta name="twitter:image" content="${esc(img)}">
<meta name="theme-color" content="${site.theme.color}">
<link rel="icon" href="${esc(site.assets.favicon)}" type="image/png">
<link rel="apple-touch-icon" href="${esc(site.assets.appleIcon || site.assets.favicon)}">
${page.image && page.type !== 'article' && !page.host ? `<link rel="preload" as="image" href="${esc(page.image)}" fetchpriority="high">` : ''}
${libelles.actif(site, page) ? libelles.entete(site) + '\n' : ''}<link rel="stylesheet" href="${esc(site.assets.css)}">${chatActif(site, page) ? `\n<link rel="stylesheet" href="${esc(site.assets.chatCss)}">` : ''}
<link rel="alternate" type="text/plain" href="${site.baseUrl}/llms.txt" title="llms.txt">
${jsonld ? `<script type="application/ld+json">${jsonld}</script>` : ''}
${tracking(site, page)}`;
}

function render(site, page, bodyHtml, jsonld) {
  // Test de libellés (lib/libelles.js) : sur la page du test, chaque bouton d'audit porte toutes les variantes.
  const lv = libelles.actif(site, page);
  const haut = lv ? libelles.varier(header(site, page), site, true) : header(site, page);
  const bas = lv ? libelles.varier(footer(site, page), site, true) : footer(site, page);
  if (lv) bodyHtml = libelles.varier(bodyHtml, site, false);
  return `<!DOCTYPE html>
<html lang="fr">
<head>
${head(site, page, jsonld)}
</head>
<body class="page-${esc(page.type)}${page.bodyClass ? ' ' + esc(page.bodyClass) : ''}">
<a class="skip-link" href="#contenu">Aller au contenu</a>
${haut}
<main id="contenu">
${bodyHtml}
</main>
${bas}
<script src="${esc(site.assets.js)}" defer${agentsActifs(page) ? ' data-agents' : ''}></script>${chatScript(site, page)}
</body>
</html>`;
}

module.exports = { render, icon };
