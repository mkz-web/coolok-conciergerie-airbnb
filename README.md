# Coolok, conciergerie Airbnb en Île-de-France : le site et son générateur

> Code © MKZ Consulting, contenus, textes et images © Coolok Services, à l'exception des photos de lieux publiées par leurs auteurs sous licence libre, listées avec leur auteur, leur licence et leur source dans `content/credits-photos.json` et créditées sur chaque page qui les affiche. Tous droits réservés pour le reste : ce dépôt est public pour la transparence et la référence, il n'accorde aucune licence de réutilisation du code ni des contenus. Site en production : https://www.coolok.co

Ce dépôt contient le site de [Coolok](https://www.coolok.co), conciergerie Airbnb et location courte durée en Île-de-France, et le générateur statique qui le produit. La première partie présente l'entreprise, son offre et ses pages. La seconde documente le code : générateur Node sans aucune dépendance, contrôles de livraison bloquants, déploiement sur Cloudflare Workers.

## Coolok en bref

Coolok Services est une conciergerie de meublés de tourisme basée à Joinville-le-Pont, dans le Val-de-Marne, fondée par Thierry Moraldo, investisseur immobilier depuis plus de dix ans et propriétaire bailleur avant d'être concierge. Coolok s'occupe de votre logement sur Airbnb et Booking.com dans les huit départements d'Île-de-France, avec un ancrage fort autour de Disneyland Paris et du Val d'Europe, dans le Val-de-Marne, à Versailles et à Fontainebleau, ainsi qu'à Reims.

Les repères affichés sur le site :

- Une commission unique de 20 % HT des revenus encaissés, tout compris, payée au résultat : pas de revenus, pas de commission.
- Une note Google de 4,8 sur 5 pour 22 avis, relevée le 11 octobre 2026 (registre : org.rating de content/site.json, que le build impose à tout texte qui cite un nombre d'avis).
- Un audit chiffré du logement sous 48 heures, gratuit et sans engagement, réalisé par le fondateur.
- Tous les clients de Coolok sont Superhôtes sur Airbnb.
- Plus 40 % de revenus en moyenne face à une location pilotée en solo, selon les relevés de Coolok.

Pour en savoir plus sur l'équipe : [qui sommes-nous](https://www.coolok.co/qui-sommes-nous) et [les logements que Coolok fait vivre](https://www.coolok.co/logements).

## Ce que Coolok prend en charge

Le parcours d'un propriétaire tient en trois étapes.

1. **Vous recevez votre audit chiffré sous 48 h.** Vous renseignez votre commune et votre logement en deux minutes, puis Thierry vous rappelle avec un audit réel du marché, la réglementation de votre commune et ce qu'il faut préparer.
2. **Coolok prépare l'annonce et le logement.** Photos professionnelles, annonce rédigée, équipements et linge conseillés, boîtier à clé connecté, diffusion sur Airbnb et Booking.com avec calendriers synchronisés par Beds24, grille de prix construite sur les données de votre marché local.
3. **Vous encaissez, Coolok travaille.** Sélection des voyageurs, assistance 24/7, ménage et linge entre chaque séjour, maintenance, échanges avec les voyageurs.

Tout est compris dans la commission :

- Annonce rédigée et photos professionnelles
- Diffusion Airbnb et Booking.com, calendriers synchronisés
- Tarification dynamique ajustée en temps réel, orchestrée avec PriceLabs à partir des données de marché AirDNA
- Sélection et messages avec les voyageurs
- Accueil, boîtiers connectés Igloohome ou TTLock, assistance 24/7
- Ménage professionnel et linge hôtelier entre chaque séjour
- Maintenance et petites réparations coordonnées avec des artisans qualifiés
- Suivi de la réglementation et conformité : numéro d'enregistrement, changement d'usage, loi Le Meur
- Accès à votre tableau de bord 24/7
- Vos dates bloquées quand vous le souhaitez

Ce que Coolok ne fait pas : ni prestation à la carte (pas de ménage seul, pas d'accueil seul), ni location longue durée, ni bail mobilité, ni intermédiation immobilière. Coolok refuse les logements que la réglementation locale ne permet pas d'exploiter, même quand le propriétaire insiste. Le détail est sur la page [services de conciergerie Airbnb](https://www.coolok.co/services).

## Une commission unique de 20 % HT, payée au résultat

- 20 % HT des revenus que votre logement encaisse réellement, sans frais d'entrée ni forfait mensuel.
- Le ménage est facturé au voyageur selon la typologie du logement.
- Le contrat court sur douze mois, le temps d'une saison complète : c'est la durée nécessaire pour construire l'historique de réservations et les avis qui font monter une annonce.
- À titre de comparaison, sur 17 conciergeries actives en France qui publient leur tarif, relevées le 4 novembre 2026, les taux vont de 12 à 30 %, et 10 affichent 20 %.

Le [simulateur de revenus Airbnb](https://www.coolok.co/simulateur-locatif) donne en quelques questions, sans adresse exacte, la fourchette de revenus observée dans votre commune, puis Thierry envoie l'audit chiffré sous 48 h, pour lequel l'adresse du logement est demandée. Le détail des prix, ce qui est inclus et des exemples chiffrés : [page tarifs](https://www.coolok.co/tarifs).

## Où Coolok intervient

Chaque page de zone porte ses propres données : prix par nuit observé, taux d'occupation et revenu mensuel estimé (données AirDNA croisées avec les plateformes, juillet 2026), réglementation relevée commune par commune sur les sources officielles en septembre 2026, faits locaux sourcés et datés, questions fréquentes locales. Le catalogue complet est sur la page [conciergerie Airbnb en Île-de-France, département par département](https://www.coolok.co/conciergerie-airbnb-ile-de-france).

| Département | Page | Communes |
|---|---|---|
| Seine-et-Marne (77) | [Conciergerie Airbnb en Seine-et-Marne](https://www.coolok.co/conciergerie-airbnb-seine-et-marne) | [Chessy](https://www.coolok.co/conciergerie-airbnb-chessy), [Serris](https://www.coolok.co/conciergerie-airbnb-serris), [Magny-le-Hongre](https://www.coolok.co/conciergerie-airbnb-magny-le-hongre), [Bailly-Romainvilliers](https://www.coolok.co/conciergerie-airbnb-bailly-romainvilliers), [Bussy-Saint-Georges](https://www.coolok.co/conciergerie-airbnb-bussy-saint-georges), [Chalifert](https://www.coolok.co/conciergerie-airbnb-chalifert), [Fontainebleau](https://www.coolok.co/conciergerie-airbnb-fontainebleau), [Melun](https://www.coolok.co/conciergerie-airbnb-melun) |
| Val-de-Marne (94) | [Conciergerie Airbnb dans le Val-de-Marne](https://www.coolok.co/conciergerie-airbnb-val-de-marne) | [Vincennes](https://www.coolok.co/conciergerie-airbnb-vincennes), [Saint-Mandé](https://www.coolok.co/conciergerie-airbnb-saint-mande), [Joinville-le-Pont](https://www.coolok.co/conciergerie-airbnb-joinville-le-pont), [Nogent-sur-Marne](https://www.coolok.co/conciergerie-airbnb-nogent-sur-marne), [Saint-Maur-des-Fossés](https://www.coolok.co/conciergerie-airbnb-saint-maur-des-fosses), [Charenton-le-Pont](https://www.coolok.co/conciergerie-airbnb-charenton-le-pont), [Saint-Maurice](https://www.coolok.co/conciergerie-airbnb-saint-maurice), [Maisons-Alfort](https://www.coolok.co/conciergerie-airbnb-maisons-alfort), [Alfortville](https://www.coolok.co/conciergerie-airbnb-alfortville), [Ivry-sur-Seine](https://www.coolok.co/conciergerie-airbnb-ivry-sur-seine), [Villejuif](https://www.coolok.co/conciergerie-airbnb-villejuif), [Chennevières-sur-Marne](https://www.coolok.co/conciergerie-airbnb-chennevieres-sur-marne) |
| Seine-Saint-Denis (93) | [Conciergerie Airbnb en Seine-Saint-Denis](https://www.coolok.co/conciergerie-airbnb-seine-saint-denis) | [Montreuil](https://www.coolok.co/conciergerie-airbnb-montreuil), [Pantin](https://www.coolok.co/conciergerie-airbnb-pantin) |
| Hauts-de-Seine (92) | [Conciergerie Airbnb dans les Hauts-de-Seine](https://www.coolok.co/conciergerie-airbnb-hauts-de-seine) | [Clichy](https://www.coolok.co/conciergerie-airbnb-clichy), [Vanves](https://www.coolok.co/conciergerie-airbnb-vanves), [Asnières-sur-Seine](https://www.coolok.co/conciergerie-airbnb-asnieres-sur-seine) |
| Yvelines (78) | [Conciergerie Airbnb dans les Yvelines](https://www.coolok.co/conciergerie-airbnb-yvelines) | [Versailles](https://www.coolok.co/conciergerie-airbnb-versailles), [Saint-Germain-en-Laye](https://www.coolok.co/conciergerie-airbnb-saint-germain-en-laye) |
| Paris (75) | [Conciergerie Airbnb à Paris : ce qui reste possible](https://www.coolok.co/conciergerie-airbnb-paris) | intra-muros, au cas par cas selon la réglementation |
| Essonne (91) | [Conciergerie Airbnb en Essonne](https://www.coolok.co/conciergerie-airbnb-essonne) | grande couronne sud |
| Val-d'Oise (95) | [Conciergerie Airbnb dans le Val-d'Oise](https://www.coolok.co/conciergerie-airbnb-val-d-oise) | grande couronne nord |
| Marne (51) | [Conciergerie à Reims](https://www.coolok.co/conciergerie-airbnb-reims) | Reims, au pied de la cathédrale |

La page dédiée au Val d'Europe, à Marne-la-Vallée et à Disneyland Paris : [conciergerie Airbnb au Val d'Europe](https://www.coolok.co/conciergerie-airbnb-val-d-europe).

## Les guides de la location courte durée

Neuf guides écrits pour les propriétaires, chiffrés et sourcés, avec le mot du fondateur et une FAQ :

- [Conciergerie location courte durée et saisonnière : le guide complet 2026](https://www.coolok.co/blog/conciergerie-courte-duree)
- [Tarif d'une conciergerie Airbnb : ce que vous payez vraiment](https://www.coolok.co/blog/tarif-conciergerie-airbnb)
- [Meilleure conciergerie Airbnb : les 10 questions à poser avant de signer](https://www.coolok.co/blog/meilleure-conciergerie-airbnb)
- [Loi Le Meur : ce qui change vraiment pour votre location courte durée](https://www.coolok.co/blog/loi-le-meur)
- [Location courte durée : les nouvelles règles 2026 et la règle des 90 jours](https://www.coolok.co/blog/lcd-guide-complet)
- [DPE et Airbnb : obligatoire ou pas ? Le vrai calendrier](https://www.coolok.co/blog/dpe-airbnb)
- [Rentabilité Airbnb en Île-de-France : brut, net, cashflow](https://www.coolok.co/blog/rentabilite-airbnb-ile-de-france-methode)
- [Investissement locatif Airbnb : réussir en Île-de-France en 2026](https://www.coolok.co/blog/investir-location)
- [Location courte durée à Paris : les règles 2026 et où va la rentabilité](https://www.coolok.co/blog/location-paris-courte-duree)

Tous les guides : [www.coolok.co/blog](https://www.coolok.co/blog).

## Contact

- Téléphone : 06 73 93 75 01, WhatsApp sur le même numéro
- Email : contact@coolok.co
- Rendez-vous de 30 minutes avec le fondateur et formulaire : [page contact](https://www.coolok.co/contact)
- Coolok Services SASU, 4 avenue Oudinot, 94340 Joinville-le-Pont

## Le dépôt : un site statique sans dépendance, déployé sur Cloudflare Workers

Site www.coolok.co en HTML statique, généré par un script Node sans aucune dépendance et servi par le Worker Cloudflare `coolok`, en production depuis le 11 octobre 2026. Version de développement : https://coolok-dev.mkzcons.workers.dev/ (Worker `coolok-dev`, fermée aux robots, canonicals pointant vers www.coolok.co).

## Démarrer

```bash
node build.js --env dev
```

Le build écrit `dist/` (HTML, sitemap, robots, llms.txt, llms-full.txt, _headers, _redirects, manifest.json) et refuse de livrer si une règle est violée. Pour publier sur le site de développement :

```bash
node deploy.js --name coolok-dev
```

Le déploiement lit la variable d'environnement `CLOUDFLARE_API_TOKEN_COOLOK` et l'identifiant de compte Cloudflare (option `--account`, variable `CLOUDFLARE_ACCOUNT_ID_COOLOK`, ou fichier local `.deploy.json` ignoré par git), envoie `dist/` en assets statiques et met à jour le Worker. Ajouter `--no-subdomain` pour ne pas retoucher l'URL workers.dev, `--secret CLE=VALEUR` pour poser un secret.

## Ce que le build refuse (échec en code 1)

| Contrôle | Seuil |
|---|---|
| Title | 65 caractères au plus |
| Meta description | 160 caractères au plus |
| H1 | exactement un par page |
| Expression « gestion locative » | interdite (carte professionnelle non détenue) |
| Tiret long ou demi-cadratin | interdits |
| Tutoiement | interdit (le site vouvoie) |
| Libellé d'action à l'infinitif (bouton, lien de carte, bouton de l'assistant) | interdit : impératif et vouvoiement, « Estimez vos revenus » et non « Estimer mes revenus » (11 novembre 2026) ; les libellés nominaux (« Tous les guides », « Retour ») restent |
| Ancien tarif « à partir de 14 % » | interdit |
| Lien interne | doit exister dans le site |
| Image | le fichier doit exister dans `assets/img` |
| Action (lien vers le simulateur ou le contact, téléphone, e-mail, WhatsApp, rendez-vous, formulaire ; un bouton vers une autre page ne compte pas) | au moins une tous les 8 000 caractères de texte |
| JSON-LD | valide, et conforme aux règles Search Console (ItemList à items complets, BreadcrumbList, FAQPage, Article) |
| FAQ d'article | au moins une question en ### sous le H2 FAQ, sinon ni accordéon ni FAQPage |
| Valeur non convertie en texte | interdite (« [object Object] ») |
| Adresse web brute dans le texte | interdite (illisible, et insécable elle casse la mise en page mobile) |
| Balise HTML échappée visible | interdite (« <strong> » affiché en toutes lettres) |
| Acronyme ou nom de domaine accentué | interdits (« INSée », « sante.defense.gouv.fr ») |
| Phrase coupée sur un mot-outil | interdite (« 41,7 % de. ») |
| Bandeau de consentement (`tracking.iubendaConfig`) | boutons Accepter, Refuser et Personnaliser, choix par finalité, aucune croix qui vaille consentement, bouton de préférences permanent, choix conservé 6 mois au plus, nouveau consentement si la politique change |
| Traceur dans une page de production (GA4, GTM, Clarity, Hotjar, Meta) | bloqué avant consentement (`type="text/plain"`, classe `_iub_cs_activate`, `data-iub-purposes`), pixel Meta et conteneur GTM en finalité Marketing (5), lien « Préférences cookies » présent |

Avertissements non bloquants : page de moins de 300 mots, FAQ de moins de 4 questions, image sans alt, première action après 1 500 caractères, date 2025 non contextualisée.

Typographie posée par le build (fonction `insecables` de `build.js`, depuis le 12 novembre 2026) : une espace insécable avant « : ; ! ? », après « et avant », et entre un nombre et « € » ou « % », dans le seul texte affiché entre les balises (jamais dans un script, un style, du code ni un attribut, donc ni le JSON-LD ni la meta description). Le contenu s'écrit avec des espaces ordinaires. Raison : sans elle, un titre de carte ou une entrée de sommaire commençait sa deuxième ligne par « : ».

Photos des héros en haute définition (depuis le 12 novembre 2026) : une photo du registre `content/credits-photos.json` peut porter une variante plus large (champs `varianteHd`, `largeurHd`, `hauteurHd`), que le gabarit sert en `srcset` (`srcsetHd` de `templates/blocks.js`, `sizes` « 480 px au-delà de 900 px, 92vw en dessous »). Le navigateur ne la charge que si l'écran en a besoin : un héros affiché sur 707 px à 768 px en densité 2 demande 1 061 px, alors que les fichiers de base, plafonnés à 120 Ko à leur récupération, font 864 à 1 020 px. Les 22 variantes de 1 200 px (WebP qualité 78, 168 à 380 Ko) viennent de `_build/images-hd/agrandir-photos-commons.mjs` du dossier client : licence relue sur Commons, même photo au même format exigés. Le build refuse une variante absente ou pas plus large que la base.

## Recette avant toute livraison

La recette se juge sur un build de PRODUCTION écrit hors du dépôt : le build de dev pose `noindex` partout et produit une erreur par page. Commande complète, à lancer depuis PowerShell (Git Bash réécrit les arguments qui commencent par une barre) :

```powershell
node build.js --env prod --out "$env:TEMP\coolok-dist-prod"
node check-duplication.js --dist "$env:TEMP\coolok-dist-prod"
node "$env:USERPROFILE\.claude\skills\livraison-web\scripts\verify-livraison.js" --local "$env:TEMP\coolok-dist-prod" "--noindex=/merci-contact,/merci-simulateur" "--cta=(^|/)(contact|simulateur-locatif)/?($|[?#])|calendly\.com|^tel:|^mailto:|wa\.me"
```

Deux réglages propres à Coolok, à garder tels quels dans chaque recette :

- `--cta` : sur ce site, le simulateur de revenus EST l'action principale (événement clé GA4 `simulateur_complete`), le motif par défaut du script ne le compte pas. Mesuré le 25/09/2026 sur le même build : 42 erreurs au motif par défaut, 19 au motif Coolok, dont 13 pages géographiques réellement au-delà de 8 000 caractères sans action. Toujours comparer un avant et un après au même motif.
- `--noindex` : `/merci-contact` et `/merci-simulateur` sont volontairement hors index (pages de conversion GA4, absentes du sitemap). L'option rend leur `noindex` obligatoire : s'il disparaît, la recette sort en erreur.

Le bandeau de consentement ne se juge qu'en production (le build de dev ne charge ni iubenda ni traceur) et dans un navigateur à l'état vierge, aucun cookie ni stockage : avant tout choix, aucune requête vers googletagmanager.com, clarity.ms, hotjar.com ou facebook.net ; « Refuser » ne charge rien et fait apparaître le bouton de préférences ; « Mesure » seule charge GA4, Clarity et Hotjar ; le lien « Préférences cookies » du pied de page rouvre le panneau. Finalités iubenda : 4 = Mesure, 5 = Marketing ; un script à plusieurs finalités ne part que si toutes sont acceptées. La finalité Marketing n'apparaît dans le panneau que si la politique iubenda déclare un service publicitaire.

Résultat attendu au 25/09/2026 : 0 erreur, 1 attention (la page 404 n'a pas de JSON-LD, ce qui est normal). `check-duplication.js` mesure ce que deux pages du même type partagent réellement, hors blocs communs par construction (tarif, avis, bandes et rappels d'action, relance de fin de FAQ, grilles de liens). Le seuil de recette est de 30 % : au-delà, le script sort en code 1. Mesure de référence sur l'ancien site : 63 % entre communes et 81 % entre départements ; sur ce site au 25/09/2026, 11,8 % entre communes, 5,4 % entre départements, 6,1 % entre guides.

Passe mobile : à 375 px, `scrollWidth` égal à la largeur de l'écran sur chaque page, cibles d'au moins 44 px, et au plus 5 000 px entre deux liens d'action (correction obligatoire au-delà de 6 000). Après un déploiement, comparer l'ETag servi au sha256 tronqué à 32 caractères du fichier de `dist` avant de mesurer, depuis le client qui mesure.

## Arborescence

```
site/
  build.js              générateur (entrée unique)
  deploy.js             déploiement Cloudflare Workers, sans wrangler
  CONTENT-SCHEMA.md     contrat de contenu : types de pages, blocs, champs (à lire avant d'écrire)
  content/
    site.json           identité, navigation, footer, tarifs, témoignages, partenaires, redirections, tracking
    pages/*.json        accueil, services, tarifs, simulateur, contact, équipe, logements, blog, hub, légal, merci, 404
    communes/*.json     26 communes + Fontainebleau et Melun
    departements/*.json 8 départements
    zones/*.json        zone Val d'Europe et Marne-la-Vallée
    articles/*.md       guides (Markdown + frontmatter)
  lib/                  html.js (échappement, slugs), md.js (Markdown), schema.js (JSON-LD + validateur)
  templates/            layout.js (head, header, footer), blocks.js (bibliothèque de blocs), pages.js (composition par type)
  assets/css/site.css   feuille de style unique, mobile first, sans police web externe
  assets/js/site.js     menu, formulaires, simulateur (la navigation fonctionne sans JavaScript, pas les formulaires)
  assets/img/           images optimisées en WebP (heros, articles, logements, partenaires, logo)
  worker/index.js       Worker : assets, redirections 301, en-têtes de sécurité, API des formulaires
  dist/                 sortie du build (jamais éditée à la main)
```

## Dépôt git

Le dossier `site/` est un dépôt git depuis le 9 septembre 2026 (branche `main`, identité d'auteur locale MKZ, `dist/` ignoré car régénéré par le build, fins de ligne LF forcées par `.gitattributes`). Aucun dépôt distant configuré à ce jour. Le dossier client parent, lui, n'est pas un dépôt : il porte le `.env` et les documents du client.

Date de modification des pages (`lastmod` du sitemap, `dateModified` du JSON-LD) : celle du dernier commit qui a touché le fichier de contenu, la date du jour tant qu'il n'est pas commité. Un commit dont le titre porte `[forme]` (libellés de boutons, typographie, aucune information neuve) ne la fait pas bouger : la page garde la date de son dernier changement de fond, et Google continue de croire un `lastmod` qui ne bouge qu'à bon escient. Le marqueur ne vaut qu'une fois commité : avant le commit, le build date encore la page du jour.

## Formulaires et leads

Le Worker expose `POST /api/lead`. Chaque demande est écrite dans la table Softr « Leads site » (identifiants de base et de table dans les secrets du Worker), visible dans le studio Softr de Coolok, puis le visiteur est redirigé vers `/merci-contact` ou `/merci-simulateur`, pages qui déclenchent les événements clés GA4 déjà configurés.

Secrets attendus sur le Worker : `SOFTR_API_KEY`, `SOFTR_DB`, `SOFTR_TABLE`, `SOFTR_FIELDS` (correspondance champ vers identifiant Softr), et facultativement `LEAD_WEBHOOK` pour une notification par email. Un pot de miel bloque les robots sans message d'erreur, et le consentement est obligatoire.

Origine de chaque demande (depuis le 7 novembre 2026) : le Worker écrit dans la colonne « Origine » d'où vient la demande, lue sur l'adresse de la page qui envoie le formulaire (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `gclid`, `gbraid`, `wbraid`, `fbclid`, `msclkid`) et sur son référent. Valeurs : Google Ads, Microsoft Ads, Meta Ads, Campagne suivi de la régie (autre `utm_source` payant, ou sous-domaine de campagne), « Campagne, source non précisée » (sous-domaine de campagne sans paramètre), ChatGPT, Perplexity, Claude, Gemini, Copilot, Le Chat de Mistral, Recherche Google, Recherche Bing, Autre moteur de recherche, Facebook ou Instagram, LinkedIn, Lien suivi de la source (UTM non payant), Lien externe, Site ; le nom de campagne et d'annonce (`utm_campaign`, `utm_content`) suit entre parenthèses. Le sous-domaine de campagne vaut annonce payante même sans `utm_medium`. Rien n'est déposé ni lu chez le visiteur : sur www.coolok.co, un visiteur arrivé par une annonce qui change de page avant d'envoyer sort en « Site ». Source et campagne ne gardent que lettres, chiffres, espaces, tirets et tirets bas, parce que l'e-mail de notification les affiche dans son objet, où un point ou une barre ferait un lien cliquable ; pour la même raison, le champ caché `page`, affiché dans l'e-mail, refuse les liens comme le message (sauf vers le site). Fonction `origineLead` de `worker/index.js` ; la colonne n'est écrite que si `SOFTR_FIELDS` porte la clé `origine`.

Champs obligatoires. Contact : prénom, e-mail, message et consentement, téléphone facultatif. Simulateur, depuis le 20 octobre 2026 : à l'étape 1, commune (et son nom pour « Autre commune »), surface de 9 à 600 m², nombre de chambres (studio compris) et nombre de salles de bain, ces deux listes sans valeur présélectionnée ; à l'étape 3, adresse du logement en deux champs depuis le 17 novembre 2026, numéro de rue (1 à 4 chiffres, avec bis, ter, quater ou une lettre au besoin) puis rue et code postal, que le Worker réunit dans la seule colonne « Adresse du logement » (une page ouverte avant envoie l'adresse d'un bloc, qui doit alors commencer par le numéro ; avant cette date, le code postal suffisait comme chiffre), prénom, nom, e-mail, téléphone et consentement. L'estimation de l'étape 2 reste affichée sans adresse : l'adresse n'est demandée que pour l'audit chiffré. Les règles vivent dans le gabarit (`templates/blocks.js`) et dans le Worker (`worker/index.js`, 422 sinon) ; un champ neuf demande aussi sa colonne dans la table et son entrée dans `SOFTR_FIELDS`, posées avant le déploiement du Worker.

Commune présélectionnée et mesure des contacts (depuis le 25 novembre 2026). Le simulateur choisit de lui-même la commune quand le visiteur arrive d'une page commune du site (référent du même hôte, comparé aux adresses de la liste `data-communes`) ou quand l'adresse porte `?commune=<slug>` (annonces, liens partagés) ; rien n'est choisi pour une commune absente de la liste, et le visiteur peut toujours en changer. Les liens internes ne portent pas ce paramètre : aucune adresse nouvelle n'est créée. Un clic sur un numéro de téléphone envoie l'événement GA4 `contact_telephone` (après consentement), que la mesure automatique des clics sortants ne relevait pas. Script : `assets/js/site.js`.

Filtre anti-robots, sans service tiers : le script du site envoie avec chaque formulaire la durée passée sur la page (champ caché `duree`, mesurée avec l'horloge du visiteur). Sans cette durée, le Worker refuse l'envoi (422, message qui invite à recharger la page ou à écrire à contact@coolok.co) ; en dessous de 3 secondes, il simule un succès sans rien écrire. Chaque envoi écarté est journalisé (`lead-filtre`, avec sa raison et le pays). Les formulaires demandent donc JavaScript ; sans lui, un message renvoie vers l'e-mail et le téléphone.

Filtre des liens (depuis le 28 octobre 2026) : un envoi qui porte un lien est refusé (422, message visible qui invite à décrire le logement ou à écrire à contact@coolok.co), journalisé `lead-filtre` avec la raison `lien` et l'hôte visé. Aucun lien n'est accepté dans le prénom, le nom, le téléphone, la commune ou l'adresse ; dans le message, seuls passent les liens vers une annonce de location (Airbnb et son lien court, Abritel, Vrbo, Booking, Leboncoin, Gîtes de France, Clévacances) ou vers le site. Un lien, c'est une adresse en http(s), un « www. » ou un nom de domaine nu suivi d'un chemin ou terminé par une extension courante ; un faux hôte (« airbnb.fr.domaine-piege.com », « airbnb.fr@domaine-piege.com ») est refusé. Raison : un message frauduleux qui renvoyait vers une page d'hameçonnage est passé par le formulaire de contact ce jour-là depuis un vrai navigateur, que le filtre de durée ne pouvait pas arrêter. La liste des hôtes acceptés est `HOTES_ANNONCES` dans `worker/index.js`.

## Pages de campagne sur sous-domaine

Une campagne publicitaire atterrit sur un sous-domaine dédié, jamais sur une page du site : son trafic et ses demandes restent mesurables à part, et le référencement du site n'en reçoit ni doublon ni visites payantes. Première campagne, en ligne depuis le 14 octobre 2026 : https://estimation.coolok.co, page du simulateur.

- **Contenu** : un fichier `content/pages/<nom>.json` de type `campagne` qui reprend une page du site par son champ `base` (aujourd'hui `/simulateur-locatif`) et ne surcharge que ses propres champs ; une correction de la page d'origine passe donc aussi dans la campagne. Champs propres : `host` (le sous-domaine), `hostPath` (chemin public sur ce sous-domaine, `/` par défaut), `noindex: true` (exigé par le build), `leadPage` (valeur écrite dans la colonne « Page » de la table des leads), `bandeauEnBas` (bandeau de consentement en bas de l'écran, seule sa position change), `avis` (prénoms des avis Google affichés sous le formulaire). Gabarit pensé pour un écran de téléphone : sans menu ni fil d'Ariane ni grille de guides, en-tête réduit au logo et au téléphone, héros sans photo ni boutons, simulateur juste dessous (barre de progression masquée sous 640 px), fondateur et note Google à l'étape 3, nom facultatif, lien de rendez-vous sous le formulaire, bouton collant vers le simulateur, liens restants pointés vers www.coolok.co. Mesuré à 375 × 812 : premier champ à 615 px au lieu de 1 109.
- **Page merci de campagne** : type `merci`, `base` `/merci-simulateur`, servie sous ce même chemin sur le sous-domaine (`hostPath`) pour que les événements clés GA4 et le `Lead` du GTM restent valables ; `articles: false` retire les guides au profit de l'appel avec le fondateur.
- **Worker** : la table `CAMPAGNES` de `worker/index.js` associe, pour chaque sous-domaine, chaque chemin public à sa page du build ; le build refuse une page dont le couple n'y figure pas. Sur le sous-domaine, le Worker sert ces pages, `/api/lead`, `/merci-contact`, les assets et un `robots.txt` sans sitemap, tout en `X-Robots-Tag: noindex` ; le reste repart en 302 vers www.coolok.co. Sur www.coolok.co, le chemin interne d'une page de campagne renvoie en 301 vers son adresse publique.
- **DNS et route** : `node ../_build/sous-domaine-campagne.js --host <sous-domaine>.coolok.co` (lecture seule), puis `--appliquer` (enregistrement AAAA `100::` proxifié et route `<sous-domaine>/*` vers le Worker `coolok`) ; `--retirer` pour revenir en arrière.
- **Mesure** : un seul jeu de traceurs, celui du site. GA4 : dimension « Nom d'hôte » ; la page merci du sous-domaine déclenche les mêmes événements clés (`simulateur_complete`) et l'événement `Lead` du pixel Meta du conteneur GTM, qui se déclenche sur le chemin `/merci-simulateur` quel que soit l'hôte. Table des leads : colonne « Page » à la valeur `leadPage`, colonne « URL » avec les paramètres de campagne (le Worker garde 600 caractères), colonne « Origine » pour la régie et le nom de campagne (section « Formulaires et leads »), colonne « Statut » pour la qualité. Les traceurs restent soumis au consentement ; la table compte toutes les demandes. Événements d'étape (une fois par visite, après consentement) : GA4 `simulateur_estimation` et `simulateur_formulaire`, sur le site comme sur les pages de campagne depuis le 25/11/2026 (paramètre `suivi` à `site` ou à la valeur de la page de campagne) ; sur les pages de campagne seulement, Meta `ViewContent` (estimation vue, signal d'optimisation tant que les `Lead` n'atteignent pas la cinquantaine par semaine et par ensemble de publicités) et `FormulaireAudit`, plus les mêmes noms poussés dans le `dataLayer`.
- **Recette** : `node ../_build/tester-sous-domaine-campagne.mjs <dist>` (25 cas, Worker importé avec un env vide), puis la recette locale avec les pages de campagne déclarées dans `--noindex`. Toujours mettre l'URL racine du sous-domaine dans les annonces : une règle de zone renvoie tout chemin à barre finale vers www.coolok.co, quel que soit l'hôte. Y ajouter `utm_source`, `utm_medium` et `utm_campaign` : le marquage automatique (`gclid`, `fbclid`) suffit à nommer la régie dans la colonne « Origine », pas la campagne.

## Bloc de guides des pages

Le bloc `articles` (`templates/blocks.js`) affiche trois guides sur la plupart des pages. Il prend d'abord les adresses de `guidesPrioritaires` (`content/site.json`), puis les autres par date de publication : le troisième emplacement revient au dernier paru. Sans cette liste, chaque publication retirait les liens d'une cinquantaine de pages au guide le plus ancien des trois. Changer de guide prioritaire est donc une décision de maillage : recompter les pages sources de chaque guide avant et après.

## Barre « Résumer avec l'IA » des guides

Chaque guide porte, au-dessus de « L'essentiel », une rangée de trois liens : Claude, ChatGPT, Perplexity (`barreIa()` dans `templates/pages.js`, depuis le 1er novembre 2026). Chacun ouvre l'assistant avec une invite qui contient l'adresse canonique du guide ; l'assistant va lire la page et la cite.

- **Adresses** : `claude.ai/new?q=`, `chatgpt.com/?q=` (jamais `hints=search`, qui fait perdre l'invite, et toujours `rel="noopener noreferrer nofollow"` : avec un référent ChatGPT refuse d'envoyer), `www.perplexity.ai/search?q=`. Aucune n'est documentée par son éditeur : elles se re-mesurent en cliquant la vraie puce depuis une page servie, dans un navigateur connecté, avant tout déploiement qui les touche.
- **Mesuré le 1er novembre 2026 depuis www.coolok.co** : ChatGPT envoie l'invite même sans compte et répond après avoir lu le guide ; Claude pré-remplit le champ pour un utilisateur connecté ; Perplexity exécute la requête et cite le guide en source.
- **Écartés** : Gemini (aucune invite acceptée par l'adresse) et Mistral, retiré le jour même : `chat.mistral.ai/chat?q=` renvoie désormais vers la page de connexion dès qu'une invite arrive par l'adresse (sa page d'accueil reste ouverte sans compte), et rien ne garantit que l'invite revienne après connexion. Un lien porte le nom du service où il mène et y arrive avec sa demande, ou il n'existe pas.
- **Hors contenu** : la barre est retirée du texte de `llms-full.txt` et de l'index de l'assistant (`htmlToText()` de `build.js`). Sa hauteur à 375 px (128 px avec sa marge, puces sur une rangée) entre dans le point de départ du rythme des rappels d'action des guides.

## Assistant du site

Une fenêtre de questions-réponses, en bas à droite de chaque page sauf les pages merci et de campagne, répond à partir des pages du site avec Claude Haiku 5.5. Elle n'est construite que dans les environnements listés par `chat.environnements` de `content/site.json` : `dev` depuis le 26 octobre 2026, `prod` depuis le 27 octobre 2026.

- **Ce que sait le modèle, en trois niveaux** (`lib/chat.js`, construits au build dans `/_chat/index.json`, lu par le Worker et jamais servi au public) :
  1. une **fiche de connaissances** toujours présente et mise en cache : pages principales en entier, et pour chaque commune, département et zone ses chiffres avec leurs sources et l'encadré « Ce que dit la loi », plus l'essentiel de chaque guide (99 Ko, 44 800 jetons mesurés). La fiche ne doit pas dépasser 160 Ko : le build échoue au-delà, car une requête de plus de 100 000 jetons coûte cinq fois plus cher ;
  2. le **détail complet** (tableaux, prix relevés, questions fréquentes) des pages de commune, département ou zone que la conversation vise : page consultée, ou nom cité dans la question ou la précédente, trois au plus ;
  3. quatre **passages** retrouvés par un classement BM25 dans le texte des pages (corps des guides surtout), sections « Sources » et « Les guides à lire avant de décider » exclues.
- **Worker** : `POST /api/chat` (même origine exigée, durée passée sur la page d'au moins 3 secondes, question de 600 caractères au plus, historique de 10 messages) envoie tout cela au modèle avec des consignes (rapporter les données du site telles qu'elles sont écrites, citer la page par son adresse entre parenthèses, ne jamais parler d'« extraits », aucun montant d'amende, aucun revenu promis, vouvoiement, pas de « gérer »), puis passe la réponse aux règles du build : une réponse qui en enfreint une est remplacée par un renvoi vers les pages et vers Thierry. Les adresses citées deviennent les sources si la page existe ; une adresse inventée est retirée du texte. Une réponse coupée par la limite de jetons s'arrête à sa dernière phrase complète. Limitation de débit : binding `CHAT_LIMITE` posé par `deploy.js`, 8 questions par minute et par adresse IP. Aucune conversation n'est stockée ; les journaux ne portent que des compteurs.
- **Modèle** : Claude Haiku 5.5, le plus petit modèle Claude, en effort `low` avec sa réflexion par défaut. Mesuré le 26 octobre 2026 sur 17 vraies questions : 0,00126 $ par réponse (fiche lue en cache), 2,8 s de délai médian, aucune consigne enfreinte. Réflexion coupée (réglage d'essai de la préproduction, `essai: { reflexion: "coupee" }`) : 0,00115 $ et 2,0 s, mais un montant d'amende donné malgré la consigne ; écartée.
- **Secret** : `ANTHROPIC_API_KEY` sur le Worker, en secret classique (réglages du Worker, « Variables et secrets », type Secret) ; sans lui, la route répond 503 et la fenêtre affiche WhatsApp et le téléphone. `node deploy.js --name coolok-dev --dist <dossier> --secret-env ANTHROPIC_API_KEY=<variable d'environnement>` le pose sans l'afficher. Le Worker lit aussi une liaison vers le Secrets Store du compte (`await env.ANTHROPIC_API_KEY.get()`), que `deploy.js` sait déclarer depuis `.deploy.json` (`secretsStore`), mais Cloudflare a refusé cette liaison au jeton de déploiement le 26 octobre 2026 (« Secrets store binding authorization failed », code 10021) : à n'utiliser qu'avec un jeton qui en a le droit, prouvé par un déploiement.
- **Rappel** : le bouton « Faites-vous rappeler par Thierry » envoie le formulaire de contact habituel (`POST /api/lead`, colonne « Page » à `<chemin> (assistant)`, fil de la conversation en message), donc la table Softr et l'e-mail de notification. La préproduction écrit dans la même table que la production.
- **Fenêtre allégée (depuis le 7 novembre 2026, comme sur le site de MKZ)** : tous ses textes sont dans `chat` de `content/site.json`. Accueil en une question courte ; mention sur deux lignes, dont les mots de `chat.mentionLien` portent le lien vers les données personnelles (le build refuse des mots absents de `chat.mention`) ; suggestions de deux à quatre mots en pastilles (36 px à la souris, 44 au doigt), rangées sur deux lignes jusqu'à 360 px ; elles partent telles quelles comme questions, donc toute suggestion neuve se pose d'abord en vraie question sur la préproduction. `chat.actions` choisit les liens sous la saisie (`rappel`, `whatsapp` ; les deux si le champ manque) : seul le rappel y reste, WhatsApp et le téléphone étant proposés quand une réponse n'arrive pas. Après une retouche de ces textes, mesurer la fenêtre ouverte aux huit tailles de la leçon du 26 octobre (accueil entier, fil en haut, saisie dans l'écran) : 285 px de fil au plus serré (1 280 × 600), contre 240 avant l'allègement.
- **Mesure** : événements `chat_ouverture`, `chat_question` et `chat_rappel` poussés dans le `dataLayer` (et vers GA4 après consentement).
- **Recette** : `node ../_build/tester-chat.mjs <dist dev>` (67 cas : règles de la route, replis, paramètres envoyés au modèle, fiche mise en cache et ses données clés, détail joint par page, passages retrouvés) ; l'appel au modèle est intercepté, rien n'est facturé. En ligne : `node ../_build/questionner-assistant.mjs ../_build/questions-assistant.json <sortie.json>` pose de vraies questions à la préproduction (coût réel, 9 secondes entre deux envois, palier de 100 000 jetons contrôlé) et contrôle montants d'amende, vouvoiement, « gérer », jargon interne et fuite des consignes ; `--relire=<sortie.json>` rejoue ces contrôles sans aucun appel. Le reste se relit contre les pages citées.
- **Mesure en préproduction** : sur l'hôte technique seulement, la réponse porte un champ `mesure` (jetons lus, écrits et lus en cache, pages détaillées et passages, texte brut d'une réponse écartée, cause d'un 503) ; www.coolok.co ne l'expose jamais.
- **Journal des conversations (depuis le 7 novembre 2026)** : pour comprendre ce que les visiteurs demandent, chaque question servie (réponse ou repli) devient une ligne de la table Softr « Conversations assistant », dans la base des leads : question, réponse, réponse écartée par les règles, pages citées, page consultée, date, numéro de conversation, rang de la question dans la visite, hôte et pays. Le numéro est tiré au hasard par la fenêtre à l'ouverture de la page et gardé en mémoire (rien sur l'appareil) ; une page ouverte avant le déploiement n'en envoie pas, le Worker en tire un marqué `sans-numero-`. Aucune adresse IP ni aucun navigateur n'est gardé ; e-mails et numéros de téléphone sont masqués avant l'écriture, sauf les coordonnées publiques de Coolok. Le Worker retrouve la table et ses champs par leur nom (mêmes secrets `SOFTR_API_KEY` et `SOFTR_DB` que les leads, aucun identifiant de plus) : ne renommer ni la table ni ses champs. L'écriture part après la réponse (`waitUntil`), une panne de Softr ne touche pas l'assistant et se lit dans les journaux (`chat-journal`). La préproduction écrit dans la même table, hôte `coolok-dev.*` : la filtrer pour lire les vraies conversations. **Purge** : tâche planifiée du Worker `coolok` (`scheduled`, `17 * * * *`, reposée par `deploy.js` à chaque déploiement et relue aussitôt), qui efface les lignes datées de plus de 183 jours et les lignes sans date créées avant, 40 au plus par passage (plafond de sous-requêtes de l'offre gratuite) ; bilan dans les journaux (`chat-purge`). Banc : `node ../_build/tester-journal-chat.mjs <dist dev>` (53 cas : écriture, masquage, refus sans écriture, pannes de Softr, purge et son plafond ; 11 sur 53 seulement sur la version d'avant).
- **Information des visiteurs** : l'en-tête de la fenêtre dit qu'il s'agit d'un assistant d'intelligence artificielle (règlement européen sur l'IA, article 50), que les échanges sont conservés six mois et qu'il ne faut y écrire aucune donnée personnelle (mise en garde avant usage recommandée par la CNIL pour les chatbots), et renvoie aux données personnelles des mentions légales, dont le point 5.8 décrit le traitement : questions transmises à l'API Claude d'Anthropic, échanges conservés six mois par Coolok puis effacés, durée de conservation et transferts chez Anthropic, avec les liens vers ses pages. Le catalogue de services d'iubenda ne propose pas Anthropic : la politique iubenda ne le déclare donc pas encore, et ce point 5.8 en tient lieu. Toute évolution du traitement (autre modèle, conservation des conversations, nouveau fournisseur) se reporte dans ce point le jour même.

## Migration vers www.coolok.co (faite le 11 octobre 2026)

Ce qui a été fait, dans l'ordre, et ce qui se rejoue pour chaque mise en production :

1. Build de production hors du dépôt : `node build.js --env prod --out <dossier>` (tracking GA4, GTM, Clarity, Hotjar, pixel et bannière iubenda actifs, robots.txt ouvert).
2. Worker de production `coolok` : `node deploy.js --name coolok --dist <dossier>`. Ses secrets Softr (`SOFTR_API_KEY`, `SOFTR_DB`, `SOFTR_TABLE`, `SOFTR_FIELDS`) survivent aux déploiements suivants ; ils ont été posés une fois avec `--secret`. Recette sur l'hôte technique `coolok.mkzcons.workers.dev` (noindex automatique), un lead de test envoyé puis effacé de la table « Leads site », le pot de miel vérifié.
3. Bascule : les quatre routes Workers de la zone (`www.coolok.co/*`, `/`, `/robots.txt`, `/llms.txt`) repointées de `coolok-seo-edge` vers `coolok` par l'API (`PUT /zones/{zone}/workers/routes/{id}`), puis purge du cache de la zone. Retour arrière : les mêmes routes repointées vers `coolok-seo-edge`, le site Softr est toujours là derrière. Les deux règles de redirection de zone (apex vers www, slash final) restent en place. Le réglage `email_obfuscation` de la zone a été coupé le même jour : il chiffrait l'adresse de contact pour les robots.
4. Après bascule : recette `livraison-web` en mode live sur www.coolok.co avec `--miroir https://coolok.mkzcons.workers.dev` (0 erreur), sitemap resoumis dans Search Console, 57 URL envoyées à IndexNow (clé servie à la racine depuis `assets/racine/`), demandes d'indexation des pages nouvelles.

Deux particularités du domaine, mesurées ce jour-là : Cloudflare Web Analytics injecte son beacon dans chaque page HTML servie sur www.coolok.co (autorisé dans la CSP du worker, sinon la console se remplit d'erreurs et la mesure ne part pas), et la comparaison du servi au build doit ignorer cette balise.

## Décisions de fond, avec leur mesure

- Les 53 URL du sitemap actuel sont conservées à l'identique : aucune n'est à zéro impression sur 90 jours (Search Console, 2 juin au 31 août 2026).
- Deux articles sont fusionnés par 301 vers la page qui capte déjà la requête : `/blog/simulateur-airbnb-2026` vers `/simulateur-locatif` et `/blog/airbnb-ou-location-classique` vers `/blog/rentabilite-airbnb-ile-de-france-methode` (cannibalisation mesurée sur « simulateur airbnb » et « rentabilité location airbnb paris »).
- Trois pages nouvelles : `/tarifs` (1 680 recherches par mois sur le cluster prix), `/conciergerie-airbnb-val-d-europe` (140 plus 40 recherches par mois, aucune page aujourd'hui), `/conciergerie-airbnb-fontainebleau` et `/conciergerie-airbnb-melun` (90 et 50 recherches par mois).
- Le simulateur passe de huit champs obligatoires avec adresse exacte à trois questions sans adresse, avec l'estimation affichée avant toute demande de coordonnées.
- Chaque page géographique porte des données propres : réglementation relevée commune par commune sur les sources officielles en septembre 2026, faits locaux sourcés et datés, prix relevés sur Airbnb pour sept communes.
- Remontées de Thierry Moraldo du 5 septembre 2026 sur l'accueil (fichier update/Nouveau site web.docx) intégrées le jour même : nouveau H1, promesse d'audit chiffré portée de 24 h à 48 h sur tout le site (83 occurrences dans le contenu, les gabarits et le simulateur), les promesses de simple réponse à un message restant à 24 h ouvrées ; liste « tout compris », note de ménage et signature du pied de page alignées sur ses formulations. Après un déploiement, la première lecture du site peut encore servir l'ancienne version depuis le cache edge (CF-Cache-Status HIT malgré max-age=0) : attendre la propagation (une vingtaine de secondes) et comparer l'ETag servi au sha256 tronqué à 32 caractères du fichier de dist avant de conclure à un échec.
- Documents 2 et 3 de Thierry Moraldo du 8 septembre 2026 (dossier update) intégrés le jour même : texte sous le H1 de l'accueil (« on s'occupe de tout, et vous encaissez »), et vingt formulations de la page services (accompagnement à la place de mandat, boîtier connecté à la place de serrure, tableau de bord 24/7 à la place du relevé mensuel, accès autonome, phrase loi Hoguet retirée de l'encart, FAQ réécrites dont le plafond de 90 jours consécutifs). Thierry remplace systématiquement le verbe gérer (s'occuper, faire) : la passe globale est faite le jour même (ligne suivante). Preuve de la version servie après déploiement : l'ETag renvoyé par le worker est le sha256 du fichier de dist tronqué à 32 caractères ; un paramètre d'URL ne contourne rien, c'est la propagation (une vingtaine de secondes) qui joue.
- La ligne de ménage de la liste `included` (bloc tarif, 41 pages) porte depuis le 4 novembre 2026 « refacturés au voyageur », pour s'accorder avec le tableau et la FAQ de /tarifs. « Tout compris » désigne l'offre globale, sans prestation à la carte : il reste dans les titres et les textes. Contrôle : aucune page ne doit porter le bloc tarif sans cette précision sur sa ligne de ménage.
- Le verbe gérer est banni du site depuis le 8 septembre 2026 (demande de Mickaël, dans la ligne des remontées de Thierry, qui n'a pas de carte professionnelle) : 43 occurrences réécrites dans 20 fichiers (alt des logements « confié à Coolok », pied de page « Logements confiés », meta description de l'accueil « Coolok s'occupe de », questions de FAQ en « acceptez-vous », « prenez-vous en charge », « organisez-vous », option du simulateur « déjà confié à une autre conciergerie », guides). Seule exception : l'avis Google de Nicolas (« la conciergerie gère les réservations »), verbatim client intouchable, visible sur l'accueil et dans llms-full.txt. Contrôle : chercher toutes les formes avec un motif qui couvre gér, gèr et ger (« gère » échappait à une première sonde en g[ée]r).
- Guide « meilleure conciergerie Airbnb » aligné le 8 septembre 2026 sur le DOCX corrigé par Thierry Moraldo (article/Article-Meilleure-Conciergerie-Airbnb-2026-corrige-thierry-20260908.docx), pendant qu'une autre session le mettait en production sur Softr : 12 questions deviennent 10 (la question sur le ménage encaissé et celle sur les références de propriétaires disparaissent, la simulation sur 12 mois, l'expertise locale et les dégâts sont réécrites), tableau et méthode refaits, tribune retouchée par Thierry donc publiée sans badge « à valider ». Écarts assumés par rapport au DOCX : le compte de questions harmonisé à 10 partout (le DOCX disait encore 12 dans l'encadré, l'intro et le titre du tableau), deux « gère » réécrits (règle du site), « salade niçoise où personne ne maîtrise plus rien » (grammaire). Au passage la FAQ de ce guide passe au format du contrat de contenu (« Questions fréquentes » et questions en ###) : elle ne produisait aucune FAQPage jusque-là, elle en produit une à 5 questions, et le champ related alimente l'encart « À lire aussi ».
- Parcours visiteur, 25 septembre 2026 : la recette `verify-livraison.js` sortait 42 erreurs, identiques sur le dernier commit et sur l'arbre de travail du jour, donc préexistantes. Les 36 pages géographiques tenaient 8 600 à 13 400 caractères sans lien d'action entre le héros et la bande finale, parce que les sections écrites pour chaque commune n'en portent pas. Correction dans le gabarit, aucun texte de page modifié : `templates/pages.js` (fonction `rythmerActions`) rend chaque bloc d'une page géographique, compte son texte, et insère un rappel d'action (bloc `midcta`, trois formulations en rotation, toujours un contact direct : WhatsApp, rendez-vous ou téléphone) avant le bloc qui ferait dépasser 4 000 caractères sans action ; le bloc tarif porte par défaut un second bouton « Réserver un appel » (`cta2: false` pour le retirer) ; chaque FAQ se termine par une relance WhatsApp et téléphone (`more: false` pour la retirer). Mesuré à 375 px sur les 38 pages géographiques : 3 000 à 5 222 px au plus entre deux actions, contre 8 600 à 13 400 caractères avant. Même passe : un sommaire automatique sur l'accueil (10 249 caractères), un bouton « Découvrir Coolok et son fondateur » vers /qui-sommes-nous dans le corps de l'accueil (entrée de la barre absente du corps), un bouton « Estimer les revenus de mon logement » sous la galerie de l'accueil (6 749 px sans action à 375 px, ramenés à 4 092), les guides déjà proposés dans « À lire aussi » retirés de la grille « Nos derniers guides » (même titre listé deux fois), des liens de sommaire portés à 44 px de haut, et un encadré qui ne déborde plus quand son texte contient un mot insécable (Charenton, 452 px pour un écran de 375). Trois constats venaient de la sonde et non du site, corrigés dans `verify-livraison.js` : la page légale sans barre finale n'était pas reconnue, les pages merci n'avaient aucune option pour déclarer leur noindex voulu, et deux cellules identiques d'un tableau réglementaire (Hauts-de-Seine : même régime pour Grand Paris Seine Ouest et pour Vanves) comptaient comme un bloc répété.
- FAQ des guides, 8 septembre 2026 : trois guides (meilleure conciergerie, DPE, tarif) avaient leur FAQ écrite en questions en gras sous un H2 « FAQ », format que le générateur n'extrait pas : aucun accordéon, aucune FAQPage, et le manifeste disait faq: 0 sans que rien n'échoue. Les trois sont passés au format du contrat (questions en ###), les neuf guides produisent désormais une FAQPage, et le build refuse depuis ce jour toute section FAQ d'article sans question en ### (garde contre-mesurée par un guide de test). Même jour, débordement mobile trouvé sur les guides DPE (503 px) et tarif (693 px) pour un écran de 375 : dans l'encadré « L'essentiel » et les listes à coche, la puce était en display: flex, et un mot en gras dans la puce devenait un enfant flex séparé posé à droite du texte. Les puces sont désormais en block avec l'icône en position absolue ; vérifié à 375 px sur les deux guides et la page tarifs (scrollWidth = 375, icônes à gauche à 0 px).
- Compensation du changement d'usage dans le Val-de-Marne, 11 octobre 2026 : six pages communes disaient « information non trouvée ». Le règlement territorial Paris Est Marne et Bois (version du 6 février 2024, annexe 2 de la délibération DC 2024-18, publiée par Charenton) a été lu en entier : les articles 1 à 4 valent pour toutes les communes, seules Vincennes (article 5), Charenton (article 6) et, par les délibérations DC 2025-18 et DC 2025-136, Fontenay-sous-Bois ont des critères propres ; à Joinville-le-Pont, Maisons-Alfort, Nogent-sur-Marne, Saint-Maur-des-Fossés et Saint-Maurice, l'autorisation est donc personnelle, temporaire et sans compensation, et le règlement est cité en source. Ivry-sur-Seine : la délibération 59 du 2 juillet 2026 demande au territoire Grand-Orly Seine Bièvre d'approuver le règlement annexé, non publié et non encore voté. Pièces du dossier : formulaire de Saint-Maur (annexe 2) ; pour les communes sans liste publiée, le socle demandé par Vincennes et Charenton (titre de propriété, plan avec surfaces, accord écrit du syndic, DPE de classe A à E).
- Recette finale de la préprod, 11 octobre 2026 (rapport dans le dossier client) : feu vert technique, aucune erreur de recette, servi identique au dépôt, 60 pages mesurées à 375 px sans débordement, 24 anciennes URL rejouées en 301, NAP cohérent. Corrections passées le même jour : la date de build est prise en heure locale (elle venait de `toISOString`, donc en UTC, et un build de nuit se datait de la veille) ; le `lastmod` du sitemap et le `dateModified` du JSON-LD d'une page sans date propre viennent du dernier commit qui a touché son fichier de contenu (48 URL sur 57 portaient la date de build, donc chaque déploiement annonçait 48 pages modifiées), de la date du jour si le fichier est modifié sans être commité, de la date du fichier sur un poste sans git ; `/favicon.ico` servi (`assets/favicon.ico`, le PNG de 64 px emballé en ICO) ; le chemin `/404` répond 404 ; compte d'avis Google porté à 22 (relevé du 11 octobre, SERP Google Maps) ; liens de licence Creative Commons et PDF de Charenton en https avec barre finale ; téléphone de Cloudflare, Inc. dans les mentions légales (celui des dépôts SEC) ; corps des guides limité à 68ch par paragraphe (95 à 110 caractères par ligne mesurés à 1 280 px), notes de source et de prix à 70ch ; badges, surtitres, crédits photo et notes à 13 px au moins (11,2 à 12,8 px avant) ; maillons du fil d'Ariane à 44 px de haut sous 768 px.
- Tableaux sur mobile, 19 octobre 2026 : à 375 px, les 71 tableaux du site (49 pages) cachaient 177 à 208 px de leur contenu dans un conteneur défilant sans aucun indice (largeur minimale de 520 px), 37 n'affichaient qu'une colonne, pour des tableaux jusqu'à 2 424 px de haut. Sous 768 px, chaque ligne devient une carte et chaque cellule affiche son en-tête devant sa valeur (`assets/css/site.css`, attribut `data-label` déjà posé par `lib/md.js` et par le bloc `table`), sans rien changer au HTML ; au-delà, rendu identique (largeur et hauteur des 71 tableaux égales à 768 et 1 024 px). La sémantique de tableau reste entière dans l'arbre d'accessibilité de Chrome (mêmes rôles en cartes et en tableau). Les cartes étant plus hautes, le rythme des actions (`templates/pages.js`) compte chaque cellule pour 55 caractères de plus que son texte (prose mesurée à 1,52 caractère par pixel à 375 px, cellule en carte à 53 caractères de plus, erreur de 12 %), et le compteur des guides part de la hauteur de leur en-tête (image, résumé et sommaire : 1 556 à 2 400 px entre les boutons du héros et le corps). Deux défauts latents corrigés au passage : l'encart « Voir nos tarifs » n'est pas une action et ne sert plus le rythme, un rappel ne se glisse plus entre un titre et ce qui le suit ; deux rappels de plus dans la rotation des guides et un dans celle des pages géographiques, repris des formulations déjà publiées, pour qu'aucun encart ne se répète. Mesuré à 375 px, écart maximal entre deux actions dans le flux : plus aucune page au-delà de 6 000 px hors l'index du blog (6 046 px, sans tableau), 8 pages au-delà de 5 000 contre 17.
