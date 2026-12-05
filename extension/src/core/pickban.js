// Pick & ban : reconstruction de l'ordre du draft à partir de ce que l'écran montre.
// Règle EVA : draft alterné, l'équipe qui commence (à gauche à l'écran = Équipe A) fait les étapes 1, 3, 5, 7 (et 9).

const ORDER = { BO3: ['Ban', 'Ban', 'Pick', 'Pick', 'Ban', 'Ban', 'Pick'], BO5: ['Ban', 'Ban', 'Pick', 'Pick', 'Ban', 'Ban', 'Pick', 'Pick', 'Pick'] };

export const stepsFor = format => (ORDER[format] || ORDER.BO3).map((k, i) => `${i + 1} · ${k}`);

// pb = { format, left: {tag, bans: [b1, b2]}, right: {tag, bans}, picks: [dans l'ordre affiché] }
// opts.picksKnownByTeam : vrai si l'écran indique qui a pické quoi (diffusions) ; sinon c'est déduit de l'alternance.
export function buildDraft(pb, opts = {}) {
  const cols = stepsFor(pb.format), bans = { A: [...pb.left.bans], B: [...pb.right.bans] }, picks = [...pb.picks];
  const steps = cols.map((col, i) => {
    const team = i % 2 === 0 ? 'A' : 'B', isBan = col.endsWith('Ban');
    const map = (isBan ? bans[team].shift() : picks.shift()) ?? null;
    return { col, map, team, deduced: isBan ? true : !opts.picksKnownByTeam };
  });
  return { commence: 'Équipe A', steps };
}
