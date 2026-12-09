/* Coolok : script du site. Aucune dépendance. Sans lui, la navigation fonctionne ; les formulaires (contact et simulateur) le demandent. */
(function () {
  'use strict';
  var t0 = Date.now(); // durée passée sur la page, envoyée avec chaque formulaire (filtre anti-robots du Worker)
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Menu mobile
  var toggle = $('.nav-toggle');
  var panel = $('#menu-principal');
  if (toggle && panel) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
      panel.classList.toggle('is-open', !open);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('is-open')) { toggle.click(); toggle.focus(); } });
  }

  // Barre d'actions du téléphone : masquée tant que le héros, qui porte déjà ces actions, est à l'écran
  // (à 360 px elle recouvrait les boutons du premier écran, lecture des captures du 16/11/2026).
  var barre = $('.sticky-cta');
  // Le haut des guides est un .article-hero, qui porte lui aussi « Demandez votre audit » (lecture du 16/11/2026, second lot).
  var hero = $('.hero') || $('.article-hero');
  // Seulement si le héros porte un bouton : sans lui (mentions légales, plan du site), la barre est la seule action du premier écran.
  if (barre && hero && hero.querySelector('.btn') && 'IntersectionObserver' in window) {
    barre.classList.add('is-masquee');
    // La même classe sur <html> range aussi, sur téléphone, la clé des cookies et le bouton de l'assistant, qui se
    // posaient sur « Contactez-nous » (lecture du 16/11/2026) ; le lien « Préférences cookies » du pied reste.
    document.documentElement.classList.add('hero-a-lecran');
    // L'observateur est gardé sur la barre par précaution. Mesure : barre cachée au premier écran, visible
    // une fois le héros passé, cachée en remontant (sonde-lot-cdp.mjs, Chrome qui rend la page, 16/11/2026).
    barre.observateurHero = new IntersectionObserver(function (e) {
      var visible = e[e.length - 1].isIntersecting;
      barre.classList.toggle('is-masquee', visible);
      document.documentElement.classList.toggle('hero-a-lecran', visible);
    }, { rootMargin: '0px 0px -25% 0px' });
    barre.observateurHero.observe(hero);
  }

  // Page d'atterrissage de campagne : la barre ne porte qu'un bouton, vers le formulaire de la page. Dès que le visiteur
  // s'en sert (bouton de la barre, toucher ou focus dans le formulaire), elle se range tant que le formulaire est à
  // l'écran : elle recouvrait les champs pendant la saisie (lecture des captures du 07/12/2026). Avant ce premier geste
  // elle reste : sur téléphone, c'est le seul bouton du premier écran. La clé des cookies, elle, se range sur téléphone
  // dès que le formulaire est à l'écran (elle se posait sur un libellé de champ) ; le lien « Préférences cookies » du
  // pied reste. Mesure : _build/estimation-sans-distraction-2026-12-07/sonde-barre-saisie-cdp.mjs.
  var lienBarre = barre && barre.querySelectorAll('a').length === 1 ? barre.querySelector('a[href^="#"]') : null;
  var formulaireVise = lienBarre ? document.getElementById(lienBarre.getAttribute('href').slice(1)) : null;
  if (formulaireVise && 'IntersectionObserver' in window) {
    var saisieCommencee = false;
    var formulaireVisible = false;
    var rangerBarre = function () {
      barre.classList.toggle('is-masquee', saisieCommencee && formulaireVisible);
      document.documentElement.classList.toggle('formulaire-a-lecran', formulaireVisible);
    };
    var commencerSaisie = function () { if (!saisieCommencee) { saisieCommencee = true; rangerBarre(); } };
    barre.observateurFormulaire = new IntersectionObserver(function (e) {
      formulaireVisible = e[e.length - 1].isIntersecting;
      rangerBarre();
    });
    barre.observateurFormulaire.observe(formulaireVise);
    formulaireVise.addEventListener('focusin', commencerSaisie);
    formulaireVise.addEventListener('pointerdown', commencerSaisie);
    lienBarre.addEventListener('click', commencerSaisie);
  }

  // Formulaires : envoi en JSON avec repli sur l'envoi natif
  function serialize(form) {
    var data = {};
    $$('input,select,textarea', form).forEach(function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') data[el.name] = el.checked ? 'oui' : '';
      else data[el.name] = el.value;
    });
    data.url = location.href;
    data.referrer = document.referrer || '';
    return data;
  }
  function showError(form, msg) {
    var p = $('.form-error', form);
    if (!p) { p = document.createElement('p'); p.className = 'form-error'; p.setAttribute('role', 'alert'); form.appendChild(p); }
    p.textContent = msg;
  }
  $$('form.lead-form').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      if (!form.checkValidity()) { form.reportValidity(); e.preventDefault(); return; }
      var duree = $('input[name="duree"]', form);
      if (duree) duree.value = String(Date.now() - t0);
      if (!window.fetch) return; // envoi natif
      e.preventDefault();
      var btn = $('button[type="submit"]', form);
      if (btn) { btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = 'Envoi en cours…'; }
      fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(serialize(form)) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (res.ok && res.j && res.j.redirect) { location.href = res.j.redirect; return; }
          throw new Error((res.j && res.j.error) || 'Envoi impossible');
        })
        .catch(function (err) {
          if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label; }
          showError(form, 'Désolé, l\'envoi a échoué (' + err.message + '). Vous pouvez nous écrire sur WhatsApp ou réessayer.');
        });
    });
  });

  // Simulateur
  var sim = $('#simulateur');
  if (sim) {
    var communes = [];
    try { communes = JSON.parse(sim.getAttribute('data-communes') || '[]'); } catch (e) { communes = []; }
    var form = $('form', sim);
    var steps = $$('.sim-step', sim);
    var progress = $$('.sim-progress li', sim);
    var select = $('select[name="commune"]', form);
    var autre = $('.sim-autre', form);
    // Un événement par étape atteinte, une fois par visite : GA4 mesure où l'on décroche, sur le site comme sur les
    // pages de campagne (depuis le 25/11/2026 ; avant, seules les pages de campagne le faisaient).
    // Depuis le 04/12/2026 (demande de Thierry : « le tunnel est beaucoup trop long »), deux étapes : le bien, puis
    // l'adresse et les coordonnées. L'estimation n'est plus affichée ; simulateur_estimation n'est plus envoyé.
    // Pages de campagne seulement (data-suivi) : Meta reçoit ViewContent, signal d'optimisation tant que les Lead sont
    // trop rares (environ 50 par semaine et par ensemble de publicités) ; il part désormais à l'arrivée sur le
    // formulaire, avec le même nom de contenu qu'avant pour ne rien changer aux réglages de la campagne.
    // gtag et fbq n'existent qu'après consentement.
    var suivi = sim.getAttribute('data-suivi');
    var signales = {};
    function signaler(n) {
      if (signales[n] || n !== 2) return;
      signales[n] = true;
      var nom = 'simulateur_formulaire';
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: nom, suivi: suivi || 'site' });
      if (typeof window.gtag === 'function') window.gtag('event', nom, { suivi: suivi || 'site' });
      if (suivi && typeof window.fbq === 'function') {
        window.fbq('track', 'ViewContent', { content_name: 'estimation' });
        window.fbq('trackCustom', 'FormulaireAudit');
      }
    }
    // Étapes du simulateur (data-etapes : page de campagne depuis le 08/12/2026, /simulateur-locatif depuis le
    // 09/12/2026), signalées au serveur du site SANS cookie ni stockage sur l'appareil :
    // GA4 ne voyait que les visiteurs qui acceptent les cookies (7 sur environ 410 pages ouvertes du 30/11 au
    // 08/12/2026). Numéro de visite tiré au hasard à l'ouverture, gardé en mémoire, préfixé « essai- » quand l'adresse
    // porte #essai (recettes de la maison). Chaque étape part une fois par ouverture de page (mentions légales, 5.9).
    var etape = function () {};
    if (sim.hasAttribute('data-etapes')) {
      var visite = (/essai/.test(location.hash) ? 'essai-' : '') + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-6);
      var envoyees = {};
      etape = function (nom) {
        if (envoyees[nom]) return;
        envoyees[nom] = true;
        var corps = JSON.stringify({ visite: visite, etape: nom, secondes: Math.round((Date.now() - t0) / 1000), page: location.pathname, adresse: location.href, referent: document.referrer || '' });
        try {
          if (navigator.sendBeacon && navigator.sendBeacon('/api/etape', new Blob([corps], { type: 'text/plain' }))) return;
          fetch('/api/etape', { method: 'POST', body: corps, keepalive: true, credentials: 'omit' }).catch(function () {});
        } catch (e) { /* une étape perdue ne doit jamais gêner le visiteur */ }
      };
      // Page affichée : à l'écran pour de vrai (pas un onglet ouvert en arrière-plan).
      var quandVisible = function (f) {
        if (document.visibilityState !== 'hidden') return f();
        var g = function () { if (document.visibilityState !== 'hidden') { document.removeEventListener('visibilitychange', g); f(); } };
        document.addEventListener('visibilitychange', g);
      };
      quandVisible(function () { etape('affichee'); });
      // Dix secondes de page à l'écran, onglet caché non compté.
      var vues = 0;
      var minuteur = setInterval(function () {
        if (document.visibilityState === 'hidden') return;
        if (++vues >= 10) { clearInterval(minuteur); etape('lue_10s'); }
      }, 1000);
      // Bouton de la première étape à l'écran : le visiteur a vu tout le premier bloc du formulaire. Le haut du
      // formulaire est déjà dans le premier écran du téléphone (un quart visible dès l'arrivée, mesuré le 08/12/2026) :
      // c'était une étape que tout le monde franchissait, elle ne disait rien.
      var bouton = $('[data-next="2"]', form);
      if (bouton && 'IntersectionObserver' in window) {
        var obs = new IntersectionObserver(function (entrees) {
          if (entrees.some(function (e) { return e.isIntersecting; })) { obs.disconnect(); etape('bouton_vu'); }
        }, { threshold: 1 });
        obs.observe(bouton);
      }
      // Premier geste dans le formulaire : toucher, clic, focus ou choix dans une liste.
      ['pointerdown', 'focusin', 'change'].forEach(function (t) { form.addEventListener(t, function () { etape('premier_champ'); }); });
    }
    function go(n) {
      signaler(n);
      if (n === 2) { etape('bouton_vu'); etape('premier_champ'); etape('etape_2'); }
      steps.forEach(function (s) { s.hidden = s.getAttribute('data-step') !== String(n); });
      progress.forEach(function (p) {
        var k = Number(p.getAttribute('data-step'));
        p.classList.toggle('is-active', k === n);
        p.classList.toggle('is-done', k < n);
      });
      // Replace le haut du simulateur sous ce qui masque le haut de l'écran (en-tête collant,
      // bandeau de consentement tant qu'il est affiché en haut). Défilement instantané : un
      // défilement progressif est annulé par la prise de focus qui suit (mesuré le 11/10/2026).
      var masque = 0;
      [document.querySelector('.site-header'), document.querySelector('#iubenda-cs-banner .iubenda-cs-container')].forEach(function (el) {
        if (!el) return;
        var r = el.getBoundingClientRect();
        if (r.height > 0 && r.top < 1 && r.bottom > masque) masque = r.bottom;
      });
      var top = Math.max(0, sim.getBoundingClientRect().top + window.pageYOffset - masque - 16);
      if (window.pageYOffset > top) {
        var html = document.documentElement;
        var avant = html.style.scrollBehavior;
        html.style.scrollBehavior = 'auto';
        window.scrollTo(0, top);
        html.style.scrollBehavior = avant;
      }
      var first = $('input:not([type=hidden]),select,textarea', steps[n - 1]);
      if (first) first.focus({ preventScroll: true });
    }
    // La fourchette de la commune n'est plus montrée au visiteur, mais elle part toujours dans le champ caché
    // « estimation » : Thierry la retrouve dans la table et l'e-mail du lead pour préparer l'audit.
    function estimate() {
      var slug = select.value;
      var c = null;
      for (var i = 0; i < communes.length; i++) if (communes[i].s === slug) c = communes[i];
      var chambres = Number($('select[name="chambres"]', form).value);
      var type = $('select[name="type_bien"]', form).value;
      $('input[name="estimation"]', form).value = c ? c.n + ' : ' + (c.r || 'sans fourchette publiée') + ' (' + type + ', ' + chambres + ' ch.)' : 'hors base';
    }
    // « Autre commune » : le nom devient obligatoire dès que le champ est affiché.
    function syncAutre() {
      if (!select || !autre) return;
      var oui = select.value === 'autre';
      autre.hidden = !oui;
      $('input', autre).required = oui;
    }
    // Commune présélectionnée : paramètre ?commune=<slug> de l'adresse (annonces, liens), sinon la page commune
    // du site d'où vient le visiteur (référent du même hôte). Seulement si la commune est dans la liste et si
    // rien n'est déjà choisi ; le visiteur peut toujours en changer.
    function preselection() {
      if (!select || select.value) return;
      var slug = '';
      var m = /[?&]commune=([a-z0-9-]+)(?:&|$)/.exec(location.search);
      if (m) slug = m[1];
      else {
        var ref = document.referrer || '';
        var ici = location.protocol + '//' + location.host;
        if (ref.indexOf(ici + '/') === 0) {
          var chemin = ref.slice(ici.length).split(/[?#]/)[0].replace(/\/$/, '');
          for (var k = 0; k < communes.length; k++) if (communes[k].u === chemin) slug = communes[k].s;
        }
      }
      if (!slug || slug === 'autre') return;
      for (var i = 0; i < select.options.length; i++) if (select.options[i].value === slug) { select.value = slug; return; }
    }
    preselection();
    if (select && autre) { select.addEventListener('change', syncAutre); syncAutre(); }
    // Signale le premier champ invalide d'une étape (une seule bulle, sur le bon champ).
    function valide(step) {
      var bad = $$('input,select,textarea', step).filter(function (el) { return !el.checkValidity(); })[0];
      if (bad) bad.reportValidity();
      return !bad;
    }
    $$('[data-next]', form).forEach(function (b) {
      b.addEventListener('click', function () {
        var n = Number(b.getAttribute('data-next'));
        if (!valide(steps[n - 2])) return;
        if (n === 2) estimate();
        go(n);
      });
    });
    $$('[data-prev]', form).forEach(function (b) { b.addEventListener('click', function () { go(Number(b.getAttribute('data-prev'))); }); });
    form.addEventListener('submit', function (e) {
      if (!valide(steps[steps.length - 1])) e.preventDefault();
      else etape('envoi');
    }, true);
  }

  // Clic sur un numéro de téléphone : GA4 ne le relève pas de lui-même (aucun lien tel: parmi ses clics du
  // 01/07 au 24/11/2026), alors que WhatsApp et Calendly le sont. Écoute au niveau du document, pour couvrir
  // aussi les liens ajoutés après coup. gtag n'existe qu'après consentement.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="tel:"]') : null;
    if (!a) return;
    // Seul le numéro de Coolok compte : les pages communes lient aussi le téléphone de mairies.
    var maison = document.querySelector('.footer-contact a[href^="tel:"]');
    if (maison && a.getAttribute('href') !== maison.getAttribute('href')) return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'contact_telephone' });
    if (typeof window.gtag === 'function') window.gtag('event', 'contact_telephone', { transport_type: 'beacon' });
  });

  // Bouton d'action d'un guide (05/12/2026) : data-cta vaut « famille:emplacement » (reglementation, rentabilite, tarifs
  // ou autre ; haut, corps, fin, cote ou auteur), posé par le gabarit des articles. Mesure quelle promesse fait cliquer.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[data-cta]') : null;
    if (!a) return;
    var parts = String(a.getAttribute('data-cta')).split(':');
    var params = { type_article: parts[0] || '', emplacement: parts[1] || '', libelle: (a.textContent || '').trim().slice(0, 60), transport_type: 'beacon' };
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'cta_article', type_article: params.type_article, emplacement: params.emplacement });
    if (typeof window.gtag === 'function') window.gtag('event', 'cta_article', params);
  });

  // Liens sortants : rel noopener
  $$('a[target="_blank"]').forEach(function (a) { if (!/noopener/.test(a.rel)) a.rel = (a.rel + ' noopener').trim(); });
})();
