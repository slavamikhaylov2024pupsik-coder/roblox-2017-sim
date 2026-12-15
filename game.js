const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = canvas.width = window.innerWidth;
let H = canvas.height = window.innerHeight;
window.addEventListener('resize', () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; });

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type) {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain); gain.connect(audioCtx.destination);
  const now = audioCtx.currentTime;
  if (type === 'slash') {
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(520, now); osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
    gain.gain.setValueAtTime(0.15, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
    osc.start(now); osc.stop(now + 0.12);
  } else if (type === 'coin') {
    osc.type = 'sine'; osc.frequency.setValueAtTime(880, now); osc.frequency.setValueAtTime(1320, now + 0.06);
    gain.gain.setValueAtTime(0.15, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    osc.start(now); osc.stop(now + 0.2);
  } else if (type === 'oof') {
    osc.type = 'triangle'; osc.frequency.setValueAtTime(240, now); osc.frequency.linearRampToValueAtTime(130, now + 0.25);
    gain.gain.setValueAtTime(0.3, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
    osc.start(now); osc.stop(now + 0.25);
  }
}

const state = JSON.parse(localStorage.getItem('rbx2017_save') || 'null') || {
  tix: 0, bag: 0, maxBag: 15, rebirths: 0,
  gearId: 'linked_sword', unlockedGears: ['linked_sword', 'speed_coil'],
  pets: [], x: 250, y: 320, hp: 100
};
document.getElementById('version-badge').innerText = `v${window.GAME_CONTENT.version} | ${window.GAME_CONTENT.lastUpdateNote}`;

const keys = {};
let mouse = { x: W/2, y: H/2, down: false };
let lastSwing = 0, swingAnim = 0;
let nodes = [], particles = [], bots = [];

function spawnNode() {
  const isPvp = Math.random() > 0.45;
  const pool = window.GAME_CONTENT.blocks.filter(b => b.zone === (isPvp ? 'pvp' : 'safe'));
  const tpl = pool[Math.floor(Math.random() * pool.length)] || window.GAME_CONTENT.blocks[0];
  nodes.push({
    ...tpl, maxHp: tpl.hp,
    x: isPvp ? 200 + Math.random() * 900 : 120 + Math.random() * 500,
    y: isPvp ? 520 + Math.random() * 550 : 260 + Math.random() * 180
  });
}
for (let i = 0; i < 22; i++) spawnNode();

for (let i = 0; i < 5; i++) {
  bots.push({
    name: i === 0 ? "Guest 666" : "Noob_" + (100 + i),
    x: 350 + Math.random() * 600, y: 580 + Math.random() * 400,
    hp: 60, vx: 0, vy: 0, color: i === 0 ? "#111" : "#0d69ac", timer: 0
  });
}

function addFloatText(x, y, text, color = "#fff") {
  particles.push({ x, y, text, color, life: 45, vy: -1.2 });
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
canvas.addEventListener('pointerdown', e => { mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY; attack(); });
canvas.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
window.addEventListener('pointerup', () => mouse.down = false);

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
      n.hp -= dmg;
      addFloatText(n.x, n.y - 20, `-${dmg}`, "#ffeb3b");
      if (n.hp <= 0) {
        const gain = Math.ceil(n.reward * getPetMult());
        state.bag = Math.min(state.maxBag, state.bag + gain);
        addFloatText(n.x, n.y - 35, `+${gain} Bag`, "#4aa3df");
        nodes.splice(idx, 1);
        spawnNode();
      }
    }
  });

  bots.forEach(b => {
    if (Math.hypot(b.x - state.x, b.y - state.y) <= gear.range + 25) {
      b.hp -= dmg;
      addFloatText(b.x, b.y - 25, `-${dmg}`, "#ff5252");
      if (b.hp <= 0) {
        playSound('oof');
        addFloatText(b.x, b.y - 40, "OOF! +20 Tix", "#f5cd30");
        state.tix += 20;
        b.hp = 60; b.x = 300 + Math.random() * 700; b.y = 600 + Math.random() * 400;
      }
    }
  });
}

function drawRobloxChar(x, y, torsoColor, name, isPlayer = false) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.beginPath(); ctx.ellipse(0, 22, 16, 7, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = "#4b974b"; ctx.fillRect(-11, 6, 10, 16); ctx.fillRect(1, 6, 10, 16);
  ctx.fillStyle = torsoColor; ctx.fillRect(-13, -12, 26, 19);
  ctx.fillStyle = "#f5cd30"; ctx.fillRect(-20, -12, 6, 17); ctx.fillRect(14, -12, 6, 17);
  ctx.fillRect(-10, -28, 20, 15);
  ctx.fillStyle = "#111"; ctx.fillRect(-5, -23, 2, 3); ctx.fillRect(3, -23, 2, 3);
  ctx.fillRect(-4, -17, 8, 2);
  if (isPlayer) {
    const gear = window.GAME_CONTENT.gears.find(g => g.id === state.gearId) || window.GAME_CONTENT.gears[0];
    ctx.save(); ctx.translate(18, -4);
    if (swingAnim > 0) ctx.rotate(Math.sin(swingAnim * 0.4) * 1.8);
    ctx.fillStyle = gear.color; ctx.fillRect(0, -28, 5, 28);
    ctx.restore();
  }
  ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillText(name, 1, -35);
  ctx.fillStyle = "#fff"; ctx.fillText(name, 0, -36);
  ctx.restore();
}

function update() {
  const gear = window.GAME_CONTENT.gears.find(g => g.id === state.gearId) || window.GAME_CONTENT.gears[0];
  const spd = 3.5 + (gear.speedBonus || 0);
  if (keys['KeyW'] || keys['ArrowUp']) state.y -= spd;
  if (keys['KeyS'] || keys['ArrowDown']) state.y += spd;
  if (keys['KeyA'] || keys['ArrowLeft']) state.x -= spd;
  if (keys['KeyD'] || keys['ArrowRight']) state.x += spd;
  if (swingAnim > 0) swingAnim--;

  const z = window.GAME_CONTENT.zones;
  if (Math.hypot(state.x - z.sell.x, state.y - z.sell.y) < z.sell.r && state.bag > 0) {
    state.tix += state.bag; playSound('coin');
    addFloatText(state.x, state.y - 30, `+${state.bag} TIX!`, "#f5cd30");
    state.bag = 0;
  }
  if (Math.hypot(state.x - z.egg.x, state.y - z.egg.y) < z.egg.r && state.tix >= z.egg.cost) {
    state.tix -= z.egg.cost; playSound('coin');
    const pet = window.GAME_CONTENT.pets[Math.floor(Math.random() * window.GAME_CONTENT.pets.length)];
    state.pets.push(pet);
    if (state.pets.length > 3) state.pets.shift();
    addFloatText(state.x, state.y - 40, `Hatched ${pet.name}!`, "#ff88ff");
  }
  if (Math.hypot(state.x - z.rebirth.x, state.y - z.rebirth.y) < z.rebirth.r && state.tix >= z.rebirth.cost) {
    state.tix = 0; state.bag = 0; state.rebirths += 1; state.maxBag += 25; playSound('coin');
    addFloatText(state.x, state.y - 40, `REBIRTH #${state.rebirths}!`, "#ff5959");
  }

  bots.forEach(b => {
    b.timer--;
    if (b.timer <= 0) { b.vx = (Math.random() - 0.5) * 2.5; b.vy = (Math.random() - 0.5) * 2.5; b.timer = 60 + Math.random() * 60; }
    b.x = Math.max(100, Math.min(1200, b.x + b.vx));
    b.y = Math.max(480, Math.min(1100, b.y + b.vy));
  });

  particles.forEach((p, i) => { p.y += p.vy; p.life--; if (p.life <= 0) particles.splice(i, 1); });

  document.getElementById('ui-tix').innerText = Math.floor(state.tix);
  document.getElementById('ui-bag').innerText = `${Math.floor(state.bag)}/${state.maxBag}`;
  document.getElementById('ui-reb').innerText = state.rebirths;
  localStorage.setItem('rbx2017_save', JSON.stringify(state));
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  const camX = W / 2 - state.x, camY = H / 2 - state.y;
  ctx.save(); ctx.translate(camX, camY);

  ctx.fillStyle = "#3a7d3a"; ctx.fillRect(0, 0, 1400, 460);
  ctx.fillStyle = "#2b2b2b"; ctx.fillRect(0, 460, 1400, 740);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let gx = 0; gx < 1400; gx += 32) {
    for (let gy = 0; gy < 1200; gy += 32) {
      ctx.beginPath(); ctx.arc(gx + 16, gy + 16, 5, 0, Math.PI * 2); ctx.fill();
    }
  }

  ctx.fillStyle = "#ff3300"; ctx.fillRect(0, 456, 1400, 8);
  ctx.font = "bold 18px sans-serif"; ctx.fillStyle = "#fff";
  ctx.fillText("SAFE SPAWN ZONE", 30, 440);
  ctx.fillStyle = "#ff5252"; ctx.fillText("CROSSROADS PVP ARENA (2X LOOT)", 30, 488);

  Object.values(window.GAME_CONTENT.zones).forEach(z => {
    ctx.fillStyle = z.color; ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = z.color; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(z.label, z.x, z.y + 4);
  });

  nodes.forEach(n => {
    ctx.fillStyle = n.color; ctx.fillRect(n.x - n.size/2, n.y - n.size/2, n.size, n.size);
    ctx.strokeStyle = "#111"; ctx.lineWidth = 2; ctx.strokeRect(n.x - n.size/2, n.y - n.size/2, n.size, n.size);
    ctx.fillStyle = "#fff"; ctx.font = "11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(`${n.type} (${n.hp})`, n.x, n.y - n.size/2 - 6);
  });

  bots.forEach(b => drawRobloxChar(b.x, b.y, b.color, b.name, false));
  drawRobloxChar(state.x, state.y, "#0d69ac", "You (2017)", true);

  state.pets.forEach((p, i) => {
    const ang = Date.now() * 0.003 + i * 2.1;
    const px = state.x + Math.cos(ang) * 42, py = state.y + Math.sin(ang) * 42;
    ctx.fillStyle = p.color; ctx.fillRect(px - 8, py - 8, 16, 16);
    ctx.strokeStyle = "#fff"; ctx.strokeRect(px - 8, py - 8, 16, 16);
  });

  particles.forEach(p => {
    ctx.font = "bold 14px sans-serif"; ctx.fillStyle = p.color; ctx.textAlign = "center";
    ctx.fillText(p.text, p.x, p.y);
  });

  ctx.restore();
  requestAnimationFrame(() => { update(); draw(); });
}
draw();
