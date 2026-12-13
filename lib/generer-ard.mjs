// Écrit l'annonce du serveur MCP aux annuaires d'agents : .well-known/ard.json (ARD v0.91).
// Lancé en fin de build par build.js : node lib/generer-ard.mjs <dossier publié>
// Runtime minimal : Node 18. Dépendances : aucune.
// Rien n'est recopié : tout vient de worker/agents/catalogue.mjs. Une annonce fausse fait baisser la note
// Lighthouse alors qu'une annonce absente ne coûte rien : toute valeur hors format arrête le build.
import fs from "node:fs";
import path from "node:path";
import { ADRESSE_CARTE, ANNONCE, CARTE, OUTILS, QUESTIONS_TYPES, SERVEUR, SITE } from "../worker/agents/catalogue.mjs";

const dossier = process.argv[2];
if (!dossier || !fs.existsSync(dossier)) {
  console.error("Usage : node lib/generer-ard.mjs <dossier publié>");
  process.exit(2);
}
const exiger = (cond, message) => { if (!cond) { console.error("ard.json : " + message); process.exit(1); } };
exiger(QUESTIONS_TYPES.length >= 2 && QUESTIONS_TYPES.length <= 5, "deux à cinq questions types attendues");
for (const k of ["title", "description"]) exiger(SERVEUR[k].length <= 100, `${k} de la carte : ${SERVEUR[k].length} caractères, 100 au plus`);
exiger(fs.existsSync(path.join(dossier, new URL(SERVEUR.icons[0].src).pathname)), "icône de la carte absente du build");
for (const o of OUTILS) {
  exiger(o.name.length <= 30 && o.description.length <= 500, `${o.name} : nom ou description hors budget (${o.name.length} et ${o.description.length} caractères)`);
  for (const [k, p] of Object.entries(o.inputSchema.properties)) exiger(p.description && p.description.length <= 150, `${o.name} : paramètre ${k} sans description ou trop long`);
}

const annonce = {
  specVersion: "1.0",
  host: { displayName: ANNONCE.nom, documentationUrl: SITE },
  entries: [
    {
      identifier: `urn:air:${new URL(SITE).hostname}:mcp:${ANNONCE.cle}`,
      displayName: SERVEUR.title,
      type: "application/mcp-server-card+json",
      url: ADRESSE_CARTE,
      description: CARTE.description,
      version: SERVEUR.version,
      tags: ANNONCE.tags,
      capabilities: OUTILS.map((o) => o.name),
      representativeQueries: QUESTIONS_TYPES,
      metadata: ANNONCE.metadata,
    },
  ],
};
const fichier = path.join(dossier, ".well-known", "ard.json");
fs.mkdirSync(path.dirname(fichier), { recursive: true });
fs.writeFileSync(fichier, JSON.stringify(annonce, null, 2) + "\n");
