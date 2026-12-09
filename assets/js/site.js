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
      if (el.type === 'radio') { if (el.checked) data[el.name] = el.value; return; }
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

  // Simulateur à une question par écran (09/12/2026, d'après les meilleurs tunnels relevés : HostnFly, Airbnb,
  // Venture Harbour, NN/g ; note _build/tunnel-parfait-2026-12-09/). Écrans : commune, type, chambres, salles de bain,
  // situation, adresse, coordonnées. Un toucher sur une tuile passe à la question suivante ; au clavier, Espace choisit
  // et Entrée passe. La fourchette de la commune n'est pas montrée ; elle part dans le champ caché « estimation ».
  var sim = $('#simulateur');
  if (sim) {
    var communes = [];
    try { communes = JSON.parse(sim.getAttribute('data-communes') || '[]'); } catch (e) { communes = []; }
    var form = $('form', sim);
    var steps = $$('.sim-step', sim);
    var NB = steps.length;
    var select = $('select[name="commune"]', form);
    var autre = $('.sim-autre', form);
    var suite = $('.sim-suite', form);
    var retour = $('.sim-retour', sim);
    var numero = $('.sim-n', sim);
    var barreSim = $('.sim-barre span', sim);
    var courant = 1;
    // Événement GA4 (et Meta sur les pages de campagne, data-suivi) à l'arrivée sur l'adresse, l'écran qui ouvrait
    // l'ancienne seconde étape : même nom qu'avant, pour garder les réglages des campagnes. gtag et fbq n'existent
    // qu'après consentement.
    var suivi = sim.getAttribute('data-suivi');
    var signale = false;
    function signaler(n) {
      if (signale || n < 6) return;
      signale = true;
      var nom = 'simulateur_formulaire';
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: nom, suivi: suivi || 'site' });
      if (typeof window.gtag === 'function') window.gtag('event', nom, { suivi: suivi || 'site' });
      if (suivi && typeof window.fbq === 'function') {
        window.fbq('track', 'ViewContent', { content_name: 'estimation' });
        window.fbq('trackCustom', 'FormulaireAudit');
      }
    }
    // Étapes signalées au serveur du site SANS cookie ni stockage sur l'appareil (data-etapes : page de campagne depuis
    // le 08/12/2026, /simulateur-locatif depuis le 09/12/2026 ; mentions légales, 5.9). Numéro de visite tiré au hasard,
    // gardé en mémoire, préfixé « essai- » quand l'adresse porte #essai. Chaque étape part une fois par ouverture de page.
    // « etape_2 » garde son nom : c'est l'arrivée sur l'adresse, comme dans l'ancien tunnel à deux étapes.
    var NOMS = { 2: 'q_type', 3: 'q_chambres', 4: 'q_salles', 5: 'q_situation', 6: 'etape_2', 7: 'contact' };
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
      var quandVisible = function (f) {
        if (document.visibilityState !== 'hidden') return f();
        var g = function () { if (document.visibilityState !== 'hidden') { document.removeEventListener('visibilitychange', g); f(); } };
        document.addEventListener('visibilitychange', g);
      };
      quandVisible(function () { etape('affichee'); });
      var vues = 0;
      var minuteur = setInterval(function () {
        if (document.visibilityState === 'hidden') return;
        if (++vues >= 10) { clearInterval(minuteur); etape('lue_10s'); }
      }, 1000);
      // « bouton_vu » : la première question entière à l'écran (son titre et sa première rangée de réponses).
      var cible = $('.sim-tuiles', steps[0]) || select;
      if (cible && 'IntersectionObserver' in window) {
        var obs = new IntersectionObserver(function (entrees) {
          if (entrees.some(function (e) { return e.isIntersecting; })) { obs.disconnect(); etape('bouton_vu'); }
        }, { threshold: 0.5 });
        obs.observe(cible);
      }
      ['pointerdown', 'focusin', 'change'].forEach(function (t) { form.addEventListener(t, function () { etape('bouton_vu'); etape('premier_champ'); }); });
    }
    function val(name) {
      var el = $('input[name="' + name + '"]:checked', form);
      return el ? el.value : '';
    }
    // Affiche l'écran n, sans rien compter (commune présélectionnée à l'ouverture).
    function afficher(n) {
      courant = n;
      steps.forEach(function (s) { s.hidden = s.getAttribute('data-step') !== String(n); });
      if (retour) retour.hidden = n === 1;
      if (numero) numero.textContent = String(n);
      if (barreSim) barreSim.style.width = Math.round(n / (NB + 1) * 100) + '%';
    }
    function go(n) {
      if (n < 1 || n > NB) return;
      signaler(n);
      if (n > 1) { etape('bouton_vu'); etape('premier_champ'); }
      for (var k = 2; k <= n; k++) if (NOMS[k]) etape(NOMS[k]);
      afficher(n);
      // Replace le haut du simulateur sous ce qui masque le haut de l'écran (en-tête collant, bandeau de consentement
      // affiché en haut). Défilement instantané : un défilement progressif est annulé par la prise de focus qui suit.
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
      // Écran à saisie : le premier champ prend le focus. Écran à tuiles : le titre de la question, pour les lecteurs d'écran.
      var champ = $('input[type=text],input[type=email],input[type=tel]', steps[n - 1]);
      var titre = $('legend', steps[n - 1]);
      if (champ) champ.focus({ preventScroll: true });
      else if (titre) titre.focus({ preventScroll: true });
    }
    // La fourchette de la commune part dans le champ caché « estimation » : Thierry la retrouve dans la table et l'e-mail.
    function estimate() {
      var slug = select ? select.value : '';
      var c = null;
      for (var i = 0; i < communes.length; i++) if (communes[i].s === slug) c = communes[i];
      $('input[name="estimation"]', form).value = c ? c.n + ' : ' + (c.r || 'sans fourchette publiée') + ' (' + val('type_bien') + ', ' + val('chambres') + ' ch.)' : 'hors base';
    }
    // Signale le premier champ invalide d'un écran (une seule bulle, sur le bon champ).
    function valide(step) {
      var bad = $$('input,select,textarea', step).filter(function (el) { return !el.checkValidity(); })[0];
      if (bad) bad.reportValidity();
      return !bad;
    }
    function suivant() {
      if (!valide(steps[courant - 1])) return;
      estimate();
      go(courant + 1);
    }
    // « Autre commune » : le nom devient obligatoire et le bouton Continuez apparaît. Une commune de la liste passe
    // directement à la question suivante.
    function syncAutre() {
      if (!select || !autre) return;
      var oui = select.value === 'autre';
      autre.hidden = !oui;
      $('input', autre).required = oui;
      if (suite) suite.hidden = !oui;
    }
    if (select) {
      select.addEventListener('change', function () {
        syncAutre();
        if (select.value && select.value !== 'autre') suivant();
        else if (select.value === 'autre') $('input', autre).focus();
      });
    }
    $$('[data-commune]', form).forEach(function (b) {
      b.addEventListener('click', function () {
        select.value = b.getAttribute('data-commune');
        syncAutre();
        suivant();
      });
    });
    // Tuiles : un toucher ou un clic passe à l'écran suivant, après un court temps pour voir la réponse choisie. Au clavier,
    // les flèches changent la réponse sans avancer ; Entrée avance. On écoute le clic et non le changement : après un
    // retour, toucher la réponse déjà choisie doit aussi faire avancer (aucun « change » sur une case déjà cochée).
    var parPointeur = false;
    form.addEventListener('pointerdown', function (e) { parPointeur = !!(e.target.closest && e.target.closest('.sim-tuile')); });
    form.addEventListener('click', function (e) {
      if (e.target.type !== 'radio' || !parPointeur) return;
      parPointeur = false;
      var n = courant;
      setTimeout(function () { if (courant === n) suivant(); }, 220);
    });
    form.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || courant >= NB || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'BUTTON') return;
      e.preventDefault();
      suivant();
    });
    $$('[data-next]', form).forEach(function (b) { b.addEventListener('click', suivant); });
    if (retour) retour.addEventListener('click', function () { go(courant - 1); });
    // Commune présélectionnée : paramètre ?commune=<slug> de l'adresse (annonces, liens), sinon la page commune du site
    // d'où vient le visiteur (référent du même hôte). Le visiteur arrive alors sur la deuxième question, la commune
    // déjà choisie ; « Retour » permet d'en changer.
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
      for (var i = 0; i < select.options.length; i++) if (select.options[i].value === slug) { select.value = slug; afficher(2); return; }
    }
    syncAutre();
    preselection();
    form.addEventListener('submit', function (e) {
      if (courant < NB) { e.preventDefault(); e.stopImmediatePropagation(); suivant(); return; }
      estimate();
      if (!valide(steps[NB - 1])) e.preventDefault();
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
