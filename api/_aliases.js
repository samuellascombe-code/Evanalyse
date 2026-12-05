// Dictionnaire des pseudos affichés en jeu → pseudo de la fiche (propriété « Surnoms » des fiches Joueurs, séparés par des virgules).
const plain = p => p ? (p.title || p.rich_text || []).map(t => t.plain_text).join('') : '';
module.exports = players => {
  const out = {};
  for (const p of players) {
    const pseudo = plain(p.properties['Pseudo']); if (!pseudo) continue;
    out[pseudo.toUpperCase()] = pseudo;
    [plain(p.properties['Surnoms']), plain(p.properties['Pseudo en jeu'])].join(',').split(',').map(s => s.trim().toUpperCase()).filter(Boolean).forEach(s => { out[s] = pseudo; });
  }
  return out;
};
