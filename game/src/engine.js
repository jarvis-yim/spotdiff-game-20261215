// Pure game rules for Twinlight: campaign shape, scoring and
// hit-testing. No DOM here, so the whole loop can be exercised
// headlessly in Node.

export const PANEL_W = 760;
export const PANEL_H = 560;

export const DIFFICULTIES = {
  casual: {
    id: 'casual', label: 'Casual',
    diffBase: 4, diffStep: 1, diffMax: 8,
    timeBase: 150, timeStep: -6, timeMin: 95,
    hints: 5, lives: 4, hintPenalty: 40, missPenalty: 25,
  },
  classic: {
    id: 'classic', label: 'Classic',
    diffBase: 5, diffStep: 1, diffMax: 10,
    timeBase: 120, timeStep: -7, timeMin: 70,
    hints: 3, lives: 3, hintPenalty: 75, missPenalty: 50,
  },
  expert: {
    id: 'expert', label: 'Expert',
    diffBase: 7, diffStep: 1, diffMax: 12,
    timeBase: 95, timeStep: -6, timeMin: 55,
    hints: 2, lives: 3, hintPenalty: 120, missPenalty: 80,
  },
};

export const CAMPAIGN_LEVELS = 6;

export function levelConfig(difficultyId, levelIndex) {
  const d = DIFFICULTIES[difficultyId] || DIFFICULTIES.classic;
  const i = Math.max(0, Math.min(CAMPAIGN_LEVELS - 1, levelIndex));
  return {
    level: i + 1,
    differences: Math.min(d.diffMax, d.diffBase + i * d.diffStep),
    timeLimit: Math.max(d.timeMin, d.timeBase + i * d.timeStep),
    hints: d.hints,
    lives: d.lives,
  };
}

// Score for one find: a base that grows with the streak, so clean
// fast play is rewarded without making a single miss catastrophic.
export function findScore(streak) {
  return 100 + Math.min(150, Math.max(0, streak) * 25);
}

export function levelBonus(secondsLeft, mistakes) {
  const timeBonus = Math.round(Math.max(0, secondsLeft)) * 5;
  const cleanBonus = mistakes === 0 ? 250 : 0;
  return { timeBonus, cleanBonus, total: timeBonus + cleanBonus };
}

export function gradeFor(ratio) {
  if (ratio >= 0.92) return 'S';
  if (ratio >= 0.8) return 'A';
  if (ratio >= 0.65) return 'B';
  if (ratio >= 0.45) return 'C';
  return 'D';
}

// Find the nearest still-hidden difference within its generous
// radius of a click at panel coordinates (x, y). Returns the
// difference object or null for a miss.
export function hitTest(differences, foundIds, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const diff of differences) {
    if (foundIds.has(diff.id)) continue;
    const dx = x - diff.x;
    const dy = y - diff.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= diff.r && dist < bestDist) {
      best = diff;
      bestDist = dist;
    }
  }
  return best;
}

export function makeStats() {
  return {
    score: 0, finds: 0, misses: 0, hintsUsed: 0,
    streak: 0, bestStreak: 0, levelsCleared: 0,
  };
}

export function accuracy(stats) {
  const clicks = stats.finds + stats.misses;
  return clicks === 0 ? 1 : stats.finds / clicks;
}
