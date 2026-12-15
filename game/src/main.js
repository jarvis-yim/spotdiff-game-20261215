// Twinlight — spot-the-difference campaign.
// Two procedurally painted twins per scene; click where they differ.

import { Rng, todaySeed, randomSeed } from './rng.js';
import {
  PANEL_W, PANEL_H, DIFFICULTIES, CAMPAIGN_LEVELS,
  levelConfig, findScore, levelBonus, gradeFor, hitTest,
  makeStats, accuracy,
} from './engine.js';
import { generateScene, twinView } from './scenes.js';
import { drawScene, drawRing } from './render.js';
import { Sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const els = {
  left: $('canvasLeft'), right: $('canvasRight'),
  figLeft: $('figLeft'), figRight: $('figRight'),
  scene: $('hudScene'), score: $('hudScore'), found: $('hudFound'),
  time: $('hudTime'), lives: $('hudLives'), streak: $('hudStreak'),
  nameLeft: $('nameLeft'), nameRight: $('nameRight'),
  message: $('message'), hintCount: $('hintCount'),
  btnHint: $('btnHint'), btnPause: $('btnPause'), btnMute: $('btnMute'),
  banner: $('banner'), bannerBig: $('bannerBig'), bannerSmall: $('bannerSmall'),
  overlayTitle: $('overlayTitle'), overlayHelp: $('overlayHelp'),
  overlayPause: $('overlayPause'), overlayResults: $('overlayResults'),
  seedLabel: $('seedLabel'),
};
const ctxL = els.left.getContext('2d');
const ctxR = els.right.getContext('2d');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const game = {
  phase: 'title', // title | playing | banner | paused | results
  seed: params.get('seed') || 'twinlight-1',
  difficulty: DIFFICULTIES[params.get('difficulty')] ? params.get('difficulty') : 'classic',
  levelIndex: 0,
  scene: null,
  diffByObjectId: new Map(),
  foundIds: new Set(),
  stats: makeStats(),
  timeLeft: 0,
  lives: 3,
  hintsLeft: 3,
  mistakesThisLevel: 0,
  hintPulse: null, // {x, y, until}
  marks: [], // transient wrong-click crosses {x, y, until}
  popups: [], // floating score text {x, y, text, color, born}
  crosshair: null, // keyboard aim {x, y}
  lastTickSecond: -1,
  frozen: Boolean(shot),
  victory: false,
};

const sfx = new Sfx();

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

function setMessage(text, kind) {
  els.message.textContent = text;
  els.message.className = kind || '';
}

function loadLevel(index) {
  game.levelIndex = index;
  const cfg = levelConfig(game.difficulty, index);
  game.scene = generateScene(game.seed, index, cfg.differences);
  game.diffByObjectId = new Map(game.scene.differences.map((d) => [d.objectId, d]));
  game.foundIds = new Set();
  game.timeLeft = cfg.timeLimit;
  game.lives = cfg.lives;
  game.hintsLeft = cfg.hints;
  game.mistakesThisLevel = 0;
  game.hintPulse = null;
  game.marks = [];
  game.popups = [];
  game.lastTickSecond = -1;
  els.nameLeft.textContent = game.scene.theme.name;
  els.nameRight.textContent = game.scene.theme.name;
  updateHud();
}

function updateHud() {
  const cfg = levelConfig(game.difficulty, game.levelIndex);
  els.scene.textContent = game.scene
    ? 'Scene ' + cfg.level + '/' + CAMPAIGN_LEVELS + ' · ' + game.scene.theme.name
    : '—';
  els.score.textContent = String(game.stats.score);
  els.found.textContent = game.foundIds.size + '/' +
    (game.scene ? game.scene.differences.length : 0);
  els.time.textContent = fmtTime(game.timeLeft);
  els.time.classList.toggle('low', game.timeLeft <= 15 && game.phase === 'playing');
  els.lives.textContent = '♥'.repeat(Math.max(0, game.lives)) +
    '♡'.repeat(Math.max(0, cfg.lives - game.lives));
  els.streak.textContent = '×' + game.stats.streak;
  els.hintCount.textContent = '(' + game.hintsLeft + ')';
  els.btnHint.disabled = game.phase !== 'playing' || game.hintsLeft <= 0;
  els.btnPause.disabled = game.phase !== 'playing' && game.phase !== 'paused';
}

function leftViews() {
  return game.scene.objects.filter((o) => !o.extraOnly);
}

function rightViews() {
  return game.scene.objects
    .map((o) => twinView(o, game.diffByObjectId))
    .filter(Boolean);
}

function drawPanel(ctx, views, now) {
  drawScene(ctx, game.scene.theme, views, game.seed + ':' + game.levelIndex);
  // Found rings on both panels, gently breathing unless the user
  // asked for reduced motion.
  for (const diff of game.scene.differences) {
    if (!game.foundIds.has(diff.id)) continue;
    const pulse = reducedMotion ? 0 : Math.sin(now / 320) * 2.5;
    drawRing(ctx, diff.x, diff.y, Math.min(diff.r, 52) + pulse, '#2ee6a8', 5);
  }
  if (game.hintPulse && now < game.hintPulse.until) {
    const t = 1 - (game.hintPulse.until - now) / 2200;
    const r = 26 + (reducedMotion ? 30 : Math.abs(Math.sin(t * Math.PI * 3)) * 44);
    drawRing(ctx, game.hintPulse.x, game.hintPulse.y, r, '#ffd166', 5);
  }
  for (const mark of game.marks) {
    if (now > mark.until) continue;
    ctx.strokeStyle = '#ff6b81';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    const r = 15;
    ctx.beginPath();
    ctx.moveTo(mark.x - r, mark.y - r);
    ctx.lineTo(mark.x + r, mark.y + r);
    ctx.moveTo(mark.x + r, mark.y - r);
    ctx.lineTo(mark.x - r, mark.y + r);
    ctx.stroke();
  }
  if (game.crosshair && game.phase === 'playing') {
    const { x, y } = game.crosshair;
    ctx.strokeStyle = 'rgba(255,209,102,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 26, y); ctx.lineTo(x - 8, y);
    ctx.moveTo(x + 8, y); ctx.lineTo(x + 26, y);
    ctx.moveTo(x, y - 26); ctx.lineTo(x, y - 8);
    ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 26);
    ctx.stroke();
  }
  for (const pop of game.popups) {
    const age = (now - pop.born) / 1100;
    if (age >= 1) continue;
    ctx.globalAlpha = 1 - age * age;
    ctx.font = '800 30px "Avenir Next", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(16,12,38,0.85)';
    const y = pop.y - 34 - age * 44;
    ctx.strokeText(pop.text, pop.x, y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, y);
    ctx.globalAlpha = 1;
  }
}

function draw(now) {
  if (!game.scene) return;
  drawPanel(ctxL, leftViews(), now);
  drawPanel(ctxR, rightViews(), now);
}

function showBanner(big, small, ms) {
  els.bannerBig.textContent = big;
  els.bannerSmall.textContent = small;
  els.banner.classList.add('show');
  window.setTimeout(() => els.banner.classList.remove('show'), ms || 1900);
}

function startRun() {
  game.stats = makeStats();
  game.victory = false;
  els.overlayTitle.hidden = true;
  els.overlayResults.hidden = true;
  els.overlayPause.hidden = true;
  game.phase = 'playing';
  loadLevel(0);
  setMessage('Find ' + game.scene.differences.length + ' differences in ' +
    game.scene.theme.name + '.', '');
  updateHud();
}

function guess(x, y, figure) {
  if (game.phase !== 'playing') return;
  const now = performance.now();
  const diff = hitTest(game.scene.differences, game.foundIds, x, y);
  if (diff) {
    game.foundIds.add(diff.id);
    game.stats.finds++;
    game.stats.streak++;
    game.stats.bestStreak = Math.max(game.stats.bestStreak, game.stats.streak);
    const gained = findScore(game.stats.streak - 1);
    game.stats.score += gained;
    game.popups.push({ x: diff.x, y: diff.y, text: '+' + gained, color: '#2ee6a8', born: now });
    sfx.found(game.stats.streak);
    const left = game.scene.differences.length - game.foundIds.size;
    setMessage(diff.label + '! ' + (left > 0 ? left + ' to go.' : 'Scene complete!'), 'good');
    if (left === 0) {
      updateHud();
      window.setTimeout(levelCleared, 650);
      game.phase = 'banner';
    }
  } else {
    const d = DIFFICULTIES[game.difficulty];
    game.stats.misses++;
    game.stats.streak = 0;
    game.mistakesThisLevel++;
    game.lives--;
    game.stats.score = Math.max(0, game.stats.score - d.missPenalty);
    game.marks.push({ x, y, until: now + 750 });
    game.popups.push({ x, y, text: '-' + d.missPenalty, color: '#ff6b81', born: now });
    sfx.wrong();
    if (figure && !reducedMotion) {
      figure.classList.remove('shake');
      void figure.offsetWidth;
      figure.classList.add('shake');
    }
    if (game.lives <= 0) {
      setMessage('Out of lives — the twins keep their secrets this time.', 'bad');
      updateHud();
      window.setTimeout(() => endRun(false), 800);
      game.phase = 'banner';
    } else {
      setMessage('Not a difference. ' + game.lives +
        (game.lives === 1 ? ' life' : ' lives') + ' left.', 'bad');
    }
  }
  updateHud();
}

function levelCleared() {
  const bonus = levelBonus(game.timeLeft, game.mistakesThisLevel);
  game.stats.score += bonus.total;
  game.stats.levelsCleared++;
  const isLast = game.levelIndex >= CAMPAIGN_LEVELS - 1;
  if (isLast) {
    endRun(true);
    return;
  }
  sfx.levelClear();
  showBanner('Scene cleared!',
    '+' + bonus.timeBonus + ' time bonus' +
    (bonus.cleanBonus ? ' · +' + bonus.cleanBonus + ' flawless' : ''));
  game.phase = 'banner';
  updateHud();
  window.setTimeout(() => {
    loadLevel(game.levelIndex + 1);
    game.phase = 'playing';
    setMessage('Scene ' + (game.levelIndex + 1) + ': ' + game.scene.theme.name +
      ' — ' + game.scene.differences.length + ' differences.', '');
    updateHud();
  }, 2000);
}

function endRun(won) {
  game.victory = won;
  game.phase = 'results';
  // Grade against a par score for the difficulty: clearing every
  // scene cleanly with time to spare should land near S.
  const par = CAMPAIGN_LEVELS * 1050 + (game.difficulty === 'expert' ? 900 : 0);
  const ratio = game.stats.score / par;
  $('resultsTitle').textContent = won ? '🏆 Every twin unmasked!' : 'The light faded…';
  $('resultsGrade').textContent = gradeFor(won ? Math.max(ratio, 0.5) : ratio * 0.8);
  $('resultsTag').textContent = won
    ? 'Six scenes, every difference found. The twins salute you.'
    : 'You cleared ' + game.stats.levelsCleared + ' of ' + CAMPAIGN_LEVELS +
      ' scenes. The differences are still out there.';
  $('resScore').textContent = String(game.stats.score);
  $('resScenes').textContent = game.stats.levelsCleared + '/' + CAMPAIGN_LEVELS;
  $('resAccuracy').textContent = Math.round(accuracy(game.stats) * 100) + '%';
  $('resFound').textContent = String(game.stats.finds);
  $('resStreak').textContent = '×' + game.stats.bestStreak;
  $('resHints').textContent = String(game.stats.hintsUsed);
  $('resultsSeed').textContent = game.seed;
  els.overlayResults.hidden = false;
  if (won) sfx.fanfare(); else sfx.gameOver();
  updateHud();
}

function useHint() {
  if (game.phase !== 'playing' || game.hintsLeft <= 0) return;
  const hidden = game.scene.differences.filter((d) => !game.foundIds.has(d.id));
  if (!hidden.length) return;
  const rng = new Rng(game.seed + ':hint:' + game.stats.hintsUsed + ':' + game.levelIndex);
  const target = hidden[Math.floor(rng.next() * hidden.length)];
  game.hintsLeft--;
  game.stats.hintsUsed++;
  const penalty = DIFFICULTIES[game.difficulty].hintPenalty;
  game.stats.score = Math.max(0, game.stats.score - penalty);
  game.hintPulse = { x: target.x, y: target.y, until: performance.now() + 2200 };
  game.popups.push({ x: target.x, y: target.y, text: '-' + penalty, color: '#ffd166', born: performance.now() });
  sfx.hint();
  setMessage('Something near the golden ring is not what it seems…', '');
  updateHud();
}

function togglePause(force) {
  if (game.phase === 'playing' && force !== false) {
    game.phase = 'paused';
    els.overlayPause.hidden = false;
  } else if (game.phase === 'paused' && force !== true) {
    game.phase = 'playing';
    els.overlayPause.hidden = true;
  }
  updateHud();
}

function toTitle() {
  game.phase = 'title';
  els.overlayPause.hidden = true;
  els.overlayResults.hidden = true;
  els.overlayTitle.hidden = false;
  els.seedLabel.textContent = game.seed;
  loadLevel(0);
  setMessage('', '');
  updateHud();
}

function panelPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * PANEL_W,
    y: ((event.clientY - rect.top) / rect.height) * PANEL_H,
  };
}

for (const [canvas, figure] of [[els.left, els.figLeft], [els.right, els.figRight]]) {
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const p = panelPoint(canvas, event);
    game.crosshair = null;
    guess(p.x, p.y, figure);
  });
}

function selectDifficulty(id) {
  game.difficulty = id;
  for (const btn of document.querySelectorAll('#difficultyRow button')) {
    btn.classList.toggle('selected', btn.dataset.difficulty === id);
  }
  if (game.phase === 'title') loadLevel(0);
}

for (const btn of document.querySelectorAll('#difficultyRow button')) {
  btn.addEventListener('click', () => { sfx.click(); selectDifficulty(btn.dataset.difficulty); });
}

$('btnStart').addEventListener('click', () => { sfx.ensure(); sfx.click(); startRun(); });
$('btnAgain').addEventListener('click', () => { sfx.click(); startRun(); });
$('btnResultsTitle').addEventListener('click', () => { sfx.click(); toTitle(); });
$('btnQuitTitle').addEventListener('click', () => { sfx.click(); toTitle(); });
$('btnResume').addEventListener('click', () => { sfx.click(); togglePause(false); });
els.btnPause.addEventListener('click', () => togglePause());
els.btnHint.addEventListener('click', useHint);
$('btnRestart').addEventListener('click', () => { sfx.click(); startRun(); });
$('btnDaily').addEventListener('click', () => {
  game.seed = todaySeed();
  els.seedLabel.textContent = game.seed;
  loadLevel(0);
  setMessage('Daily seed loaded — same scenes for everyone today.', '');
});
$('btnRandom').addEventListener('click', () => {
  game.seed = randomSeed();
  els.seedLabel.textContent = game.seed;
  loadLevel(0);
  setMessage('New seed: ' + game.seed, '');
});
const openHelp = () => { els.overlayHelp.hidden = false; };
const closeHelp = () => { els.overlayHelp.hidden = true; };
$('btnHelp').addEventListener('click', openHelp);
$('btnHelpTitle').addEventListener('click', openHelp);
$('btnHelpClose').addEventListener('click', closeHelp);
els.btnMute.addEventListener('click', () => {
  sfx.muted = !sfx.muted;
  els.btnMute.textContent = sfx.muted ? '🔇 Muted' : '🔊 Sound';
  if (!sfx.muted) sfx.click();
});

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { els.btnMute.click(); return; }
  if (key === 'h') {
    if (els.overlayHelp.hidden) openHelp(); else closeHelp();
    return;
  }
  if (key === 'escape') {
    if (!els.overlayHelp.hidden) { closeHelp(); return; }
    togglePause();
    return;
  }
  if (key === 'p') { togglePause(); return; }
  if (key === ' ' || key === 'enter') {
    if (game.phase === 'title' && els.overlayHelp.hidden) {
      event.preventDefault();
      sfx.ensure();
      startRun();
      return;
    }
    if (game.phase === 'results') {
      event.preventDefault();
      startRun();
      return;
    }
    if (game.phase === 'paused') {
      event.preventDefault();
      togglePause(false);
      return;
    }
    if (game.phase === 'playing' && game.crosshair) {
      event.preventDefault();
      guess(game.crosshair.x, game.crosshair.y, els.figLeft);
      return;
    }
  }
  if (game.phase !== 'playing') return;
  const step = event.shiftKey ? 42 : 16;
  if (!game.crosshair) game.crosshair = { x: PANEL_W / 2, y: PANEL_H / 2 };
  if (key === 'arrowleft') { game.crosshair.x -= step; event.preventDefault(); }
  else if (key === 'arrowright') { game.crosshair.x += step; event.preventDefault(); }
  else if (key === 'arrowup') { game.crosshair.y -= step; event.preventDefault(); }
  else if (key === 'arrowdown') { game.crosshair.y += step; event.preventDefault(); }
  else return;
  game.crosshair.x = Math.max(8, Math.min(PANEL_W - 8, game.crosshair.x));
  game.crosshair.y = Math.max(8, Math.min(PANEL_H - 8, game.crosshair.y));
});

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (game.phase === 'playing' && !game.frozen) {
    game.timeLeft -= dt;
    const whole = Math.ceil(game.timeLeft);
    if (whole !== game.lastTickSecond) {
      game.lastTickSecond = whole;
      if (whole <= 10 && whole > 0) sfx.tick();
      updateHud();
    }
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      setMessage('Time up — ' + (game.scene.differences.length - game.foundIds.size) +
        ' differences stayed hidden.', 'bad');
      game.phase = 'banner';
      updateHud();
      window.setTimeout(() => endRun(false), 900);
    }
  }
  draw(now);
  requestAnimationFrame(frame);
}

// Screenshot / demo deep links: ?shot=title|play|hard|victory
// render a rich state immediately, timer frozen.
function setupShot(kind) {
  game.frozen = true;
  if (kind === 'title') {
    game.phase = 'title';
    loadLevel(0);
    return;
  }
  els.overlayTitle.hidden = true;
  if (kind === 'play') {
    game.stats = makeStats();
    game.phase = 'playing';
    loadLevel(1);
    game.stats.score = 475;
    game.stats.streak = 3;
    game.stats.bestStreak = 3;
    game.stats.finds = 3;
    game.timeLeft = 74;
    for (const diff of game.scene.differences.slice(0, 3)) game.foundIds.add(diff.id);
    setMessage(game.scene.differences[2].label + '! ' +
      (game.scene.differences.length - 3) + ' to go.', 'good');
    updateHud();
    return;
  }
  if (kind === 'hard') {
    game.difficulty = 'expert';
    game.stats = makeStats();
    game.phase = 'playing';
    loadLevel(5);
    game.stats.score = 2840;
    game.stats.streak = 5;
    game.stats.bestStreak = 7;
    game.stats.finds = 5;
    game.lives = 2;
    game.timeLeft = 41;
    for (const diff of game.scene.differences.slice(0, 5)) game.foundIds.add(diff.id);
    const next = game.scene.differences[5];
    if (next) game.hintPulse = { x: next.x, y: next.y, until: performance.now() + 60000 };
    setMessage('Expert finale — ' + (game.scene.differences.length - 5) +
      ' differences still hiding.', '');
    updateHud();
    return;
  }
  if (kind === 'victory') {
    game.stats = makeStats();
    game.phase = 'playing';
    loadLevel(5);
    for (const diff of game.scene.differences) game.foundIds.add(diff.id);
    game.stats.score = 6125;
    game.stats.finds = 45;
    game.stats.misses = 3;
    game.stats.bestStreak = 14;
    game.stats.hintsUsed = 2;
    game.stats.levelsCleared = CAMPAIGN_LEVELS;
    game.timeLeft = 33;
    setMessage('Scene complete!', 'good');
    endRun(true);
    updateHud();
  }
}

selectDifficulty(game.difficulty);
els.seedLabel.textContent = game.seed;
if (shot) setupShot(shot);
else {
  game.phase = 'title';
  loadLevel(0);
}
updateHud();
requestAnimationFrame(frame);

// Harmless debug hook for automated playtests.
window.__game = {
  game,
  startRun,
  guess,
  useHint,
  differences: () => game.scene.differences.map((d) => ({ ...d })),
};
