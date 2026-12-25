// A lancer sur le PC du serveur (Node 18+) : node sneaky-stats.js "C:\chemin\serveur" "https://xxx.firebasedatabase.app/stats.json?auth=SECRET"
const fs = require('fs'), path = require('path');
const [dir, url, world = 'world'] = process.argv.slice(2);
if (!dir) { console.log('Usage : node sneaky-stats.js <dossier serveur> [url stats.json] [monde]'); process.exit(1); }
const SAVE = path.join(__dirname, 'stats-local.json');
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const db = read(SAVE, { players: {}, history: [], seen: 0 });
const add = (who, text, at = Date.now()) => db.history.unshift({ at, who, text });
let tail = db.seen || 0;
function readLog() {
  let buf; try { buf = fs.readFileSync(path.join(dir, 'logs', 'latest.log')); } catch { return; }
  if (buf.length < tail) tail = 0;                       // nouveau fichier de log
  const end = buf.lastIndexOf(10) + 1; if (end <= tail) return;
  for (const l of buf.slice(tail, end).toString('utf8').split(/\r?\n/)) {
    const m = l.match(/Server thread\/INFO\].*?\]?: (\w{3,16}) (joined the game|left the game|has (?:made the advancement|completed the challenge|reached the goal) \[(.+)\])$/);
    if (m) add(m[1], m[3] ? 'Succès : ' + m[3] : m[2] === 'joined the game' ? 's’est connecté' : 's’est déconnecté');
  }
  tail = db.seen = end;
}
function readStats() {
  const names = Object.fromEntries(read(path.join(dir, 'usercache.json'), []).map((u) => [u.uuid, u.name]));
  const folder = [path.join(dir, world, 'stats'), path.join(dir, world, 'players', 'stats')].find(fs.existsSync);
  if (!folder) return console.log('Dossier de stats introuvable');
  for (const f of fs.readdirSync(folder)) {
    const id = f.replace('.json', ''), s = read(path.join(folder, f), {}).stats, name = names[id];
    if (!s || !name) continue;
    const c = s['minecraft:custom'] || {}, n = (k) => c['minecraft:' + k] || 0, mined = s['minecraft:mined'] || {};
    const p = {
      name, deaths: n('deaths'), hours: Math.round(n('play_time') / 7200) / 10, kills: n('player_kills'), mobs: n('mob_kills'),
      km: Math.round(['walk', 'sprint', 'crouch', 'swim', 'boat', 'horse', 'aviate'].reduce((t, k) => t + n(k + '_one_cm'), 0) / 10000) / 10,
      blocks: Object.values(mined).reduce((a, b) => a + b, 0),
      diamonds: (mined['minecraft:diamond_ore'] || 0) + (mined['minecraft:deepslate_diamond_ore'] || 0)
    };
    const old = db.players[id];
    if (old) {
      if (p.deaths > old.deaths) add(name, p.deaths - old.deaths > 1 ? `est mort ${p.deaths - old.deaths} fois` : 'est mort');
      if (p.kills > old.kills) add(name, `a éliminé ${p.kills - old.kills} joueur(s)`);
      if (p.diamonds > old.diamonds) add(name, `a miné ${p.diamonds - old.diamonds} minerai(s) de diamant`);
    }
    db.players[id] = p;
  }
}
async function tick() {
  readLog(); readStats(); db.history = db.history.slice(0, 200);
  fs.writeFileSync(SAVE, JSON.stringify(db));
  const out = { updated: Date.now(), players: Object.values(db.players), history: db.history };
  if (!url) return console.log(JSON.stringify(out));
  try { const r = await fetch(url, { method: 'PUT', body: JSON.stringify(out) }); if (!r.ok) console.log('Envoi refusé : HTTP ' + r.status); }
  catch (e) { console.log('Envoi impossible : ' + e.message); }
}
tick(); if (url) setInterval(tick, 60000);
