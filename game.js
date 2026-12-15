const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = canvas.width = window.innerWidth;
let H = canvas.height = window.innerHeight;
window.addEventListener('resize', () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; });

const MAP_W = 1600, MAP_H = 1400;
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type) {
  try {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;
    if (type === 'slash') {
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(560, now); osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
      gain.gain.setValueAtTime(0.12, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.start(now); osc.stop(now + 0.12);
    } else if (type === 'coin') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(880, now); osc.frequency.setValueAtTime(1320, now + 0.06);
      gain.gain.setValueAtTime(0.14, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
      osc.start(now); osc.stop(now + 0.2);
    } else if (type === 'oof') {
      osc.type = 'triangle'; osc.frequency.setValueAtTime(240, now); osc.frequency.linearRampToValueAtTime(125, now + 0.26);
      gain.gain.setValueAtTime(0.28, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.26);
      osc.start(now); osc.stop(now + 0.26);
    }
  } catch(e) {}
}

const state = JSON.parse(localStorage.getItem('rbx2017_v2') || 'null') || {
  tix: 0, bag: 0, maxBag: 15, rebirths: 0,
  gearId: 'linked_sword', pets: [], x: 300, y: 340
};
document.getElementById('version-badge').innerText = `v${window.GAME_CONTENT.version} | ${window.GAME_CONTENT.lastUpdateNote}`;

const keys = {};
let lastSwing = 0, swingAnim = 0, shakeTime = 0, zoneCooldown = 0;
let nodes = [], particles = [], debris = [], bots = [];

const BOT_PHRASES = ["pls free pet!!", "1v1 me noob", "OOF!", "selling dominus", "lag??", "ez tix", "watch out guest 666"];

function spawnNode() {
  const isPvp = Math.random() > 0.4;
  const pool = window.GAME_CONTENT.blocks.filter(b => b.zone === (isPvp ? 'pvp' : 'safe'));
  const tpl = pool[Math.floor(Math.random() * pool.length)] || window.GAME_CONTENT.blocks[0];
  nodes.push({
    ...tpl, maxHp: tpl.hp, hitFlash: 0,
    x: isPvp ? 120 + Math.random() * (MAP_W - 240) : 120 + Math.random() * (MAP_W - 240),
    y: isPvp ? 560 + Math.random() * (MAP_H - 640) : 310 + Math.random() * 160
  });
}
for (let i = 0; i < 32; i++) spawnNode();

const BOT_NAMES = ["Guest 666", "Builderman_99", "xX_NoobSlayer_Xx", "EpikDuck2017", "TelamonFan", "Guest_1337"];
BOT_NAMES.forEach((name, i) => {
  bots.push({
    name, x: 250 + Math.random() * 1100, y: 600 + Math.random() * 650,
    hp: 60, maxHp: 60, vx: 0, vy: 0, tix: 50 + i * 40,
    color: i === 0 ? "#111111" : ["#0d69ac", "#c4281c", "#f5cd30", "#27462d", "#6b327c"][i % 5],
    timer: 0, chat: "", chatTimer: 60 + i * 50
  });
});

function addFloatText(x, y, text, color = "#fff") {
  particles.push({ x, y, text, color, life: 50, vy: -1.3 });
}

function spawnDebris(x, y, colors) {
  colors.forEach(c => {
    for (let i = 0; i < 2; i++) {
      debris.push({
        x, y, vx: (Math.random() - 0.5) * 9, vy: (Math.random() - 0.5) * 9,
        size: 8 + Math.random() * 8, color: c, life: 45, rot: Math.random() * 6
      });
    }
  });
}

function renderHotbar() {
  const hb = document.getElementById('hotbar');
  hb.innerHTML = '';
  window.GAME_CONTENT.gears.forEach((g, idx) => {
    const div = document.createElement('div');
    div.className = 'slot' + (state.gearId === g.id ? ' active' : '');
    div.innerHTML = `<b style="color:${g.color}">[${idx+1}]</b><span>${g.name}</span>`;
    div.onclick = () => { state.gearId = g.id; renderHotbar(); };
    hb.appendChild(div);
  });
}
renderHotbar();

window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.key >= '1' && e.key <= '9') {
    const g = window.GAME_CONTENT.gears[parseInt(e.key) - 1];
    if (g) { state.gearId = g.id; renderHotbar(); }
  }
});
window.addEventListener('keyup', e => keys[e.code] = false);
canvas.addEventListener('pointerdown', () => attack());

function getPetMult() {
  return state.pets.reduce((acc, p) => acc + (p.mult - 1), 1) * (1 + state.rebirths * 2);
}

function attack() {
  const gear = window.GAME_CONTENT.gears.find(g => g.id === state.gearId) || window.GAME_CONTENT.gears[0];
  if (!gear.power || Date.now() - lastSwing < gear.cooldown) return;
  lastSwing = Date.now(); swingAnim = 10;
  playSound('slash');
  const dmg = Math.ceil(gear.power * getPetMult());

  nodes.forEach((n, idx) => {
    if (Math.hypot(n.x - state.x, n.y - state.y) <= gear.range + n.size) {
      n.hp -= dmg; n.hitFlash = 5; shakeTime = 4;
      addFloatText(n.x, n.y - 22, `-${dmg}`, "#ffeb3b");
      if (n.hp <= 0) {
        const gain = Math.ceil(n.reward * getPetMult());
        state.bag = Math.min(state.maxBag, state.bag + gain);
        spawnDebris(n.x, n.y, [n.color, "#ffffff"]);
        addFloatText(n.x, n.y - 38, `+${gain} Bag`, "#4aa3df");
        nodes.splice(idx, 1);
        spawnNode();
      }
    }
  });

  bots.forEach(b => {
    if (Math.hypot(b.x - state.x, b.y - state.y) <= gear.range + 28) {
      b.hp -= dmg; shakeTime = 6;
      addFloatText(b.x, b.y - 28, `-${dmg}`, "#ff5252");
      if (b.hp <= 0) {
        playSound('oof');
        spawnDebris(b.x, b.y, [b.color, "#f5cd30", "#4b974b"]);
        addFloatText(b.x, b.y - 45, "OOF! +25 Tix", "#f5cd30");
        state.tix += 25; b.tix = Math.max(0, b.tix - 15);
        b.hp = b.maxHp; b.x = 200 + Math.random() * 1200; b.y = 600 + Math.random() * 700;
      }
    }
  });
}

function drawRobloxChar(x, y, torsoColor, name, isPlayer = false, chat = "") {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.beginPath(); ctx.ellipse(0, 22, 16, 7, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = "#4b974b"; ctx.fillRect(-11, 6, 10, 16); ctx.fillRect(1, 6, 10, 16);
  ctx.fillStyle = torsoColor; ctx.fillRect(-13, -12, 26, 19);
  ctx.fillStyle = "#f5cd30"; ctx.fillRect(-20, -12, 6, 17); ctx.fillRect(14, -12, 6, 17);
  ctx.fillRect(-10, -28, 20, 15);
  ctx.fillStyle = "#111"; ctx.fillRect(-5, -23, 2, 3); ctx.fillRect(3, -23, 2, 3); ctx.fillRect(-4, -17, 8, 2);

  if (isPlayer) {
    const gear = window.GAME_CONTENT.gears.find(g => g.id === state.gearId) || window.GAME_CONTENT.gears[0];
    ctx.save(); ctx.translate(18, -4);
    if (swingAnim > 0) ctx.rotate(Math.sin(swingAnim * 0.45) * 1.9);
    ctx.fillStyle = gear.color; ctx.fillRect(0, -30, 5, 30);
    ctx.fillStyle = "#555"; ctx.fillRect(-3, -4, 11, 3);
    ctx.restore();
  }

  ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
  ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillText(name, 1, -35);
  ctx.fillStyle = "#fff"; ctx.fillText(name, 0, -36);

  if (chat) {
    ctx.font = "11px sans-serif";
    const w = ctx.measureText(chat).width + 14;
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.roundRect(-w/2, -64, w, 20, 6); ctx.fill();
    ctx.strokeStyle = "#222"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#111"; ctx.fillText(chat, 0, -50);
  }
  ctx.restore();
}

function updateLeaderboard() {
  const list = [{ name: "You (2017)", tix: Math.floor(state.tix), you: true }, ...bots.map(b => ({ name: b.name, tix: b.tix, you: false }))];
  list.sort((a, b) => b.tix - a.tix);
  document.getElementById('lb-list').innerHTML = list.slice(0, 6).map(p =>
    `<div class="lb-row ${p.you ? 'lb-you' : ''}"><span>${p.name}</span><span>${p.tix}</span></div>`
  ).join('');
}

let frame = 0;
function update() {
  frame++;
  const gear = window.GAME_CONTENT.gears.find(g => g.id === state.gearId) || window.GAME_CONTENT.gears[0];
  const spd = 4.0 + (gear.speedBonus || 0);
  if (keys['KeyW'] || keys['ArrowUp']) state.y -= spd;
  if (keys['KeyS'] || keys['ArrowDown']) state.y += spd;
  if (keys['KeyA'] || keys['ArrowLeft']) state.x -= spd;
  if (keys['KeyD'] || keys['ArrowRight']) state.x += spd;

  state.x = Math.max(30, Math.min(MAP_W - 30, state.x));
  state.y = Math.max(50, Math.min(MAP_H - 30, state.y));

  if (swingAnim > 0) swingAnim--;
  if (shakeTime > 0) shakeTime--;
  if (zoneCooldown > 0) zoneCooldown--;

  const z = window.GAME_CONTENT.zones;
  if (Math.hypot(state.x - z.sell.x, state.y - z.sell.y) < z.sell.r && state.bag > 0) {
    state.tix += state.bag; playSound('coin');
    addFloatText(state.x, state.y - 30, `+${state.bag} TIX!`, "#f5cd30");
    state.bag = 0;
  }
  if (zoneCooldown === 0 && Math.hypot(state.x - z.egg.x, state.y - z.egg.y) < z.egg.r && state.tix >= z.egg.cost) {
    state.tix -= z.egg.cost; zoneCooldown = 40; playSound('coin');
    const pet = window.GAME_CONTENT.pets[Math.floor(Math.random() * window.GAME_CONTENT.pets.length)];
    state.pets.push(pet);
    if (state.pets.length > 3) state.pets.shift();
    addFloatText(state.x, state.y - 42, `HATCHED: ${pet.name}!`, "#ff88ff");
  }
  if (zoneCooldown === 0 && z.bag && Math.hypot(state.x - z.bag.x, state.y - z.bag.y) < z.bag.r && state.tix >= z.bag.cost) {
    state.tix -= z.bag.cost; state.maxBag += 15; zoneCooldown = 40; playSound('coin');
    addFloatText(state.x, state.y - 42, `BAG UPGRADED!`, "#4aa3df");
  }
  if (zoneCooldown === 0 && Math.hypot(state.x - z.rebirth.x, state.y - z.rebirth.y) < z.rebirth.r && state.tix >= z.rebirth.cost) {
    state.tix = 0; state.bag = 0; state.rebirths += 1; state.maxBag += 30; zoneCooldown = 50; playSound('coin');
    addFloatText(state.x, state.y - 42, `REBIRTH #${state.rebirths}!`, "#ff5959");
  }

  bots.forEach(b => {
    b.timer--;
    if (b.timer <= 0) { b.vx = (Math.random() - 0.5) * 2.8; b.vy = (Math.random() - 0.5) * 2.8; b.timer = 60 + Math.random() * 70; }
    b.x = Math.max(60, Math.min(MAP_W - 60, b.x + b.vx));
    b.y = Math.max(540, Math.min(MAP_H - 60, b.y + b.vy));
    b.chatTimer--;
    if (b.chatTimer <= 0) {
      b.chat = b.chat ? "" : BOT_PHRASES[Math.floor(Math.random() * BOT_PHRASES.length)];
      b.chatTimer = b.chat ? 140 : 180 + Math.random() * 200;
    }
  });

  particles.forEach((p, i) => { p.y += p.vy; p.life--; if (p.life <= 0) particles.splice(i, 1); });
  debris.forEach((d, i) => { d.x += d.vx; d.y += d.vy; d.vx *= 0.92; d.vy *= 0.92; d.life--; if (d.life <= 0) debris.splice(i, 1); });

  document.getElementById('ui-tix').innerText = Math.floor(state.tix);
  document.getElementById('ui-bag').innerText = `${Math.floor(state.bag)}/${state.maxBag}`;
  document.getElementById('ui-reb').innerText = state.rebirths;
  if (frame % 30 === 0) {
    updateLeaderboard();
    localStorage.setItem('rbx2017_v2', JSON.stringify(state));
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  const sx = shakeTime > 0 ? (Math.random() - 0.5) * 8 : 0;
  const sy = shakeTime > 0 ? (Math.random() - 0.5) * 8 : 0;
  const camX = W / 2 - state.x + sx, camY = H / 2 - state.y + sy;
  ctx.save(); ctx.translate(camX, camY);

  // Baseplates
  ctx.fillStyle = "#4b974b"; ctx.fillRect(0, 0, MAP_W, 500);
  ctx.fillStyle = "#333333"; ctx.fillRect(0, 500, MAP_W, MAP_H - 500);

  // Classic Studs Grid
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  for (let gx = 0; gx < MAP_W; gx += 32) {
    for (let gy = 0; gy < MAP_H; gy += 32) {
      ctx.beginPath(); ctx.arc(gx + 16, gy + 16, 5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Border Wall
  ctx.strokeStyle = "#111"; ctx.lineWidth = 12; ctx.strokeRect(0, 0, MAP_W, MAP_H);

  // Zone Divider
  ctx.fillStyle = "#e74c3c"; ctx.fillRect(0, 496, MAP_W, 8);
  ctx.font = "bold 20px sans-serif"; ctx.textAlign = "left";
  ctx.fillStyle = "#fff"; ctx.fillText("SAFE SPAWN & SHOPS", 30, 480);
  ctx.fillStyle = "#ff6b6b"; ctx.fillText("CROSSROADS PVP ARENA (HIGH REWARDS)", 30, 528);

  // Pad Zones
  Object.values(window.GAME_CONTENT.zones).forEach(z => {
    ctx.fillStyle = z.color; ctx.globalAlpha = 0.3;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = z.color; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(z.label, z.x, z.y - 2);
    if (z.sub) { ctx.font = "11px sans-serif"; ctx.fillStyle = "#eee"; ctx.fillText(z.sub, z.x, z.y + 14); }
  });

  // Nodes with HP bar
  nodes.forEach(n => {
    if (n.hitFlash > 0) n.hitFlash--;
    ctx.fillStyle = n.hitFlash > 0 ? "#fff" : n.color;
    ctx.fillRect(n.x - n.size/2, n.y - n.size/2, n.size, n.size);
    ctx.strokeStyle = "#111"; ctx.lineWidth = 2; ctx.strokeRect(n.x - n.size/2, n.y - n.size/2, n.size, n.size);
    // HP Bar
    const bw = n.size + 10;
    ctx.fillStyle = "#111"; ctx.fillRect(n.x - bw/2, n.y - n.size/2 - 12, bw, 5);
    ctx.fillStyle = "#2ecc71"; ctx.fillRect(n.x - bw/2, n.y - n.size/2 - 12, bw * Math.max(0, n.hp / n.maxHp), 5);
  });

  // Debris
  debris.forEach(d => {
    ctx.fillStyle = d.color; ctx.fillRect(d.x - d.size/2, d.y - d.size/2, d.size, d.size);
  });

  // Bots & Player
  bots.forEach(b => drawRobloxChar(b.x, b.y, b.color, b.name, false, b.chat));
  drawRobloxChar(state.x, state.y, "#0d69ac", "You (2017)", true);

  // Pets
  state.pets.forEach((p, i) => {
    const ang = Date.now() * 0.0035 + i * 2.1;
    const px = state.x + Math.cos(ang) * 44, py = state.y + Math.sin(ang) * 44;
    ctx.fillStyle = p.color; ctx.fillRect(px - 9, py - 9, 18, 18);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.strokeRect(px - 9, py - 9, 18, 18);
  });

  // Floating text
  particles.forEach(p => {
    ctx.font = "bold 15px sans-serif"; ctx.fillStyle = p.color; ctx.textAlign = "center";
    ctx.fillText(p.text, p.x, p.y);
  });

  ctx.restore();
  requestAnimationFrame(() => { update(); draw(); });
}
draw();
