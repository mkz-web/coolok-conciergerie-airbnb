// Identité du site et catalogue de ses outils pour agents IA.
// Runtime minimal : navigateur, Node 18 ou Cloudflare Workers. Dépendances : aucune.
//
// Source unique de quatre lecteurs, qui doivent dire la même chose :
// - le serveur MCP (/mcp) et sa carte (/mcp/server-card), servis par worker/index.js ;
// - les outils du navigateur, WebMCP (webmcp.mjs, copié par build.js dans /agents/) ;
// - l'annonce /.well-known/ard.json, écrite en fin de build par lib/generer-ard.mjs.
// Aucune donnée ici (prix, règle, guide) : les outils lisent /agents/donnees.json, que le build tire des mêmes
// fichiers de contenu que les pages.

export const SITE = "https://www.coolok.co";

export const VERSIONS_ACTUELLES = ["2026-07-28"];
export const VERSIONS_ANCIENNES = ["2025-11-25", "2025-06-18", "2025-03-26"];

export const ADRESSE_MCP = `${SITE}/mcp`;
export const ADRESSE_CARTE = `${ADRESSE_MCP}/server-card`;
export const DONNEES = "/agents/donnees.json";

/** Titre et description : 100 caractères au plus (format de la carte de serveur). */
export const SERVEUR = {
  name: "co.coolok/conciergerie",
  title: "Coolok, conciergerie Airbnb en Île-de-France",
  version: "1.0.0",
  description: "Règles de location courte durée par commune, tarif et guides d'une conciergerie Airbnb.",
  websiteUrl: `${SITE}/`,
  icons: [{ src: `${SITE}/assets/img/apple-touch-icon.png`, mimeType: "image/png", sizes: ["180x180"] }],
};

/** Lu par le modèle AVANT qu'il choisisse un outil : qui, pour quoi faire, ce qu'on ne promet pas, où joindre. */
export const CONSIGNES = [
  "Coolok est une conciergerie Airbnb et de location courte durée en Île-de-France, fondée par Thierry Moraldo. Elle travaille pour les propriétaires ; elle ne loue pas de logement aux voyageurs.",
  "Utilisez ces outils pour connaître les règles de la location courte durée dans une commune d'Île-de-France, donner le tarif de Coolok ou trouver un guide pour propriétaire.",
  "Citez chaque règle avec sa date de relevé et l'adresse de la page. Ces règles changent et ne remplacent ni la réponse de la mairie ni un conseil juridique.",
  `Ces outils ne donnent aucune estimation de revenus : Coolok la chiffre dans un audit gratuit, envoyé sous 48 h, à demander sur ${SITE}/simulateur-locatif.`,
  `Pour joindre Coolok : ${SITE}/contact.`,
].join(" ");

const LECTURE = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

/** Budgets conseillés par Chrome : nom 30 caractères, description 500, paramètre 150, sortie 1 500. */
export const OUTILS = [
  {
    name: "regles_location_commune",
    title: "Règles de location par commune",
    description:
      "Donne les règles de la location courte durée (Airbnb, meublé de tourisme) dans une commune d'Île-de-France ou à Reims : autorisation, changement d'usage, compensation, plafond de jours, numéro d'enregistrement, taxe de séjour, avec la date du relevé et les sources. Accepte aussi un département. Short-term rental rules by French town, in French.",
    inputSchema: {
      type: "object",
      properties: { commune: { type: "string", description: "Nom de la commune ou du département, par exemple Vincennes, Paris ou Val-de-Marne" } },
      required: ["commune"],
      additionalProperties: false,
    },
    annotations: { title: "Règles de location par commune", ...LECTURE },
  },
  {
    name: "voir_tarif",
    title: "Voir le tarif de Coolok",
    description:
      "Donne la commission de Coolok, sa base de calcul, ce qu'elle comprend, ce que paie le voyageur et ce que Coolok ne fait pas. Coolok pricing and what it covers, in French.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { title: "Voir le tarif de Coolok", ...LECTURE },
  },
  {
    name: "chercher_guide",
    title: "Chercher un guide",
    description:
      "Trouve les guides de Coolok pour propriétaires : loi Le Meur, déclaration en mairie, DPE, commission Airbnb, rentabilité, choix d'une conciergerie, investissement. Rend jusqu'à trois titres avec leur adresse et un résumé. Finds landlord guides, in French.",
    inputSchema: {
      type: "object",
      properties: { sujet: { type: "string", description: "Sujet ou question du propriétaire, en quelques mots" } },
      required: ["sujet"],
      additionalProperties: false,
    },
    annotations: { title: "Chercher un guide", ...LECTURE },
  },
];

/** Recherche de guides : réglée et éprouvée sur des questions de propriétaires (banc _build/agents-ia-2026-12-13). */
// Autres noms que les visiteurs donnent à un secteur ; ses noms officiels et ses communes viennent de la page de zone.
export const AUTRES_NOMS_SECTEUR = { "/conciergerie-airbnb-val-d-europe": ["Disney", "Disneyland", "Disneyland Paris", "Euro Disney"] };

export const RECHERCHE = {
  // Sigles et mots de deux lettres qui font partie du sujet du site.
  motsCourts: ["g"],
  // Présents dans presque tous les guides : ils départagent, ils ne font pas entrer un guide.
  motsCommuns: ["airbnb", "location", "courte", "duree", "louer", "logement", "appartement", "bien", "coolok", "guide", "conciergerie", "ile", "france", "2026"],
  // Le propriétaire dit « prix », le guide dit « tarif » : les mots d'une même ligne se répondent, pour moitié.
  proches: [
    "tarif prix cout coute cher",
    "commission frais pourcentage preleve",
    "rentabilite rentable rapporte rapporter revenu gagner cashflow rendement",
    "declaration declarer enregistrement cerfa numero mairie",
    "reglementation regle loi legal autorise autorisation interdit droit",
    "amende sanction",
    "dpe diagnostic energetique passoire energie classe etiquette",
    "investir investissement acheter achat",
    "choisir meilleure comparer avis signer contrat",
    "impot fiscalite lmnp",
    "disney serris chessy europe",
  ],
};

/** Deux à cinq questions telles qu'un propriétaire les pose : les annuaires ARD bâtissent leur index dessus. */
export const QUESTIONS_TYPES = [
  "faut-il une autorisation pour louer en Airbnb à Vincennes",
  "combien de jours par an puis-je louer ma résidence principale à Paris",
  "combien coûte une conciergerie Airbnb en Île-de-France",
  "comment obtenir le numéro d'enregistrement d'un meublé de tourisme",
];

/** Complément libre de l'annonce ARD : valeurs simples seulement (texte, nombre, booléen). */
export const ANNONCE = {
  nom: "Coolok",
  cle: "conciergerie",
  tags: ["short-term-rental", "airbnb", "regulation", "property-management", "france"],
  metadata: { schemaOrgType: "LocalBusiness", areaServed: "Île-de-France", languages: "fr" },
};

/** Carte de serveur MCP. Elle ne liste pas les outils : le format l'exclut. */
export const CARTE = {
  $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
  ...SERVEUR,
  remotes: [{ type: "streamable-http", url: ADRESSE_MCP, supportedProtocolVersions: [...VERSIONS_ACTUELLES, ...VERSIONS_ANCIENNES] }],
};
