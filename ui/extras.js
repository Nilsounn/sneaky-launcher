(() => {
const g = (i) => document.getElementById(i);
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
/* ===== Stats & historique ===== */
const CATS = [['hours','Temps de jeu',' h'],['kills','Joueurs éliminés',''],['deaths','Morts',''],['mobs','Monstres tués',''],['diamonds','Diamants minés',''],['blocks','Blocs minés',''],['km','Distance',' km']];
let data = null, cat = 'hours', filter = 'all';
const me = () => g('name').textContent.toLowerCase();
const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.floor(m / 60)} h` : `il y a ${Math.floor(m / 1440)} j`; };
const chips = (list, on, pick) => { const w = mk('div','mtabs'); for (const [k, label] of list) { const b = mk('button','tab' + (k === on ? ' on' : ''), label); b.onclick = () => { pick(k); draw(); }; w.append(b); } return w; };
function draw() {
  const box = g('stats'); box.textContent = '';
  if (!data || !data.players) return box.append(mk('div','msg','Pas encore de stats. Lance serveur/sneaky-stats.js sur le PC du serveur.'));
  const mine = data.players.find((p) => p.name.toLowerCase() === me());
  if (mine) { const row = mk('div','mine'); for (const [k, label, u] of CATS) { const c = mk('div'); const rank = 1 + data.players.filter((p) => p[k] > mine[k]).length; c.append(mk('small','',label), mk('b','',mine[k] + u), mk('small','','n° ' + rank)); row.append(c); } box.append(row); }
  const cols = mk('div','scols'), left = mk('div'), right = mk('div');
  left.append(mk('h3','','Classement'), chips(CATS, cat, (k) => cat = k));
  const sorted = [...data.players].sort((a, b) => b[cat] - a[cat]).slice(0, 10), max = sorted[0]?.[cat] || 1, unit = CATS.find((c) => c[0] === cat)[2];
  sorted.forEach((p, i) => { const r = mk('div','rank' + (p === mine ? ' me' : '')); r.style.setProperty('--w', (p[cat] / max * 100) + '%'); r.append(mk('span','',`${i + 1}. ${p.name}`), mk('b','',p[cat] + unit)); left.append(r); });
  right.append(mk('h3','','Historique'), chips([['all','Tout'],['me','Moi'],['win','Succès'],['pvp','Morts et combats']], filter, (k) => filter = k));
  const list = (data.history || []).filter((e) => filter === 'all' || (filter === 'me' ? e.who.toLowerCase() === me() : filter === 'win' ? e.text.startsWith('Succès') : /mort|éliminé/.test(e.text))).slice(0, 60);
  for (const e of list) { const r = mk('div','ev'); r.append(mk('b','',e.who), mk('span','',' ' + e.text), mk('small','',ago(e.at))); right.append(r); }
  if (!list.length) right.append(mk('div','msg','Rien à afficher pour l’instant.'));
  cols.append(left, right); box.append(cols);
}
async function load() { const d = await sneaky.serverStats(); if (d) data = d; draw(); }
document.querySelector('.nav[data-v="stats"]').addEventListener('click', load);
setInterval(() => { if (g('stats').classList.contains('on')) load(); }, 60000);

/* ===== Mini-jeu pendant le lancement ===== */
const ov = mk('div'); ov.id = 'game';
ov.innerHTML = '<div><b>Cours, petit chat !</b><span></span><button class="small">Fermer</button></div><canvas width="480" height="180"></canvas><div class="bar"><i></i></div><small>Espace ou clic pour sauter</small>';
document.body.append(ov);
const cv = ov.querySelector('canvas'), x = cv.getContext('2d'), score = ov.querySelector('span'), fill = ov.querySelector('.bar i');
let run = false, y, vy, trees, pts, speed, dead, last, best = +localStorage.getItem('catBest') || 0;
const reset = () => { y = 0; vy = 0; trees = []; pts = 0; speed = 190; dead = false; };
const jump = () => { if (dead) reset(); else if (y === 0) vy = 440; };
const rect = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), w, h); };
function frame(t) {
  if (!run) return;
  const dt = Math.min((t - last) / 1000 || 0, .05); last = t;
  if (!dead) {
    vy -= 1300 * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = 0;
    speed += 4 * dt; pts += dt * 10;
    const end = trees[trees.length - 1];
    if (!end || end.x < 480 - 190 - Math.random() * 260) trees.push({ x: 490, h: 24 + Math.random() * 22 });
    trees.forEach((o) => o.x -= speed * dt); trees = trees.filter((o) => o.x > -30);
    if (trees.some((o) => o.x < 82 && o.x + 16 > 48 && y < o.h - 6)) { dead = true; best = Math.max(best, Math.floor(pts)); localStorage.setItem('catBest', best); }
  }
  rect('#0a1a40', 0, 0, 480, 180); rect('#dbe9ff', 0, 150, 480, 30);
  for (const o of trees) for (let i = 0; i < 3; i++) rect('#2f8a5a', o.x + 6 - i * 3, 150 - o.h + i * o.h / 3 - 2, 6 + i * 6, o.h / 3 + 2);
  const b = 150 - y;
  rect('#ff5a12', 48, b - 22, 30, 16); rect('#ff5a12', 66, b - 34, 18, 16); rect('#ff5a12', 66, b - 40, 5, 7); rect('#ff5a12', 79, b - 40, 5, 7); rect('#1a0a05', 77, b - 29, 3, 3);
  rect('#e8340c', 40, b - 30, 8, 14); rect('#e8340c', 50, b - 6, 6, 6); rect('#e8340c', 70, b - 6, 6, 6);
  if (dead) { x.fillStyle = '#fff'; x.font = '18px sans-serif'; x.textAlign = 'center'; x.fillText('Perdu ! Saute pour recommencer', 240, 70); }
  score.textContent = `Score ${Math.floor(pts)} · Record ${best}`;
  requestAnimationFrame(frame);
}
const open = () => { if (run) return; run = true; reset(); last = performance.now(); fill.style.width = '0'; ov.classList.add('on'); requestAnimationFrame(frame); };
const close = () => { run = false; ov.classList.remove('on'); };
ov.querySelector('button').onclick = close; cv.onpointerdown = jump;
addEventListener('keydown', (e) => { if (run && e.code === 'Space') { e.preventDefault(); if (!e.repeat) jump(); } });
sneaky.on('state', (s) => { if (s === 'busy') { document.activeElement.blur(); open(); } else close(); });
sneaky.on('prog', (p) => { if (p) fill.style.width = Math.min(100, p.ratio * 100) + '%'; });
})();
