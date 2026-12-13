// WebMCP : les outils du site pour l'agent IA du navigateur (ChatGPT Desktop, Opera, Chrome et Edge en essai).
// Runtime : navigateur, jamais Node (cible de contrôle déclarée Node 18 pour fetch). Dépendances : aucune.
//
// Chargé par assets/js/site.js seulement quand `document.modelContext` existe : sans WebMCP, rien n'est téléchargé.
// Le formulaire de contact est un outil à part, déclaré par ses attributs (templates/blocks.js).

import { OUTILS, estLecture } from "./catalogue.mjs";
import { appelerOutil } from "./outils.mjs";

/** Enregistre tous les outils, ou aucun (consigne de Chrome). */
export async function demarrer(controleur = new AbortController()) {
  const contexte = document.modelContext;
  if (!contexte || typeof contexte.registerTool !== "function") return controleur;
  const pret = Promise.all(
    OUTILS.filter(estLecture).map((o) =>
      contexte.registerTool(
        {
          name: o.name,
          description: o.description,
          inputSchema: o.inputSchema,
          annotations: { readOnlyHint: true, untrustedContentHint: false },
          execute: async (entree, options) => {
            const signal = options?.signal;
            const acces = {
              async lire(chemin) {
                const r = await fetch(chemin, { signal });
                if (!r.ok) throw new Error("lecture " + r.status);
                return r.text();
              },
              annule: () => !!signal?.aborted,
            };
            return (await appelerOutil(o.name, entree, acces)).texte;
          },
        },
        { signal: controleur.signal }
      )
    )
  ).catch((e) => {
    if (controleur.signal.aborted) return;
    controleur.abort();
    console.warn("WebMCP : outils non enregistrés", e);
  });
  contexte.waitForToolsUntil?.(pret);
  await pret;
  return controleur;
}
