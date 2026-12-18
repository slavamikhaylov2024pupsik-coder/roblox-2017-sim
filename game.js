const canvas = document.getElementById('game') || (() => {
  const c = document.createElement('canvas');
  c.id = 'game';
  document.body.appendChild(c);
  return c;
})();
const ctx = canvas.getContext('2d');

let W = canvas.width = window.innerWidth;
let H = canvas.height = window.innerHeight;

window.addEventListener('resize', () => { 
  W = canvas.width = window.innerWidth; 
  H = canvas.height = window.innerHeight; 
  initField(); 
});

// Audio Synthesizer (Web Audio API)
const AudioContextClass = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
function initAudio() {
  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
}

function playSfx(type) {
  try {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'dig') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280 + Math.random() * 80, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.08);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.start(t);
      osc.stop(t + 0.08);
    } else if (type === 'pop') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(650, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.14);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.start(t);
      osc.stop(t + 0.14);
    } else if (type === 'token') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, t);
      osc.frequency.setValueAtTime(659.25, t + 0.04);
      osc.frequency.setValueAtTime(783.99, t + 0.08);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.start(t);
      osc.stop(t + 0.18);
    } else if (type === 'sting') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(450, t);
      osc.frequency.exponentialRampToValueAtTime(160, t + 0.1);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.start(t);
      osc.stop(t + 0.1);
    } else if (type === 'sprout') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(400, t);
      osc.frequency.linearRampToValueAtTime(880, t + 0.25);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.start(t);
      osc.stop(t + 0.3);
    } else if (type === 'fanfare') {
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, t + idx * 0.07);
        g.gain.setValueAtTime(0.15, t + idx * 0.07);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.07 + 0.25);
        o.connect(g);
        g.connect(audioCtx.destination);
        o.start(t + idx * 0.07);
        o.stop(t + idx * 0.07 + 0.26);
      });
    }
  } catch (e) {}
}

// Fallback Default Content if window.SWARM_CONTENT is missing
if (!window.SWARM_CONTENT) {
  window.SWARM_CONTENT = {
    version: "1.0.0",
    tools: [
      { id: "scooper", name: "Plastic Scooper", cost: 0, power: 3, radius: 42, cooldown: 250, color: "#dfe6e9" },
      { id: "rake", name: "Golden Rake", cost: 150, power: 10, radius: 58, cooldown: 220, color: "#f5cd30" },
      { id: "scythe", name: "Crimson Scythe", cost: 750, power: 30, radius: 76, cooldown: 180, color: "#ff4757" },
      { id: "porcelain", name: "Porcelain Dipper", cost: 3500, power: 90, radius: 98, cooldown: 150, color: "#70a1ff" }
    ],
    bags: [
      { id: "pouch", name: "Tiny Pouch", cost: 0, cap: 60 },
      { id: "jar", name: "Honey Jar", cost: 100, cap: 250 },
      { id: "backpack", name: "Red Backpack", cost: 500, cap: 1200 },
      { id: "canister", name: "Porcelain Port-O-Hive", cost: 2500, cap: 6000 }
    ],
    fields: [
      { id: "dandelion", name: "Dandelion Field", reqBees: 0, mult: 1, bg: "#3b873e", colors: ["#ffffff", "#f5cd30"] },
      { id: "strawberry", name: "Strawberry Field", reqBees: 3, mult: 2.5, bg: "#2e6f40", colors: ["#ff4757", "#ffffff", "#ff6b81"] },
      { id: "bamboo", name: "Blue Flower Field", reqBees: 6, mult: 6, bg: "#265c42", colors: ["#1e90ff", "#70a1ff", "#ffffff"] },
      { id: "mountain", name: "Mountain Top", reqBees: 10, mult: 18, bg: "#34495e", colors: ["#ff4757", "#1e90ff", "#f5cd30"] }
    ],
    beeTypes: [
      { id: "basic", name: "Basic Bee", rarity: "Common", color: "#f5cd30", stripe: "#111", gather: 3, speed: 3.4, token: "honey" },
      { id: "bomber", name: "Bomber Bee", rarity: "Rare", color: "#dfe4ea", stripe: "#2f3542", gather: 6, speed: 3.8, token: "bomb" },
      { id: "hasty", name: "Hasty Bee", rarity: "Rare", color: "#fffa65", stripe: "#e67e22", gather: 5, speed: 5.4, token: "haste" },
      { id: "crimson", name: "Crimson Bee", rarity: "Legendary", color: "#ff4757", stripe: "#111", gather: 15, speed: 4.8, token: "crit" },
      { id: "tabby", name: "Tabby Bee", rarity: "Mythic", color: "#ff9f43", stripe: "#5f27cd", gather: 38, speed: 5.8, token: "mega" }
    ]
  };
}

// State Management
const rawSave = localStorage.getItem('bss2d_save');
const state = JSON.parse(rawSave || 'null') || {
  honey: 50,
  pollen: 0,
  toolId: 'scooper',
  bagId: 'pouch',
  fieldId: 'dandelion',
  unlockedTools: ['scooper'],
  unlockedBags: ['pouch'],
  bees: [{ typeId: 'basic', level: 1, gifted: false, bond: 0 }],
  eggCost: 60,
  rjCost: 300,
  converting: false,
  quest: {
    bear: "Black Bear",
    title: "Pollen Foraging I",
    target: 200,
    progress: 0,
    reward: 150,
    tier: 1
  },
  combo: 0,
  frenzy: 0
};

if (!state.quest) {
  state.quest = { bear: "Black Bear", title: "Pollen Foraging I", target: 200, progress: 0, reward: 150, tier: 1 };
}

// Active Entities
const mouse = { x: W / 2, y: H / 2, down: false };
let flowers = [];
let tokens = [];
let popups = [];
let beeEntities = [];
let sprouts = [];
let particles = [];
let boss = null;
let shake = 0;
let globalTick = 0;
let lastDigTime = 0;
let comboTimer = 0;

function getTool() { return window.SWARM_CONTENT.tools.find(t => t.id === state.toolId) || window.SWARM_CONTENT.tools[0]; }
function getBag() { return window.SWARM_CONTENT.bags.find(b => b.id === state.bagId) || window.SWARM_CONTENT.bags[0]; }
function getField() { return window.SWARM_CONTENT.fields.find(f => f.id === state.fieldId) || window.SWARM_CONTENT.fields[0]; }
function getBeeDef(typeId) { return window.SWARM_CONTENT.beeTypes.find(b => b.id === typeId) || window.SWARM_CONTENT.beeTypes[0]; }

// Field Grid Initialization
function initField() {
  flowers = [];
  const f = getField();
  const cols = 20;
  const rows = 12;
  const fieldW = W * 0.58;
  const fieldH = H * 0.65;
  const cellSize = Math.min(fieldW / cols, fieldH / rows);
  const startX = (W - cols * cellSize) / 2;
  const startY = 120 + (fieldH - rows * cellSize) / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      flowers.push({
        x: startX + c * cellSize + cellSize / 2,
        y: startY + r * cellSize + cellSize / 2,
        size: cellSize * 0.45,
        color: f.colors[Math.floor(Math.random() * f.colors.length)],
        growth: 1.0,
        petalCount: 5 + Math.floor(Math.random() * 2)
      });
    }
  }
}

function syncBees() {
  while (beeEntities.length < state.bees.length) {
    const idx = beeEntities.length;
    const beeData = state.bees[idx];
    const def = getBeeDef(beeData.typeId);
    beeEntities.push({
      dataIndex: idx,
      typeId: beeData.typeId,
      x: W / 2 + (Math.random() - 0.5) * 200,
      y: H / 2 + (Math.random() - 0.5) * 200,
      vx: 0, vy: 0, targetX: W / 2, targetY: H / 2,
      angle: 0, state: 'idle', actionTimer: Math.random() * 60,
      wingTimer: Math.random() * 10, beamTimer: 0, def: def
    });
  }
  if (beeEntities.length > state.bees.length) beeEntities.length = state.bees.length;
}

function addQuestProgress(amount) {
  if (!state.quest) return;
  state.quest.progress = Math.min(state.quest.target, state.quest.progress + amount);
  if (state.quest.progress >= state.quest.target) {
    state.honey += state.quest.reward;
    playSfx('fanfare');
    shake = 15;
    popups.push({ x: W / 2, y: 150, text: `🎉 QUEST COMPLETE! +${state.quest.reward} Honey`, color: "#f1c40f", life: 120, size: 24 });
    const nextTier = (state.quest.tier || 1) + 1;
    const bears = ["Black Bear", "Brown Bear", "Panda Bear", "Polar Bear"];
    const bear = bears[(nextTier - 1) % bears.length];
    state.quest = {
      bear: bear,
      title: `${bear}'s Quest #${nextTier}`,
      target: Math.round(200 * Math.pow(1.6, nextTier)),
      progress: 0,
      reward: Math.round(180 * Math.pow(1.65, nextTier)),
      tier: nextTier
    };
  }
}

function spawnToken(x, y, type, value = 1) {
  const angle = Math.random() * Math.PI * 2;
  const speed = 2.5 + Math.random() * 3;
  tokens.push({
    x: x, y: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1,
    type: type, value: value, life: 400, radius: 15
  });
}

function triggerBomb(x, y) {
  shake = 12;
  playSfx('pop');
  const blastRadius = 130;
  let gathered = 0;
  flowers.forEach(fl => {
    if (Math.hypot(fl.x - x, fl.y - y) < blastRadius && fl.growth > 0.2) {
      gathered += getTool().power * 2.5 * fl.growth;
      fl.growth = 0;
    }
  });
  const total = gathered * getField().mult;
  state.pollen = Math.min(getBag().cap, state.pollen + total);
  addQuestProgress(total);
  popups.push({ x: x, y: y, text: `💥 BOMB! +${Math.round(total)}`, color: '#e67e22', life: 60, size: 22 });
}

function spawnBoss() {
  if (boss) return;
  const isMondo = Math.random() < 0.3;
  const name = isMondo ? "Mondo Chick" : "King Beetle";
  const hp = isMondo ? 15000 : 8000;
  boss = { name, hp, maxHp: hp, x: W / 2, y: H / 2, targetX: W / 2, targetY: H / 2, size: 60, color: isMondo ? '#fffa65' : '#c0392b', timer: 0 };
  playSfx('sting');
}

function digAt(x, y) {
  const tool = getTool();
  const now = Date.now();
  if (now - lastDigTime < tool.cooldown * 0.8) return;
  lastDigTime = now;
  initAudio();
  playSfx('dig');
  state.combo++;
  comboTimer = 100;
  let dug = 0;
  flowers.forEach(fl => {
    if (Math.hypot(fl.x - x, fl.y - y) < tool.radius && fl.growth > 0.2) {
      const yieldAmt = tool.power * getField().mult * (1 + Math.min(2, state.combo * 0.02)) * fl.growth;
      dug += yieldAmt;
      fl.growth = 0;
      if (Math.random() < 0.05) spawnToken(fl.x, fl.y, 'honey', 10);
    }
  });
  if (dug > 0) {
    const space = getBag().cap - state.pollen;
    const added = Math.min(space, dug);
    state.pollen += added;
    addQuestProgress(added);
    popups.push({ x, y: y - 20, text: `+${Math.round(added)}`, color: space <= 0 ? '#ff4757' : '#ffffff', life: 40, size: 16 });
  }
}

function buyEgg() {
  if (state.honey >= state.eggCost) {
    state.honey -= state.eggCost;
    state.eggCost = Math.round(state.eggCost * 1.5);
    const types = window.SWARM_CONTENT.beeTypes;
    const r = Math.random();
    let picked = types[0];
    if (r > 0.95) picked = types[4]; else if (r > 0.85) picked = types[3]; else if (r > 0.6) picked = types[1];
    state.bees.push({ typeId: picked.id, level: 1, gifted: Math.random() < 0.05, bond: 0 });
    syncBees();
    playSfx('fanfare');
  }
}

function convert() {
  if (state.pollen <= 0) return;
  initAudio();
  const conv = Math.round(state.pollen * 1.2);
  state.honey += conv;
  state.pollen = 0;
  playSfx('fanfare');
  popups.push({ x: W / 2, y: H / 2, text: `🍯 MADE ${conv} HONEY!`, color: '#f1c40f', life: 90, size: 28 });
}

window.addEventListener('pointerdown', (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.down = true;
  // UI Buttons
  if (mouse.y > H - 80) {
    if (mouse.x > W / 2 - 80 && mouse.x < W / 2 + 80) convert();
    if (mouse.x < 200) buyEgg();
  }
  digAt(mouse.x, mouse.y);
});
window.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; if (mouse.down) digAt(mouse.x, mouse.y); });
window.addEventListener('pointerup', () => mouse.down = false);

function update() {
  globalTick++;
  syncBees();
  if (comboTimer > 0) { comboTimer--; if (comboTimer === 0) state.combo = 0; }
  if (shake > 0) shake *= 0.9;
  flowers.forEach(f => { if (f.growth < 1) f.growth += 0.003; });
  if (!boss && Math.random() < 0.0004) spawnBoss();

  if (boss) {
    boss.timer += 0.05;
    boss.x = W / 2 + Math.sin(boss.timer) * (W * 0.2);
    boss.y = H / 2 + Math.cos(boss.timer * 0.7) * (H * 0.1);
    if (globalTick % 120 === 0) {
      flowers.forEach(f => { if (Math.hypot(f.x - boss.x, f.y - boss.y) < 100) f.growth = 0; });
    }
  }

  beeEntities.forEach(bee => {
    const data = state.bees[bee.dataIndex];
    bee.wingTimer += 0.5;
    if (bee.beamTimer > 0) {
      bee.beamTimer--;
      flowers.forEach(f => {
        if (Math.hypot(f.x - bee.x, f.y - (bee.y + 40)) < 40 && f.growth > 0.1) {
          const bYield = bee.def.gather * 2 * getField().mult;
          state.pollen = Math.min(getBag().cap, state.pollen + bYield);
          f.growth = 0;
        }
      });
    }

    if (bee.actionTimer-- <= 0) {
      bee.actionTimer = 60 + Math.random() * 100;
      if (boss && Math.random() < 0.6) { bee.targetX = boss.x; bee.targetY = boss.y; bee.state = 'attack'; }
      else { const f = flowers[Math.floor(Math.random() * flowers.length)]; bee.targetX = f.x; bee.targetY = f.y; bee.state = 'gather'; }
      if (data.gifted && Math.random() < 0.1) bee.beamTimer = 60;
    }
    const dx = bee.targetX - bee.x, dy = bee.targetY - bee.y, dist = Math.hypot(dx, dy);
    if (dist > 5) { bee.vx += (dx / dist) * 0.4; bee.vy += (dy / dist) * 0.4; }
    bee.vx *= 0.92; bee.vy *= 0.92;
    bee.x += bee.vx * bee.def.speed * 0.5; bee.y += bee.vy * bee.def.speed * 0.5;
    bee.angle = Math.atan2(bee.vy, bee.vx);

    if (dist < 30) {
      if (bee.state === 'attack' && boss) {
        const dmg = bee.def.gather * (data.gifted ? 4 : 2);
        boss.hp -= dmg;
        playSfx('sting');
        if (boss.hp <= 0) { 
          state.honey += 5000; boss = null; playSfx('fanfare'); 
          for(let i=0; i<15; i++) spawnToken(W/2, H/2, 'honey', 20);
        }
      } else if (bee.state === 'gather') {
        const g = bee.def.gather * getField().mult * (data.gifted ? 2 : 1);
        state.pollen = Math.min(getBag().cap, state.pollen + g);
        addQuestProgress(g);
        if (Math.random() < 0.05) spawnToken(bee.x, bee.y, bee.def.token, 5);
      }
    }
  });

  for (let i = tokens.length - 1; i >= 0; i--) {
    const t = tokens[i]; t.life--; t.x += t.vx; t.y += t.vy; t.vx *= 0.95; t.vy *= 0.95;
    const dm = Math.hypot(mouse.x - t.x, mouse.y - t.y);
    if (dm < 150) { t.vx += (mouse.x - t.x) * 0.08; t.vy += (mouse.y - t.y) * 0.08; }
    if (dm < 30 || t.life <= 0) {
      if (dm < 30) {
        playSfx('token');
        if (t.type === 'honey') state.honey += t.value * 20;
        if (t.type === 'bomb') triggerBomb(t.x, t.y);
      }
      tokens.splice(i, 1);
    }
  }

  popups.forEach((p, i) => { p.life--; p.y -= 1; if (p.life <= 0) popups.splice(i, 1); });
  if (globalTick % 300 === 0) localStorage.setItem('bss2d_save', JSON.stringify(state));
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

  // Layout Sidebars
  ctx.fillStyle = '#1e272e';
  ctx.fillRect(0, 0, W * 0.18, H); // Left Panel
  ctx.fillRect(W * 0.82, 0, W * 0.18, H); // Right Panel

  // Field Arena
  ctx.fillStyle = getField().bg;
  ctx.fillRect(W * 0.18, 100, W * 0.64, H - 200);

  // Flowers
  flowers.forEach(f => {
    ctx.globalAlpha = 0.4 + f.growth * 0.6;
    ctx.fillStyle = f.color;
    for (let i = 0; i < f.petalCount; i++) {
      const ang = (i * Math.PI * 2) / f.petalCount;
      ctx.beginPath();
      ctx.arc(f.x + Math.cos(ang) * (f.size * 0.5), f.y + Math.sin(ang) * (f.size * 0.5), f.size * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f39c12';
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.size * 0.3, 0, Math.PI * 2);
    ctx.fill();
  });

  // Boss
  if (boss) {
    ctx.fillStyle = boss.color;
    ctx.beginPath();
    ctx.roundRect(boss.x - boss.size / 2, boss.y - boss.size / 2, boss.size, boss.size, 12);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.fillRect(boss.x - 15, boss.y - 10, 8, 8);
    ctx.fillRect(boss.x + 7, boss.y - 10, 8, 8);
    // HP Bar
    ctx.fillStyle = '#2c3e50'; ctx.fillRect(boss.x - 40, boss.y - boss.size, 80, 10);
    ctx.fillStyle = '#e74c3c'; ctx.fillRect(boss.x - 40, boss.y - boss.size, 80 * (boss.hp / boss.maxHp), 10);
  }

  // Tokens
  tokens.forEach(t => {
    ctx.fillStyle = t.type === 'honey' ? '#f1c40f' : '#e67e22';
    ctx.beginPath(); ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '12px Arial'; ctx.textAlign = 'center';
    ctx.fillText(t.type === 'honey' ? '🍯' : '💣', t.x, t.y + 5);
  });

  // Bees
  beeEntities.forEach(bee => {
    const data = state.bees[bee.dataIndex];
    ctx.save();
    ctx.translate(bee.x, bee.y);
    if (Math.cos(bee.angle) < 0) ctx.scale(-1, 1);
    // Gifted Aura
    if (data.gifted) {
      ctx.strokeStyle = '#f1c40f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.stroke();
    }
    // Wings
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    const w = Math.sin(bee.wingTimer) * 5;
    ctx.beginPath(); ctx.ellipse(-5, -12, 5, 10 + w, -0.3, 0, Math.PI * 2); ctx.fill();
    // Body
    ctx.fillStyle = bee.def.color; ctx.fillRect(-15, -10, 30, 20);
    ctx.fillStyle = bee.def.stripe; ctx.fillRect(-2, -10, 6, 20);
    ctx.fillStyle = '#000'; ctx.fillRect(8, -5, 4, 4);
    // Ability Beam
    if (bee.beamTimer > 0) {
      ctx.fillStyle = 'rgba(255, 255, 0, 0.4)';
      ctx.fillRect(-20, 10, 40, 60);
    }
    ctx.restore();
  });

  // UI - Top Quest Banner
  ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(W * 0.25, 15, W * 0.5, 70);
  ctx.strokeStyle = '#f1c40f'; ctx.strokeRect(W * 0.25, 15, W * 0.5, 70);
  ctx.fillStyle = '#f1c40f'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${state.quest.bear}: ${state.quest.title}`, W / 2, 40);
  ctx.fillStyle = '#34495e'; ctx.fillRect(W * 0.3, 50, W * 0.4, 15);
  ctx.fillStyle = '#2ecc71'; ctx.fillRect(W * 0.3, 50, (W * 0.4) * (state.quest.progress / state.quest.target), 15);
  ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif';
  ctx.fillText(`${Math.round(state.quest.progress)} / ${state.quest.target} Pollen`, W / 2, 62);

  // UI - Stats Bottom
  ctx.fillStyle = '#f1c40f'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`🍯 ${Math.floor(state.honey).toLocaleString()}`, 30, 50);
  ctx.fillText(`🎒 ${Math.floor(state.pollen).toLocaleString()} / ${getBag().cap.toLocaleString()}`, 30, 90);

  // Left Panel - Hive
  ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.fillText("MY HIVE", 20, 150);
  state.bees.slice(0, 15).forEach((b, i) => {
    ctx.fillStyle = getBeeDef(b.typeId).color;
    ctx.fillRect(20, 170 + i * 25, 15, 15);
    ctx.fillStyle = '#bdc3c7'; ctx.font = '12px sans-serif';
    ctx.fillText(`${getBeeDef(b.typeId).name} (Lv.${b.level})`, 45, 183 + i * 25);
  });

  // Right Panel - Shop
  ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.fillText("EQUIPMENT", W * 0.84, 150);
  ctx.font = '14px sans-serif';
  ctx.fillText(`Tool: ${getTool().name}`, W * 0.84, 180);
  ctx.fillText(`Bag: ${getBag().name}`, W * 0.84, 210);

  // Action Buttons
  ctx.fillStyle = '#27ae60'; ctx.fillRect(20, H - 70, 160, 50);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.fillText(`🐣 HATCH (${state.eggCost})`, 40, H - 38);
  ctx.fillStyle = '#f39c12'; ctx.fillRect(W / 2 - 80, H - 70, 160, 50);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText("🍯 CONVERT", W / 2, H - 38);

  popups.forEach(p => {
    ctx.globalAlpha = p.life / 40;
    ctx.fillStyle = p.color; ctx.font = `bold ${p.size}px sans-serif`;
    ctx.fillText(p.text, p.x, p.y);
  });

  ctx.restore();
  update();
  requestAnimationFrame(draw);
}

initField();
syncBees();
requestAnimationFrame(draw);
window.syncBees = syncBees; // Export for potential console use
window.state = state; // Export for debugging
window.spawnBoss = spawnBoss;
window.spawnToken = spawnToken;
window.triggerBomb = triggerBomb;
