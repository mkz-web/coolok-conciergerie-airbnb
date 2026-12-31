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
    // Bouton d'audit de la page d'audit (ancre vers le formulaire) : la page ne change pas, le menu se referme.
    panel.addEventListener('click', function (e) { if (panel.classList.contains('is-open') && e.target.closest && e.target.closest('a[href^="#"]')) toggle.click(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('is-open')) { toggle.click(); toggle.focus(); } });
  }

  // Barre d'actions du téléphone : masquée tant que le héros, qui porte déjà ces actions, est à l'écran
  // (à 360 px elle recouvrait les boutons du premier écran, lecture des captures du 16/11/2026).
  var barre = $('.sticky-cta');
  // Le haut des guides est un .article-hero, qui porte lui aussi « Demandez votre audit » (lecture du 16/11/2026, second lot).
  var hero = $('.hero') || $('.article-hero');
  // Deux raisons de ranger la barre, lues ensemble : le héros à bouton est à l'écran, ou le formulaire qu'elle vise l'est.
  // Page à héros sans bouton (campagne) : le formulaire seul ne suffit pas, il faut que la saisie ait commencé (voir plus bas).
  var heroPorteBouton = false, heroVisible = false, saisieCommencee = false, formulaireVisible = false;
  var rangerBarre = function () { barre.classList.toggle('is-masquee', heroVisible || (formulaireVisible && (saisieCommencee || heroPorteBouton))); };
  // Seulement si le héros porte un bouton : sans lui (mentions légales, plan du site), la barre est la seule action du premier écran.
  if (barre && hero && hero.querySelector('.btn') && 'IntersectionObserver' in window) {
    heroPorteBouton = heroVisible = true;
    rangerBarre();
    // La même classe sur <html> range aussi, sur téléphone, la clé des cookies et le bouton de l'assistant, qui se
    // posaient sur « Contactez-nous » (lecture du 16/11/2026) ; le lien « Préférences cookies » du pied reste.
    document.documentElement.classList.add('hero-a-lecran');
    // L'observateur est gardé sur la barre par précaution. Mesure : barre cachée au premier écran, visible
    // une fois le héros passé, cachée en remontant (sonde-lot-cdp.mjs, Chrome qui rend la page, 16/11/2026).
    barre.observateurHero = new IntersectionObserver(function (e) {
      heroVisible = e[e.length - 1].isIntersecting;
      rangerBarre();
      document.documentElement.classList.toggle('hero-a-lecran', heroVisible);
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
    var commencerSaisie = function () { if (!saisieCommencee) { saisieCommencee = true; rangerBarre(); } };
    barre.observateurFormulaire = new IntersectionObserver(function (e) {
      formulaireVisible = e[e.length - 1].isIntersecting;
      rangerBarre();
      document.documentElement.classList.toggle('formulaire-a-lecran', formulaireVisible);
    });
    barre.observateurFormulaire.observe(formulaireVise);
    formulaireVise.addEventListener('focusin', commencerSaisie);
    formulaireVise.addEventListener('pointerdown', commencerSaisie);
    lienBarre.addEventListener('click', commencerSaisie);
  }

  // Outils pour agents IA (WebMCP, 13/12/2026) : chargés seulement dans un navigateur qui sait s'en servir.
  if ('modelContext' in document && $('script[data-agents]')) {
    import('/agents/webmcp.mjs').then(function (m) { return m.demarrer(); }).catch(function (err) { console.warn('WebMCP indisponible', err); });
    // L'accord pour être recontacté est un geste de la personne : la case que l'agent aurait cochée est vidée dès qu'il a
    // rempli le formulaire, et l'envoi reste bloqué tant qu'elle ne la coche pas elle-même.
    // Contrôle des champs repris par le script du site (noValidate) : celui de Chrome romprait l'appel de l'agent.
    var retirerAccord = function (e) {
      $$('form[toolname] input[name="consent"]').forEach(function (c) { c.checked = false; c.form.noValidate = true; });
      // Livret : deux accords facultatifs, et un téléphone qui ne se donne qu'avec l'accord de rappel.
      if (e && e.toolName && e.toolName !== 'preparer_demande_livret') return;
      $$('form[toolname][data-kind="livret"]').forEach(function (f) {
        f.noValidate = true;
        $$('input[type="checkbox"]', f).forEach(function (c) { c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); });
        var tel = $('input[name="telephone"]', f);
        if (tel) tel.value = '';
      });
    };
    if (document.modelContext.addEventListener) document.modelContext.addEventListener('toolactivated', retirerAccord);
    window.addEventListener('toolactivated', retirerAccord);
  }

  // Formulaires : envoi en JSON avec repli sur l'envoi natif
  function serialize(form) {
    var data = {};
    $$('input,select,textarea', form).forEach(function (el) {
      if (!el.name || /^(commune_saisie|adresse_saisie|adresse_hors_liste)$/.test(el.name)) return; // seuls leurs champs cachés partent
      if (el.type === 'radio') { if (el.checked) data[el.name] = el.value; return; }
      if (el.type === 'checkbox') data[el.name] = el.checked ? 'oui' : '';
      else data[el.name] = el.value;
    });
    data.url = location.href;
    data.referrer = document.referrer || '';
    return data;
  }
  // Résultat d'un envoi, transmis au compteur d'étapes du simulateur quand la page en a un (événement sur le formulaire).
  function resultatEnvoi(form, nom) {
    try { form.dispatchEvent(new CustomEvent('lead-resultat', { detail: nom })); } catch (e) { /* navigateur ancien : rien */ }
  }
  function showError(form, msg) {
    var p = $('.form-error', form);
    if (!p) { p = document.createElement('p'); p.className = 'form-error'; p.setAttribute('role', 'alert'); form.appendChild(p); }
    p.textContent = msg;
  }
  // Demande non enregistrée (panne réseau ou serveur) : la personne garde deux moyens de l'envoyer, sans rien retaper.
  function secours(form) {
    var d = serialize(form);
    var lignes = [['Prénom', d.prenom], ['Nom', d.nom], ['Téléphone', d.telephone], ['Adresse du logement', d.adresse], ['Commune', d.commune], ['Type de bien', d.type_bien], ['Chambres', d.chambres], ['Salles de bain', d.salles_de_bain], ['Situation', d.situation], ['Message', d.message]]
      .filter(function (l) { return l[1]; }).map(function (l) { return l[0] + " : " + l[1]; });
    var objet = form.getAttribute('data-kind') === 'simulateur' ? "Demande d'audit" : 'Demande depuis le site';
    showError(form, "Votre demande n'est pas partie. Réessayez, ou ");
    var p = $('.form-error', form);
    var liens = [
      ['mailto:contact@coolok.co?subject=' + encodeURIComponent(objet) + '&body=' + encodeURIComponent(lignes.join(String.fromCharCode(13, 10))), 'envoyez-la par e-mail, déjà remplie'],
      ['tel:+33673937501', 'appelez le 06 73 93 75 01']
    ];
    liens.forEach(function (l, i) {
      if (i) p.appendChild(document.createTextNode(', ou '));
      var a = document.createElement('a');
      a.href = l[0];
      a.textContent = l[1];
      p.appendChild(a);
    });
    p.appendChild(document.createTextNode('.'));
  }
  $$('form.lead-form').forEach(function (form) {
    var rendre = null;
    form.addEventListener('submit', function (e) {
      // Formulaire rempli par l'agent IA du navigateur (WebMCP) : il attend le résultat de l'envoi réel, rendu avant de
      // changer de page, même si la personne a d'abord oublié un champ. Sinon il reçoit une annulation et pourrait renvoyer.
      if (window.fetch && e.agentInvoked && typeof e.respondWith === 'function') {
        e.preventDefault();
        e.respondWith(new Promise(function (ok) { rendre = ok; }));
      }
      if (!form.checkValidity()) { form.reportValidity(); e.preventDefault(); return; }
      var duree = $('input[name="duree"]', form);
      if (duree) duree.value = String(Date.now() - t0);
      if (!window.fetch) return; // envoi natif
      e.preventDefault();
      var btn = $('button[type="submit"]', form);
      if (btn) { btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = 'Envoi en cours…'; }
      fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(serialize(form)) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, statut: r.status, j: j }; }); })
        .then(function (res) {
          if (res.ok && res.j && res.j.redirect) {
            resultatEnvoi(form, 'envoi_ok');
            if (rendre) rendre({ simulateur: "Demande d'audit envoyée à Coolok. Audit sous 48 h ouvrées.", livret: "Livret obtenu : la page qui s'ouvre donne le PDF et les règles qui ont changé depuis son relevé." }[form.getAttribute('data-kind')] || 'Demande envoyée à Coolok. Réponse sous 24 h ouvrées.');
            setTimeout(function () { location.href = res.j.redirect; }, rendre ? 600 : 0);
            return;
          }
          var err = new Error((res.j && res.j.error) || 'Envoi impossible');
          err.statut = res.statut;
          throw err;
        })
        .catch(function (err) {
          // Refus du serveur (4xx : lien dans le message, champ refusé, trop d'envois) ou échec (réseau, 5xx, réponse illisible).
          resultatEnvoi(form, err && err.statut >= 400 && err.statut < 500 ? 'envoi_refuse' : 'envoi_echec');
          if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label; }
          if (rendre) rendre('Demande NON envoyée : ' + err.message);
          // Refus : le serveur dit quoi corriger. Échec : la saisie reste en place, et l'e-mail proposé la reprend.
          if (err && err.statut >= 400 && err.statut < 500) showError(form, err.message);
          else secours(form);
        });
    });
  });

  // Livret (16/12/2026) : le téléphone n'apparaît, et n'est obligatoire, que si la personne demande un rappel. Un livret
  // obtenu envoie livret_demande à GA4 (après consentement seulement).
  $$('form[data-kind="livret"]').forEach(function (f) {
    var caseRappel = $('input[data-ouvre="telephone"]', f), bloc = $('.livret-tel', f);
    var tel = bloc && $('input', bloc);
    if (!caseRappel || !tel) return;
    var regler = function () { bloc.hidden = !caseRappel.checked; tel.required = caseRappel.checked; };
    caseRappel.addEventListener('change', regler);
    regler();
    f.addEventListener('lead-resultat', function (e) {
      if (!e || e.detail !== 'envoi_ok') return;
      if (typeof window.gtag === 'function') window.gtag('event', 'livret_demande', { page: location.pathname, transport_type: 'beacon' });
    });
  });

  // ---------- Cases de saisie avec propositions (motif « combobox » de l'ARIA APG)
  // Une liste sous la case, dans le flux de la page (rien ne passe sous une barre collante ni sous le clavier) ;
  // flèches haut et bas, Entrée pour choisir, Échap pour fermer ; au toucher, la proposition choisie garde le focus.
  function combo(input, choisir, valider) {
    var ul = document.getElementById(input.getAttribute('aria-controls'));
    var statut = document.getElementById(input.getAttribute('aria-describedby'));
    var c = { input: input, items: [], actif: -1 };
    c.statut = function (t) { if (statut) statut.textContent = t || ''; };
    c.fermer = function () { ul.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); c.actif = -1; };
    c.montrer = function (items, rendu) {
      c.items = items; c.actif = -1;
      ul.innerHTML = '';
      items.forEach(function (it, k) {
        var li = document.createElement('li');
        li.id = ul.id + '-' + k;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        var r = rendu(it);
        var b = document.createElement('strong'); b.textContent = r[0]; li.appendChild(b);
        if (r[1]) { var s = document.createElement('small'); s.textContent = r[1]; li.appendChild(s); }
        li.addEventListener('pointerdown', function (e) { e.preventDefault(); });
        li.addEventListener('click', function () { choisir(it, true); });
        ul.appendChild(li);
      });
      ul.hidden = !items.length;
      input.setAttribute('aria-expanded', items.length ? 'true' : 'false');
    };
    c.surligner = function (k) {
      var lis = $$('li', ul);
      if (!lis.length) return;
      c.actif = (k + lis.length) % lis.length;
      lis.forEach(function (li, j) { li.setAttribute('aria-selected', j === c.actif ? 'true' : 'false'); li.classList.toggle('actif', j === c.actif); });
      input.setAttribute('aria-activedescendant', lis[c.actif].id);
      if (lis[c.actif].scrollIntoView) lis[c.actif].scrollIntoView({ block: 'nearest' });
    };
    input.addEventListener('keydown', function (e) {
      var ouvert = !ul.hidden && c.items.length;
      if (e.key === 'ArrowDown' && ouvert) { e.preventDefault(); c.surligner(c.actif + 1); }
      else if (e.key === 'ArrowUp' && ouvert) { e.preventDefault(); c.surligner(c.actif - 1); }
      else if (e.key === 'Escape' && ouvert) { e.preventDefault(); c.fermer(); }
      else if (e.key === 'Enter') {
        e.preventDefault(); e.stopPropagation();
        if (ouvert) choisir(c.items[c.actif >= 0 ? c.actif : 0], true);
        else valider();
      }
    });
    input.addEventListener('blur', function () { setTimeout(c.fermer, 150); });
    return c;
  }
  var SANS_ACCENT = new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g');
  function norm(s) {
    return String(s || '').normalize('NFD').replace(SANS_ACCENT, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ')
      .replace(/(^| )ste( |$)/g, '$1sainte$2').replace(/(^| )st( |$)/g, '$1saint$2').trim();
  }
  var DEPTS = { 75: 'Paris', 77: 'Seine-et-Marne', 78: 'Yvelines', 91: 'Essonne', 92: 'Hauts-de-Seine', 93: 'Seine-Saint-Denis', 94: 'Val-de-Marne', 95: 'Val-d’Oise', 51: 'Marne' };
  function cpAffiche(c) { var l = String(c.cp || '').split(' ').filter(Boolean); return l.length === 1 ? l[0] : (l.length === 2 ? l.join(', ') : ''); }
  function nomAffiche(c) { var cp = cpAffiche(c); return c.n + ' (' + (cp || String(c.i).slice(0, 2)) + ')'; }

  function chercherCommunes(q, liste) {
    var t = norm(q);
    if (!t || !liste) return [];
    var serre = t.replace(/ /g, '');
    var chiffres = /^\d{2,5}$/.test(serre);
    var res = [];
    for (var k = 0; k < liste.length && res.length < 400; k++) {
      var c = liste[k], s = -1;
      if (chiffres) { if ((' ' + c.cp).indexOf(' ' + serre) >= 0) s = 0; }
      else if (c.k === t) s = -2;
      else if (c.k.indexOf(t) === 0) s = 0;
      else if ((' ' + c.k).indexOf(' ' + t) >= 0) s = 1;
      else if (c.k.replace(/ /g, '').indexOf(serre) === 0) s = 1;
      if (s !== -1) res.push([s, k, c]);
    }
    // Ordre : nom exact, début du nom, début d'un mot ; à égalité, la plus peuplée (ordre du fichier).
    res.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    return res.slice(0, 6).map(function (r) { return r[2]; });
  }
  function rendreCommune(c) { var cp = cpAffiche(c); return [c.n, (cp ? cp : 'plusieurs codes postaux') + ' · ' + (DEPTS[String(c.i).slice(0, 2)] || '')]; }
  function lireCommunes(l) { return l.map(function (x) { return { n: x[0], i: x[1], cp: x[2], k: norm(x[0]) }; }); }

  // Première question du simulateur posée sur l'accueil et dans les guides (24/12/2026) : la commune choisie ouvre le
  // simulateur à la question suivante. Un nom non reconnu y part tel quel, et le simulateur propose les communes proches.
  // La liste des communes n'est chargée qu'au premier geste dans la case.
  $$('[data-entree][data-liste]').forEach(function (bloc) {
    var input = $('input', bloc), lien = $('a.btn', bloc);
    var liste = null, demande = false, choisie = null;
    var c = combo(input, function (x) { choisie = x; input.value = nomAffiche(x); c.fermer(); lien.click(); }, function () { lien.click(); });
    function proposer() {
      choisie = null;
      if (!liste || !norm(input.value)) { c.fermer(); c.statut(''); return; }
      var r = chercherCommunes(input.value, liste);
      c.montrer(r, rendreCommune);
      c.statut(r.length ? '' : 'Aucune commune d’Île-de-France ne correspond. Vérifiez l’orthographe ou tapez le code postal.');
    }
    function charger() {
      if (demande || !window.fetch) return;
      demande = true;
      fetch(bloc.getAttribute('data-liste')).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (l) { liste = lireCommunes(l); if (document.activeElement === input) proposer(); }).catch(function () { demande = false; });
    }
    input.addEventListener('focus', charger);
    input.addEventListener('input', function () { charger(); proposer(); });
    lien.addEventListener('click', function () {
      var v = input.value.trim();
      var x = choisie;
      if (!x && liste && v) {
        var r = chercherCommunes(v, liste);
        if (r.length && (r.length === 1 || r[0].k === norm(v))) x = r[0];
      }
      var base = '/simulateur-locatif';
      if (x) lien.href = base + '#insee=' + x.i + '&ville=' + encodeURIComponent(x.n) + '&cp=' + encodeURIComponent(x.cp || '');
      else lien.href = base + (v ? '#ville=' + encodeURIComponent(v.slice(0, 80)) : '');
    });
  });
  // Entrée dans le simulateur, comptée par GA4 après consentement seulement.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('[data-entree] a') : null;
    if (a && typeof window.gtag === 'function') window.gtag('event', 'entree_simulateur', { emplacement: a.closest('[data-entree]').getAttribute('data-entree'), page: location.pathname, transport_type: 'beacon' });
  });

  // Test de libellés des boutons d'audit de l'accueil (31/12/2026, lib/libelles.js) : la variante affichée a été tirée
  // par le script de l'en-tête (attribut data-lv de la page). Le site compte, sans cookie ni stockage sur l'appareil,
  // la page vue, le clic sur un de ces boutons, puis l'arrivée sur le simulateur : la variante voyage dans le fragment
  // de tout lien vers le simulateur (« cta=<clé> »), que le visiteur ait cliqué un bouton ou répondu à la question du haut.
  var CLES_LV = ['audit', 'estimez', 'simulez', 'calculez'];
  var lv = document.documentElement.getAttribute('data-lv');
  if (lv && CLES_LV.indexOf(lv) !== -1 && $('.lv')) {
    var essaiLv = document.documentElement.hasAttribute('data-lv-essai') || /essai/.test(location.hash);
    var visiteLv = (essaiLv ? 'essai-' : '') + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-6);
    var envoyeesLv = {};
    var signalerLv = function (nom) {
      if (envoyeesLv[nom]) return;
      envoyeesLv[nom] = true;
      var corps = JSON.stringify({ visite: visiteLv, etape: nom, secondes: Math.round((Date.now() - t0) / 1000), page: location.pathname, adresse: location.href.split('#')[0], referent: document.referrer || '' });
      try {
        if (navigator.sendBeacon && navigator.sendBeacon('/api/etape', new Blob([corps], { type: 'text/plain' }))) return;
        fetch('/api/etape', { method: 'POST', body: corps, keepalive: true, credentials: 'omit' }).catch(function () {});
      } catch (e) { /* un comptage perdu ne doit jamais gêner le visiteur */ }
    };
    var vueLv = function () {
      if (document.visibilityState === 'hidden') return;
      document.removeEventListener('visibilitychange', vueLv);
      signalerLv('cta_vu_' + lv);
    };
    document.addEventListener('visibilitychange', vueLv);
    vueLv();
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var u;
      try { u = new URL(a.getAttribute('href'), location.href); } catch (x) { return; }
      if (u.origin !== location.origin || u.pathname !== '/simulateur-locatif') return;
      if ($('.lv', a)) signalerLv('cta_clic_' + lv);
      if (!/(^|[#&])cta=/.test(u.hash)) a.setAttribute('href', u.pathname + u.search + (u.hash ? u.hash + '&' : '#') + 'cta=' + lv + (essaiLv ? '&essai' : ''));
    });
  }

  // Simulateur à une question par écran (09/12/2026, d'après les meilleurs tunnels relevés : HostnFly, Airbnb,
  // Venture Harbour, NN/g ; note _build/tunnel-parfait-2026-12-09/). Écrans : commune, type, chambres, salles de bain,
  // situation, adresse, coordonnées. Un toucher sur une tuile passe à la question suivante ; au clavier, Espace choisit
  // et Entrée passe. La fourchette de la commune n'est pas montrée ; elle part dans le champ caché « estimation ».
  // Commune et adresse se saisissent avec propositions (09/12/2026) : toutes les communes d'Île-de-France (fichier
  // data-liste du build), puis les adresses de la Base Adresse Nationale de la commune choisie (/api/adresse du Worker).
  var sim = $('#simulateur');
  if (sim) {
    var communes = [];
    try { communes = JSON.parse(sim.getAttribute('data-communes') || '[]'); } catch (e) { communes = []; }
    var form = $('form', sim);
    var steps = $$('.sim-step', sim);
    var NB = steps.length;
    var retour = $('.sim-retour', sim);
    var numero = $('.sim-n', sim);
    var barreSim = $('.sim-barre span', sim);
    var courant = 1;
    var champCommune = $('input[name="commune"]', form);
    var champInsee = $('input[name="commune_insee"]', form);
    var champAdresse = $('input[name="adresse"]', form);
    var champAdresseId = $('input[name="adresse_id"]', form);
    var champLibre = $('input[name="adresse_libre"]', form);
    var saisieCommune = $('#sim-commune', form);
    var saisieAdresse = $('#sim-adresse', form);
    var caseLibre = $('.sim-libre input', form);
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
    // Réponse refusée à un écran (vide ou non reconnue) : signalée une fois par écran et par visite (10/12/2026).
    var REFUS = { 1: 'refus_commune', 2: 'refus_type', 3: 'refus_chambres', 4: 'refus_salles', 5: 'refus_situation', 6: 'refus_adresse', 7: 'refus_contact' };
    var etape = function () {};
    if (sim.hasAttribute('data-etapes')) {
      var visite = (/essai/.test(location.hash) ? 'essai-' : '') + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-6);
      var envoyees = {};
      etape = function (nom) {
        if (envoyees[nom]) return;
        envoyees[nom] = true;
        var corps = JSON.stringify({ visite: visite, etape: nom, secondes: Math.round((Date.now() - t0) / 1000), page: location.pathname, adresse: location.href.split('#')[0], referent: document.referrer || '' });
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
      // « bouton_vu » : la première question entière à l'écran (son titre et sa case de saisie).
      var cible = saisieCommune;
      if (cible && 'IntersectionObserver' in window) {
        var obs = new IntersectionObserver(function (entrees) {
          if (entrees.some(function (e) { return e.isIntersecting; })) { obs.disconnect(); etape('bouton_vu'); }
        }, { threshold: 0.5 });
        obs.observe(cible);
      }
      ['pointerdown', 'focusin', 'change'].forEach(function (t) { form.addEventListener(t, function () { etape('bouton_vu'); etape('premier_champ'); }); });
    }
    // Résultat de l'envoi (accepté, refusé par le serveur, en échec), émis par le gestionnaire commun des formulaires.
    form.addEventListener('lead-resultat', function (e) { if (e && e.detail) etape(e.detail); });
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
    // amener : remonte ou descend jusqu'au simulateur (rempli par un agent alors que la personne est ailleurs dans la page).
    function go(n, amener) {
      if (n < 1 || n > NB) return;
      signaler(n);
      if (n > 1) { etape('bouton_vu'); etape('premier_champ'); }
      for (var k = 2; k <= n; k++) if (NOMS[k]) etape(NOMS[k]);
      afficher(n);
      if (n === 6) preparerAdresse();
      // Replace le haut du simulateur sous ce qui masque le haut de l'écran (en-tête collant, bandeau de consentement
      // affiché en haut). Défilement instantané : un défilement progressif est annulé par la prise de focus qui suit.
      var masque = 0;
      [document.querySelector('.site-header'), document.querySelector('#iubenda-cs-banner .iubenda-cs-container')].forEach(function (el) {
        if (!el) return;
        var r = el.getBoundingClientRect();
        if (r.height > 0 && r.top < 1 && r.bottom > masque) masque = r.bottom;
      });
      var top = Math.max(0, sim.getBoundingClientRect().top + window.pageYOffset - masque - 16);
      if (amener || window.pageYOffset > top) {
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
      var insee = champInsee ? champInsee.value : '';
      var c = null;
      for (var i = 0; i < communes.length; i++) if (insee && communes[i].i === insee) c = communes[i];
      var detail = ' (' + val('type_bien') + ', ' + val('chambres') + ' ch.)';
      $('input[name="estimation"]', form).value = c ? c.n + ' : ' + (c.r || 'sans fourchette publiée') + detail : (champCommune.value || '?') + ' : hors base' + detail;
    }

    // Commune : la liste arrive par le fichier du build ; tant qu'elle manque (réseau coupé), le nom tapé est accepté tel quel.
    var liste = null, listeEchec = !window.fetch, apresListe = null;
    var cc = saisieCommune ? combo(saisieCommune, choisirCommune, suivant) : null;
    if (cc && window.fetch) {
      fetch(sim.getAttribute('data-liste')).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (l) {
        liste = lireCommunes(l);
        if (apresListe) apresListe();
      }).catch(function () { listeEchec = true; if (apresListe) apresListe(); });
    }
    function choisirCommune(c, avancer) {
      var avant = champInsee.value;
      champCommune.value = nomAffiche(c);
      champInsee.value = c.i;
      saisieCommune.value = nomAffiche(c);
      saisieCommune.setCustomValidity('');
      cc.fermer();
      cc.statut('');
      if (avant !== c.i) viderAdresse();
      if (avancer) setTimeout(function () { if (courant === 1) suivant(); }, 150);
    }
    function proposerCommunes() {
      champCommune.value = ''; champInsee.value = '';
      saisieCommune.setCustomValidity('');
      var v = saisieCommune.value;
      if (!norm(v)) { cc.fermer(); cc.statut(''); return; }
      if (listeEchec) { cc.fermer(); return; }
      if (!liste) { cc.statut('Chargement des communes…'); apresListe = proposerCommunes; return; }
      var r = chercherCommunes(v, liste);
      cc.montrer(r, rendreCommune);
      cc.statut(r.length ? '' : 'Aucune commune d’Île-de-France ne correspond. Vérifiez l’orthographe ou tapez le code postal.');
    }
    if (saisieCommune) saisieCommune.addEventListener('input', proposerCommunes);
    // Avant de passer à la question 2 : une commune choisie dans la liste. Un nom tapé en entier qui ne désigne qu'une
    // commune est accepté ; sans liste (réseau coupé), le nom tapé part tel quel.
    function controlerCommune() {
      if (!saisieCommune || champInsee.value) return;
      var v = saisieCommune.value.trim();
      if (!v) { saisieCommune.setCustomValidity(''); return; }
      if (listeEchec) { champCommune.value = v.slice(0, 80); saisieCommune.setCustomValidity(''); return; }
      var r = chercherCommunes(v, liste);
      if (r.length && (r.length === 1 || r[0].k === norm(v) || cpAffiche(r[0]) === v.replace(/\s/g, ''))) { choisirCommune(r[0], false); return; }
      saisieCommune.setCustomValidity(r.length ? 'Choisissez votre commune dans la liste proposée.' : 'Aucune commune d’Île-de-France ne correspond. Vérifiez l’orthographe ou tapez le code postal.');
    }

    // Adresse : propositions de la Base Adresse Nationale, limitées à la commune choisie, par le Worker (/api/adresse :
    // l'adresse IP du visiteur ne part pas chez l'IGN). Une adresse choisie dans la liste est contrôlée ; « Mon adresse
    // n'est pas proposée » laisse écrire librement (construction neuve), et la recherche en panne y bascule d'elle-même.
    var ca = saisieAdresse ? combo(saisieAdresse, choisirAdresse, suivant) : null;
    var requete = null, minuteurAdresse = null, echecsAdresse = 0;
    function viderAdresse() {
      if (!saisieAdresse) return;
      saisieAdresse.value = ''; champAdresse.value = ''; champAdresseId.value = '';
      saisieAdresse.setCustomValidity('');
      ca.fermer(); ca.statut('');
    }
    function libre() { return !!(caseLibre && caseLibre.checked); }
    function composerLibre() {
      var v = saisieAdresse.value.trim();
      champAdresse.value = v ? (v + ', ' + (champCommune.value || saisieCommune.value)).slice(0, 200) : '';
      champAdresseId.value = '';
    }
    function passerEnLibre(message) {
      if (caseLibre) caseLibre.checked = true;
      champLibre.value = 'oui';
      ca.fermer();
      composerLibre();
      ca.statut(message || '');
    }
    function preparerAdresse() {
      if (!saisieAdresse) return;
      if (!champInsee.value && !libre()) passerEnLibre('Écrivez l’adresse complète du logement.');
    }
    function rendreAdresse(f) {
      return f.type === 'housenumber' ? [f.nom, f.cp + ' ' + f.ville] : [f.nom, 'rue entière : ajoutez le numéro · ' + f.cp + ' ' + f.ville];
    }
    function choisirAdresse(f) {
      if (f.type !== 'housenumber') {
        // Une rue sans numéro : le nom de la rue reste dans la case, curseur devant, pour taper le numéro.
        saisieAdresse.value = ' ' + f.nom;
        champAdresse.value = ''; champAdresseId.value = '';
        ca.fermer();
        ca.statut('Ajoutez le numéro devant le nom de la rue.');
        saisieAdresse.focus();
        try { saisieAdresse.setSelectionRange(0, 0); } catch (e) { /* champ sans sélection */ }
        return;
      }
      saisieAdresse.value = f.label;
      champAdresse.value = f.label;
      champAdresseId.value = f.id;
      champLibre.value = '';
      saisieAdresse.setCustomValidity('');
      ca.fermer();
      ca.statut('Adresse trouvée.');
      var bouton = $('[data-next]', steps[5]);
      if (bouton) bouton.focus({ preventScroll: true });
    }
    function proposerAdresses() {
      champAdresse.value = ''; champAdresseId.value = '';
      saisieAdresse.setCustomValidity('');
      if (libre()) { composerLibre(); return; }
      var v = saisieAdresse.value.trim();
      clearTimeout(minuteurAdresse);
      if (requete) { requete.abort(); requete = null; }
      if (v.length < 3 || !champInsee.value) { ca.fermer(); ca.statut(''); return; }
      minuteurAdresse = setTimeout(function () {
        requete = typeof AbortController === 'function' ? new AbortController() : null;
        fetch('/api/adresse?q=' + encodeURIComponent(v) + '&citycode=' + encodeURIComponent(champInsee.value), { signal: requete ? requete.signal : undefined, credentials: 'omit' })
          .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
          .then(function (j) {
            if (libre()) return;
            var fs = (j && j.features) || [];
            echecsAdresse = 0;
            ca.montrer(fs, rendreAdresse);
            if (!fs.length) etape('adresse_introuvable');
            ca.statut(fs.length ? '' : 'Aucune adresse trouvée : vérifiez le numéro et la rue, ou cochez « Mon adresse n’est pas proposée ».');
          })
          .catch(function (e) {
            if (e && e.name === 'AbortError') return;
            // Le géocodage de l'IGN répond parfois en 9 à 18 s (mesuré le 09/12/2026) : un échec isolé laisse chercher
            // encore ; deux échecs de suite font passer en saisie libre.
            if (++echecsAdresse >= 2) { etape('adresse_panne'); passerEnLibre('La recherche d’adresse ne répond pas : écrivez l’adresse complète, elle sera vérifiée par Thierry.'); }
            else { etape('adresse_lente'); ca.fermer(); ca.statut('La recherche d’adresse est lente : continuez à taper, ou cochez « Mon adresse n’est pas proposée ».'); }
          });
      }, 200);
    }
    if (saisieAdresse) saisieAdresse.addEventListener('input', proposerAdresses);
    if (caseLibre) caseLibre.addEventListener('change', function () {
      champLibre.value = libre() ? 'oui' : '';
      saisieAdresse.setCustomValidity('');
      if (libre()) { etape('adresse_libre'); ca.fermer(); composerLibre(); ca.statut(''); } else proposerAdresses();
    });
    function controlerAdresse() {
      if (!saisieAdresse) return;
      var v = saisieAdresse.value.trim();
      if (!v) { saisieAdresse.setCustomValidity(''); return; }
      if (libre()) {
        composerLibre();
        saisieAdresse.setCustomValidity(/^\d{1,4}\s?(bis|ter|quater|[a-z])?[\s,]+\S{2,}/i.test(v) ? '' : 'Commencez par le numéro, puis le nom de la rue.');
        return;
      }
      if (champAdresseId.value) return;
      var nums = ca.items.filter(function (f) { return f.type === 'housenumber'; });
      if (nums.length === 1 && norm(nums[0].label).indexOf(norm(v)) === 0) { choisirAdresse(nums[0]); return; }
      saisieAdresse.setCustomValidity('Choisissez votre adresse dans la liste, ou cochez « Mon adresse n’est pas proposée ».');
    }

    // Signale le premier champ invalide d'un écran (une seule bulle, sur le bon champ).
    function valide(step) {
      var bad = $$('input,select,textarea', step).filter(function (el) { return !el.checkValidity(); })[0];
      if (bad) bad.reportValidity();
      return !bad;
    }
    function suivant() {
      if (courant === 1) controlerCommune();
      if (courant === 6) controlerAdresse();
      if (!valide(steps[courant - 1])) { etape(REFUS[courant]); return; }
      estimate();
      go(courant + 1);
    }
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
      if (e.key !== 'Enter' || courant >= NB || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'BUTTON' || e.target.classList.contains('sim-saisie')) return;
      e.preventDefault();
      suivant();
    });
    $$('[data-next]', form).forEach(function (b) { b.addEventListener('click', suivant); });
    if (retour) retour.addEventListener('click', function () { etape('retour'); go(courant - 1); });
    // Commune présélectionnée : paramètre ?commune=<slug> de l'adresse (annonces, liens), sinon la page commune du site
    // d'où vient le visiteur (référent du même hôte). Le visiteur arrive alors sur la deuxième question, la commune
    // déjà choisie ; « Retour » permet d'en changer.
    function preselection() {
      if (!champCommune || champInsee.value) return;
      var slug = '';
      // Réponses données sur une autre page du site (24/12/2026), lues dans le fragment puis retirées de l'adresse :
      // commune (nom de page) ou insee, ville et cp ; type de logement. Une ville seule est un nom non reconnu.
      var h = {};
      location.hash.slice(1).split('&').forEach(function (p) {
        var j = p.indexOf('=');
        if (j > 0) try { h[p.slice(0, j)] = decodeURIComponent(p.slice(j + 1)); } catch (e) { /* fragment illisible */ }
      });
      if ((h.commune || h.ville || h.cta) && window.history && history.replaceState) history.replaceState(null, '', location.pathname + location.search + (/essai/.test(location.hash) ? '#essai' : ''));
      // Visiteur venu de l'accueil pendant le test de libellés : la variante qu'il y a vue entre dans cette visite.
      if (CLES_LV.indexOf(h.cta) !== -1 && quandVisible) quandVisible(function () { etape('cta_arrive_' + h.cta); });
      var ouvrir = function () {
        var r = /^(appartement|maison)$/.test(h.type || '') ? $('input[name="type_bien"][value="' + h.type + '"]', form) : null;
        if (r) r.checked = true;
        var n = r ? 3 : 2;
        afficher(n);
        // Une réponse donnée sur la page d'avant compte comme telle dans le compteur d'étapes.
        if (quandVisible && (h.commune || h.ville)) quandVisible(function () { etape('bouton_vu'); etape('premier_champ'); for (var k = 2; k <= n; k++) if (NOMS[k]) etape(NOMS[k]); });
      };
      if (h.ville && /^(\d{5}|2[AB]\d{3})$/.test(h.insee || '')) { choisirCommune({ n: h.ville.slice(0, 80), i: h.insee, cp: (h.cp || '').slice(0, 200) }, false); ouvrir(); return; }
      if (h.ville) { saisieCommune.value = h.ville.slice(0, 80); proposerCommunes(); return; }
      var m = h.commune ? [0, h.commune] : /[?&]commune=([a-z0-9-]+)(?:&|$)/.exec(location.search);
      if (m) slug = m[1];
      else {
        var ref = document.referrer || '';
        var ici = location.protocol + '//' + location.host;
        if (ref.indexOf(ici + '/') === 0) {
          var chemin = ref.slice(ici.length).split(/[?#]/)[0].replace(/\/$/, '');
          for (var k = 0; k < communes.length; k++) if (communes[k].u === chemin) slug = communes[k].s;
        }
      }
      for (var i = 0; i < communes.length; i++) if (slug && communes[i].s === slug && communes[i].i) { choisirCommune(communes[i], false); ouvrir(); return; }
    }
    preselection();

    // Simulateur rempli par l'agent IA du navigateur (WebMCP, 16/12/2026). Il écrit dans les cases sans passer par les
    // écrans : la commune et l'adresse sont rapprochées des listes comme pour un visiteur, puis le simulateur s'ouvre sur
    // le premier écran à compléter, sinon sur le dernier, avec le rappel de toutes les réponses à relire. Rien ne part :
    // la personne coche son accord et envoie.
    function rappelAgent() {
      var dernier = steps[NB - 1];
      var p = $('.sim-relire', dernier);
      if (!p) { p = document.createElement('p'); p.className = 'callout callout-info sim-relire'; p.setAttribute('role', 'status'); dernier.insertBefore(p, $('.form-row', dernier)); }
      var choix = ['type_bien', 'chambres', 'salles_de_bain', 'situation'].map(function (nom) {
        var el = $('input[name="' + nom + '"]:checked', form);
        var t = el ? $('strong', el.parentNode).textContent.toLowerCase() : '';
        if (nom === 'chambres' && el && el.value !== '0') t += el.value === '1' ? ' chambre' : ' chambres';
        if (nom === 'salles_de_bain') t += el && el.value === '1' ? ' salle de bain' : ' salles de bain';
        return t;
      });
      var fine = String.fromCharCode(160); // espace insécable : la ponctuation ne passe jamais seule à la ligne
      p.textContent = 'Rempli par votre assistant, à relire' + fine + ': ' + [champAdresse.value || champCommune.value].concat(choix).join(', ') + '. Pour corriger, touchez «' + fine + 'Retour' + fine + '».';
    }
    function ouvrirPourRelire() {
      var n = 1;
      while (n < NB && $$('input', steps[n - 1]).every(function (el) { return el.checkValidity(); })
        && (n !== 1 || champCommune.value) && (n !== 6 || champAdresse.value)) n++;
      estimate();
      if (n === NB) rappelAgent();
      go(n, true);
    }
    function remplirParAgent() {
      var rue = saisieAdresse.value.trim();
      clearTimeout(minuteurAdresse);
      if (libre()) { caseLibre.checked = false; champLibre.value = ''; }
      controlerCommune();
      if (!champInsee.value) { ouvrirPourRelire(); return; }
      // Changer de commune vide l'adresse : celle de l'agent est remise avant d'être cherchée.
      if (saisieAdresse.value !== rue) saisieAdresse.value = rue;
      if (rue.length < 3) { ouvrirPourRelire(); return; }
      fetch('/api/adresse?q=' + encodeURIComponent(rue) + '&citycode=' + encodeURIComponent(champInsee.value), { credentials: 'omit' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (j) {
          var fs = (j && j.features) || [];
          var debut = norm(rue).split(' ')[0];
          var nums = fs.filter(function (f) { return f.type === 'housenumber' && norm(f.nom).split(' ')[0] === debut; });
          var justes = nums.filter(function (f) { return norm(rue).indexOf(norm(f.nom)) === 0; });
          if (justes.length === 1 || nums.length === 1) choisirAdresse(justes[0] || nums[0]);
          else { ca.montrer(fs, rendreAdresse); ca.statut(fs.length ? 'Choisissez votre adresse dans la liste.' : 'Aucune adresse trouvée : vérifiez le numéro et la rue, ou cochez « Mon adresse n’est pas proposée ».'); }
        })
        .catch(function () { passerEnLibre('La recherche d’adresse ne répond pas : relisez l’adresse, elle sera vérifiée par Thierry.'); controlerAdresse(); })
        .then(ouvrirPourRelire);
    }
    if ('modelContext' in document && form.hasAttribute('toolname') && saisieCommune && saisieAdresse) {
      var dernierAppel = 0;
      var surAppel = function (e) {
        if (e.toolName && e.toolName !== form.getAttribute('toolname')) return;
        if (Date.now() - dernierAppel < 500) return; // l'événement arrive par le document et par la fenêtre
        dernierAppel = Date.now();
        // Une commune absente de la liste tant qu'elle se charge : on attend le fichier avant de la chercher.
        if (liste || listeEchec) remplirParAgent(); else apresListe = remplirParAgent;
      };
      if (document.modelContext.addEventListener) document.modelContext.addEventListener('toolactivated', surAppel);
      window.addEventListener('toolactivated', surAppel);
    }

    form.addEventListener('submit', function (e) {
      if (courant < NB) { e.preventDefault(); e.stopImmediatePropagation(); suivant(); return; }
      estimate();
      if (!valide(steps[NB - 1])) { e.preventDefault(); etape(REFUS[NB]); }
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

  // Barre « Résumer avec l'IA » des guides (16/12/2026) : un événement par assistant cliqué, resume_ia_claude,
  // resume_ia_chatgpt, resume_ia_perplexity, resume_ia_google ou resume_ia_grok. gtag n'existe qu'après consentement.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[data-resume-ia]') : null;
    if (!a) return;
    var nom = 'resume_ia_' + a.getAttribute('data-resume-ia');
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: nom });
    if (typeof window.gtag === 'function') window.gtag('event', nom, { page: location.pathname, transport_type: 'beacon' });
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
