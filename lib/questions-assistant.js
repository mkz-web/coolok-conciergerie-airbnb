'use strict';
/*
 * Questions prêtes posées dans la page, qui ouvrent l'assistant du site avec la question déjà envoyée (03/12/2026).
 * Runtime : Node >= 14 natif. Dépendances : aucune.
 * Chaque entrée : [texte du bouton, question envoyée]. Le bouton tient sur une ligne à 360 px (28 caractères au plus) ;
 * la question, complète, se lit dans la fenêtre. Une question neuve se pose d'abord en vrai à la préprod et sa réponse se
 * relit contre les pages du site : elle part telle quelle, en un clic, au nom du visiteur.
 * Pour retirer l'encart de tout le site : `questionsDansLaPage: false` dans le bloc `chat` de content/site.json.
 */
const { esc } = require('./html');
const BULLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm3 6v2h2V9H7zm4 0v2h2V9h-2zm4 0v2h2V9h-2z"/></svg>';
const FLECHE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';

const ANNEE = ["Puis-je louer à l'année ?", "Puis-je louer une résidence secondaire toute l'année ?"];
const SERRIS = ['Revenus d\'un T2 à Serris', 'Combien rapporte un T2 à Serris ?'];
const COMPRIS = ['Que comprend le tarif ?', 'Que comprend le tarif de Coolok ?'];
const PARIS = ['Puis-je louer à Paris ?', 'Puis-je louer une résidence secondaire à Paris ?'];
const AUTOUR = ['Et près de Paris ?', 'Quelles communes proches de Paris sont plus souples ?'];
const AUDIT = ['Comment avoir un audit ?', 'Comment obtenir un audit gratuit de mon logement ?'];

// Par type de page : le logement visé est un logement dédié à la location (ligne éditoriale du 15/11/2026).
// Accueil et tarifs sans encart depuis le 17/12/2026 (demande de Thierry : il concurrençait la demande d'audit en haut de
// page ; 4 conversations parties de l'accueil, aucune demande d'audit) ; la page contact le porte, sous le formulaire.
const PAR_TYPE = {
  contact: [AUDIT, COMPRIS],
};
const PAR_GUIDE = {
  'commission-airbnb': [['Combien prélève Airbnb ?', 'Combien prélève Airbnb sur 1 000 € de location ?'], ['Combien me reste-t-il ?', 'Airbnb et conciergerie : combien me reste-t-il ?']],
  'conciergerie-courte-duree': [['Que fait une conciergerie ?', 'Que fait une conciergerie à ma place ?'], ['Combien ça coûte ?', 'Combien coûte une conciergerie en Île-de-France ?']],
  'declaration-meuble-de-tourisme': [['Où avoir mon numéro ?', 'Comment obtenir mon numéro d\'enregistrement ?'], ['Dois-je déclarer mon bien ?', 'Faut-il déclarer une résidence secondaire ?']],
  'dpe-airbnb': [['Quelle classe faut-il ?', 'Jusqu\'à quelle classe de DPE puis-je louer ?'], ['Et si je suis classé F ?', 'Mon logement est classé F : puis-je le louer ?']],
  'investir-location': [['Dans quelle commune ?', 'Dans quelle commune investir ?'], SERRIS],
  'lcd-guide-complet': [ANNEE, ['La règle des 90 jours', 'À qui s\'applique la règle des 90 jours ?']],
  'location-paris-courte-duree': [PARIS, AUTOUR],
  'loi-le-meur': [['Qu\'est-ce qui change ?', 'Que change la loi Le Meur pour un investisseur ?'], ['Et ma copropriété ?', 'Ma copropriété peut-elle interdire Airbnb ?']],
  'meilleure-conciergerie-airbnb': [['Que faut-il vérifier ?', 'Que faut-il vérifier avant de signer ?'], COMPRIS],
  'rentabilite-airbnb-ile-de-france-methode': [['Quel est mon revenu net ?', 'Comment calculer mon revenu net ?'], ['Quelles charges compter ?', 'Quelles charges faut-il compter ?']],
  'rentabilite-airbnb-val-d-europe': [SERRIS, ['Puis-je louer à l\'année ?', 'Puis-je louer toute l\'année au Val d\'Europe ?']],
  'tarif-conciergerie-airbnb': [['Combien ça coûte ?', 'Combien coûte une conciergerie ?'], COMPRIS],
};
// Lieux où le site ne publie pas de revenus : leurs deux questions ne promettent aucun chiffre.
const PAR_LIEU = {
  Paris: [PARIS, AUTOUR],
  Essonne: [['Faut-il une autorisation ?', 'Faut-il une autorisation en Essonne ?'], AUDIT],
  'Val-d\'Oise': [['Faut-il une autorisation ?', 'Faut-il une autorisation dans le Val-d\'Oise ?'], AUDIT],
};

function questionsDe(page) {
  if (page.type === 'article') return PAR_GUIDE[String(page.url).split('/').pop()] || [];
  if (['commune', 'departement', 'zone'].includes(page.type)) {
    const lieu = page.inName || 'à ' + page.name;
    if (PAR_LIEU[page.name]) return PAR_LIEU[page.name];
    return [
      page.type === 'departement' ? ['Où puis-je louer ?', `Où louer une résidence secondaire ${lieu} ?`] : ['Ai-je le droit de louer ?', `Puis-je louer une résidence secondaire ${lieu} ?`],
      ['Combien ça rapporte ?', `Combien rapporte un logement ${lieu} ?`],
    ];
  }
  return PAR_TYPE[page.type] || [];
}

// Encart rendu ; vide quand l'assistant n'est pas servi ou que la page n'a pas de question. Aucun titre (hn) : il n'entre
// ni dans le sommaire ni dans le plan de la page. build.js le retire du texte des fichiers llms et de l'index.
function encartQuestions(site, page) {
  if (!site.assets.chatJs || !site.chat || site.chat.questionsDansLaPage === false || page.host) return '';
  const qs = questionsDe(page);
  if (!qs.length) return '';
  const boutons = qs.map(([b, q]) => `<button type="button" class="question-page" data-question="${esc(q)}"><span>${esc(b)}</span>${FLECHE}</button>`).join('');
  return `<div class="questions-page" role="group" aria-label="Questions à poser à l'assistant Coolok"><p class="questions-page-titre">${BULLE}Demandez à l'assistant</p><div class="questions-page-liste">${boutons}</div><p class="questions-page-note">Réponse par IA, d'après ce site. Échanges <a href="/mentions-legales#donnees-personnelles">conservés six mois</a>.</p></div>`;
}

module.exports = { questionsDe, encartQuestions, PAR_GUIDE };
