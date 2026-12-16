const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = canvas.width = window.innerWidth;
let H = canvas.height = window.innerHeight;

window.addEventListener('resize', () => { 
  W = canvas.width = window.innerWidth; 
  H = canvas.height = window.innerHeight; 
  initField(); 
});

// Web Audio API Retro Bee & Synth Sound System
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSfx(type) {
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  const t = audioCtx.currentTime;

  if (type === 'dig') {
    const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.type = 'triangle'; osc.frequency.setValueAtTime(320 + Math.random()*120, t); osc.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    gain.gain.setValueAtTime(0.12, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.08);
    osc.start(t); osc.stop(t + 0.08);
  } else if (type === 'token') {
    const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.type = 'sine'; osc.frequency.setValueAtTime(660, t); osc.frequency.setValueAtTime(990, t + 0.05);
    gain.gain.setValueAtTime(0.15, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.16);
    osc.start(t); osc.stop(t + 0.16);
  } else if (type === 'convert') {
    const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.type = 'sine'; osc.frequency.setValueAtTime(520, t); osc.frequency.exponentialRampToValueAtTime(1040, t + 0.15);
    gain.gain.setValueAtTime(0.14, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
    osc.start(t); osc.stop(t + 0.15);
  } else if (type === 'hit') {
    const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.type = 'square'; osc.frequency.setValueAtTime(140, t); osc.frequency.exponentialRampToValueAtTime(40, t + 0.1);
    gain.gain.setValueAtTime(0.1, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
    osc.start(t); osc.stop(t + 0.1);
  } else if (type === 'pop') {
    const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.type = 'sine'; osc.frequency.setValueAtTime(800, t); osc.frequency.exponentialRampToValueAtTime(200, t + 0.2);
    gain.gain.setValueAtTime(0.2, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
    osc.start(t); osc.stop(t + 0.2);
  } else if (type === 'frenzy') {
    [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
      const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
      o.connect(g); g.connect(audioCtx.destination);
      o.type = 'sine'; o.frequency.setValueAtTime(freq, t + i*0.06);
      g.gain.setValueAtTime(0.1, t + i*0.06); g.gain.exponentialRampToValueAtTime(0.001, t + i*0.06 + 0.2);
      o.start(t + i*0.06); o.stop(t + i*0.06 + 0.2);
    });
  } else if (type === 'boss_defeat') {
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
      o.connect(g); g.connect(audioCtx.destination);
      o.type = 'triangle'; o.frequency.setValueAtTime(freq, t + i*0.08);
      g.gain.setValueAtTime(0.15, t + i*0.08); g.gain.exponentialRampToValueAtTime(0.001, t + i*0.08 + 0.3);
      o.start(t + i*0.08); o.stop(t + i*0.08 + 0.3);
    });
  }
}

// Persistent Save State
const rawSave = localStorage.getItem('bss2d_save');
const state = JSON.parse(rawSave || 'null') || {
  honey: 50, pollen: 0, toolId: 'scooper', bagId: 'pouch', fieldId: 'dandelion',
  unlockedTools: ['scooper'], unlockedBags: ['pouch'],
  bees: [{ typeId: 'basic', level: 1, gifted: false }],
  eggCost: 50, rjCost: 250, converting: false,
  quest: { name: "Black Bear's First Task", target: 500, progress: 0, reward: 250, completed: false }
};

// Safe State Defaults
if (!state.quest) state.quest = { name: "Black Bear's Starter Quest", target: 500, progress: 0, reward: 250, completed: false };
state.combo = state.combo || 0;
state.comboTimer = state.comboTimer || 0;
state.frenzyTimer = state.frenzyTimer || 0;

if (window.SWARM_CONTENT) {
  document.getElementById('ver-tag').innerText = `v${window.SWARM_CONTENT.version} | ${window.SWARM_CONTENT.lastUpdateNote}`;
}

const mouse = { x: W / 2, y: H / 2, down: false };
let lastDig = 0, digPulse = 0, hasteTimer = 0, critTimer = 0, shake = 0, globalTick = 0;
let flowers = [], tokens = [], popups = [], beeEntities = [], sprouts = [], particles = [], sprinklers = [];

const BOSS_TYPES = {
  beetle: { name: "KING BEETLE", hp: 1500, color: "#eb4d4b", size: 85, reward: 750 },
  chick: { name: "MONDO CHICK", hp: 8000, color: "#f9ca24", size: 120, reward: 3500 },
  bear: { name: "TUNNEL BEAR", hp: 25000, color: "#636e72", size: 155, reward: 12500 },
  stickbug: { name: "STICK BUG TOTEM", hp: 45000, color: "#6ab04c", size: 140, reward: 25000 }
};
let activeBoss = null;

function getTool() { return (window.SWARM_CONTENT?.tools || []).find(t => t.id === state.toolId) || { id: "scooper", name: "Plastic Scooper", cost: 0, power: 3, radius: 38, cooldown: 280, color: "#dfe6e9" }; }
function getBag() { return (window.SWARM_CONTENT?.bags || []).find(b => b.id === state.bagId) || { id: "pouch", name: "Tiny Pouch", cost: 0, cap: 50 }; }
function getField() { return (window.SWARM_CONTENT?.fields || []).find(f => f.id === state.fieldId) || { id: "dandelion", name: "Dandelion Field", reqBees: 0, mult: 1, bg: "#3b873e", colors: ["#ffffff", "#f5cd30"] }; }

function syncBeeEntities() {
  beeEntities = state.bees.map((b, i) => {
    const tpl = (window.SWARM_CONTENT?.beeTypes || []).find(t => t.id === b.typeId) || { id: "basic", name: "Basic Bee", rarity: "Common", color: "#f5cd30", stripe: "#111", gather: 2, speed: 3.2, token: "honey" };
    return {
      ...tpl, ...b, idx: i,
      x: W/2 + (Math.random()-0.5)*200, y: H/2 + (Math.random()-0.5)*200,
      tx: W/2, ty: H/2, timer: Math.random()*60, mode: 'gather', wingAngle: 0
    };
  });
}

function initField() {
  flowers = []; sprouts = []; activeBoss = null; particles = [];
  const f = getField();
  const marginX = 310, marginY = 75;
  const cols = Math.floor((W - marginX * 2) / 46);
  const rows = Math.floor((H - marginY - 90) / 46);
  
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      flowers.push({
        x: marginX + c * 46 + 23, y: marginY + r * 46 + 23,
        color: f.colors[Math.floor(Math.random() * f.colors.length)],
        growth: 1.0, tier: Math.random() > 0.82 ? 2 : 1
      });
    }
  }

  // Auto-place active Honey Sprinkler in center of field
  sprinklers = [{ x: W / 2, y: H / 2 - 20, angle: 0, radius: 140 }];
}

function spawnSprout() {
  const f = getField();
  const marginX = 350, marginY = 110;
  const sproutTypes = [
    { type: "common", color: "#2ecc71", name: "🌱 SPROUT", hpMult: 1.0, rewardMult: 1 },
    { type: "moon", color: "#a29bfe", name: "🌙 MOON SPROUT", hpMult: 2.2, rewardMult: 3 },
    { type: "golden", color: "#f1c40f", name: "🌟 GOLDEN SPROUT", hpMult: 4.5, rewardMult: 8 }
  ];
  
  const roll = Math.random();
  const st = roll > 0.90 ? sproutTypes[2] : (roll > 0.65 ? sproutTypes[1] : sproutTypes[0]);

  sprouts.push({
    x: marginX + Math.random() * (W - marginX * 2),
    y: marginY + Math.random() * (H - marginY - 170),
    hp: 400 * f.mult * st.hpMult, maxHp: 400 * f.mult * st.hpMult, size: 42,
    meta: st
  });
  addPopup(W/2, 110, `${st.name} HAS APPEARED!`, st.color);
}

function spawnBoss() {
  const f = getField();
  let type = BOSS_TYPES.beetle;
  if (f.id === 'mountain') type = BOSS_TYPES.bear;
  else if (f.id === 'bamboo' || f.id === 'strawberry') type = BOSS_TYPES.chick;
  if (Math.random() < 0.15) type = BOSS_TYPES.stickbug;

  activeBoss = { ...type, x: W/2, y: H/2, maxHp: type.hp, curHp: type.hp, phaseTimer: 0 };
  addPopup(W/2, H/2 - 110, `⚠️ ${activeBoss.name} SPAWNED! ⚠️`, activeBoss.color);
}

function addPopup(x, y, text, color = "#fff") {
  popups.push({ x, y, text, color, life: 50, vy: -1.6 });
}

function addParticle(x, y, color, size = 6, speed = 4) {
  const angle = Math.random() * Math.PI * 2;
  const spd = (Math.random() * 0.7 + 0.3) * speed;
  particles.push({
    x, y, color, size,
    vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd,
    life: 30 + Math.random() * 20, maxLife: 50
  });
}

function triggerCombo(amount = 1) {
  state.combo += amount;
  state.comboTimer = 160; // ~2.6 seconds decay
  
  if (state.combo >= 50 && state.frenzyTimer <= 0) {
    state.frenzyTimer = 450; // ~7.5 seconds Pollen Frenzy
    playSfx('frenzy');
    shake = 0.8;
    addPopup(W/2, H/2 - 40, "⚡ POLLEN FRENZY ACTIVATED! (3X SPEED & POLLEN) ⚡", "#f1c40f");
  }
}

function collectPollen(x, y, amount, isCrit = false, beeSource = false) {
  const bag = getBag();
  if (state.pollen >= bag.cap) return;

  const comboMult = 1 + Math.floor(state.combo / 10) * 0.2;
  const frenzyMult = state.frenzyTimer > 0 ? 3.0 : 1.0;
  const fMult = getField().mult;
  const giftMult = (beeSource && beeSource.gifted) ? 1.6 : 1.0;
  
  const gain = Math.ceil(amount * fMult * comboMult * frenzyMult * (critTimer > 0 ? 2 : 1) * (isCrit ? 2.5 : 1) * giftMult);
  state.pollen = Math.min(bag.cap, state.pollen + gain);

  triggerCombo(1);

  if (!state.quest.completed) {
    state.quest.progress += gain;
    if (state.quest.progress >= state.quest.target) {
      state.quest.completed = true;
      state.honey += state.quest.reward;
      playSfx('boss_defeat');
      addPopup(W/2, 140, "✅ QUEST COMPLETED! +" + state.quest.reward + "🍯", "#f1c40f");
      setTimeout(newQuest, 3200);
    }
  }

  for (let i = 0; i < (isCrit ? 6 : 2); i++) {
    addParticle(x, y, isCrit ? "#ff4757" : "#f5cd30", 4, 3);
  }

  addPopup(x, y - 14, `+${gain}${isCrit ? '!' : ''}`, isCrit ? "#ff4757" : (state.frenzyTimer > 0 ? "#74b9ff" : "#f5cd30"));
}

function newQuest() {
  const targets = [2000, 8000, 25000, 75000, 250000, 1000000];
  const names = ["Bear's Pollen Harvest", "Golden Scoop Challenge", "Honey Vault Grind", "Sprout Eradication", "Mythic Swarm Rush"];
  const rank = Math.floor(state.honey / 8000);
  const targetVal = targets[rank % targets.length] || 1500000;
  state.quest = {
    name: names[rank % names.length],
    target: targetVal,
    progress: 0, 
    reward: Math.floor(targetVal * 0.55),
    completed: false
  };
}

function digAt(x, y) {
  const tool = getTool();
  if (Date.now() - lastDig < tool.cooldown) return;
  lastDig = Date.now();
  digPulse = 1.0;
  playSfx('dig');

  for (let i = sprouts.length - 1; i >= 0; i--) {
    const s = sprouts[i];
    if (Math.hypot(s.x - x, s.y - y) < tool.radius + 40) {
      s.hp -= tool.power * (state.frenzyTimer > 0 ? 3 : 2);
      addParticle(s.x, s.y, s.meta.color, 8, 4);
      if (s.hp <= 0) {
        playSfx('pop');
        const tokenCount = 20 * s.meta.rewardMult;
        for (let j = 0; j < tokenCount; j++) {
          tokens.push({
            x: s.x, y: s.y,
            type: Math.random() > 0.35 ? 'honey' : (Math.random() > 0.5 ? 'bomb' : 'haste'),
            life: 550,
            vx: (Math.random() - 0.5) * 12, vy: (Math.random() - 0.5) * 12
          });
        }
        sprouts.splice(i, 1);
        addPopup(s.x, s.y - 20, `${s.meta.name} DESTROYED!`, s.meta.color);
      }
    }
  }

  let total = 0;
  flowers.forEach(fl => {
    if (fl.growth > 0.15 && Math.hypot(fl.x - x, fl.y - y) <= tool.radius + 12) {
      total += tool.power * fl.tier * fl.growth;
      fl.growth = Math.max(0.05, fl.growth - 0.4);
    }
  });

  if (total > 0) collectPollen(x, y, total * 0.28, Math.random() < 0.14);
}

canvas.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('pointerdown', e => {
  mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY;
  for (let i = tokens.length - 1; i >= 0; i--) {
    const tk = tokens[i];
    if (Math.hypot(tk.x - mouse.x, tk.y - mouse.y) < 48) { 
      triggerToken(tk); 
      tokens.splice(i, 1); 
    }
  }
  digAt(mouse.x, mouse.y);
});
window.addEventListener('pointerup', () => mouse.down = false);

function triggerToken(tk) {
  playSfx('token');
  triggerCombo(2);
  if (tk.type === 'honey') {
    const bonus = Math.ceil(35 * getField().mult * (1 + state.bees.length * 0.35));
    state.honey += bonus;
    addPopup(tk.x, tk.y, `+${bonus}🍯`, "#f5cd30");
  } else if (tk.type === 'bomb') {
    flowers.forEach(fl => {
      if (Math.hypot(fl.x - tk.x, fl.y - tk.y) < 160 && fl.growth > 0.2) {
        collectPollen(fl.x, fl.y, getTool().power * 1.8);
        fl.growth = 0.05;
      }
    });
    addPopup(tk.x, tk.y, "💣 POLLEN BOMB!", "#ff9f43");
  } else if (tk.type === 'haste') {
    hasteTimer = 450;
    addPopup(tk.x, tk.y, "⚡ HASTE BOOST!", "#2ecc71");
  } else if (tk.type === 'crit' || tk.type === 'mega') {
    critTimer = 500;
    addPopup(tk.x, tk.y, "🔥 CRIT POWER!", "#ff4757");
  }
}

// UI Tabs switching
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const target = btn.dataset.tab;
    ['tools', 'bags', 'fields'].forEach(t => { 
      const el = document.getElementById('tab-' + t);
      if (el) el.style.display = t === target ? 'flex' : 'none'; 
    });
  };
});

const convertBtn = document.getElementById('btn-convert');
if (convertBtn) {
  convertBtn.onclick = () => { 
    if (state.pollen > 0) { 
      state.converting = !state.converting; 
      playSfx('convert'); 
    } 
  };
}

const buyEggBtn = document.getElementById('btn-buy-egg');
if (buyEggBtn) {
  buyEggBtn.onclick = () => {
    if (state.honey >= state.eggCost && state.bees.length < 25) {
      state.honey -= state.eggCost;
      state.eggCost = Math.floor(state.eggCost * 1.45);
      const pool = window.SWARM_CONTENT?.beeTypes || [];
      const roll = Math.random();
      let chosen = pool[0];
      if (roll > 0.94) chosen = pool[4] || pool[0]; 
      else if (roll > 0.78) chosen = pool[3] || pool[0]; 
      else if (roll > 0.48) chosen = pool[Math.min(2, pool.length - 1)];

      state.bees.push({ typeId: chosen.id, level: 1, gifted: Math.random() < 0.04 });
      syncBeeEntities(); renderUI(); playSfx('token');
    }
  };
}

const rjBtn = document.getElementById('btn-royal-jelly');
if (rjBtn) {
  rjBtn.onclick = () => {
    if (state.honey >= state.rjCost && state.bees.length > 0) {
      state.honey -= state.rjCost;
      state.rjCost = Math.floor(state.rjCost * 1.25);
      const idx = Math.floor(Math.random() * state.bees.length);
      const pool = window.SWARM_CONTENT?.beeTypes || [];
      const rares = pool.length > 1 ? pool.slice(1) : pool;
      const chosen = rares[Math.floor(Math.random() * rares.length)];
      state.bees[idx].typeId = chosen.id;
      state.bees[idx].gifted = Math.random() < 0.08;
      syncBeeEntities(); renderUI(); playSfx('token');
    }
  };
}

function renderUI() {
  const eggCostEl = document.getElementById('egg-cost');
  const rjCostEl = document.getElementById('rj-cost');
  if (eggCostEl) eggCostEl.innerText = state.eggCost;
  if (rjCostEl) rjCostEl.innerText = state.rjCost;

  const hg = document.getElementById('hive-grid');
  if (hg) {
    hg.innerHTML = '';
    for (let i = 0; i < 25; i++) {
      const slot = document.createElement('div');
      slot.className = 'hive-slot' + (state.bees[i]?.gifted ? ' gifted' : '');
      if (state.bees[i]) {
        const tpl = (window.SWARM_CONTENT?.beeTypes || []).find(t => t.id === state.bees[i].typeId) || { name: "BEE", color: "#f5cd30" };
        slot.style.background = tpl.color;
        slot.innerText = tpl.name.slice(0, 3).toUpperCase();
      } else {
        slot.innerText = '+';
      }
      hg.appendChild(slot);
    }
  }

  const updateTab = (id, content, stateKey, stateEquip) => {
    const list = document.getElementById(id);
    if (!list) return;
    list.innerHTML = '';
    (content || []).forEach(item => {
      const b = document.createElement('button');
      const owned = state[stateKey].includes(item.id);
      const locked = item.reqBees !== undefined && state.bees.length < item.reqBees;
      b.className = 'shop-item' + (state[stateEquip] === item.id ? ' equipped' : '') + (locked ? ' locked' : '');
      b.innerHTML = `${item.name}<small>${locked ? 'Needs ' + item.reqBees + ' Bees' : (owned ? (state[stateEquip] === item.id ? '✅ Equipped' : 'Equip') : 'Cost: ' + item.cost + '🍯')}</small>`;
      b.onclick = () => {
        if (locked) return;
        if (owned) { 
          state[stateEquip] = item.id; 
          if (id === 'tab-fields') initField(); 
          renderUI(); 
        } else if (state.honey >= item.cost) { 
          state.honey -= item.cost; 
          state[stateKey].push(item.id); 
          state[stateEquip] = item.id; 
          playSfx('token'); 
          if (id === 'tab-fields') initField(); 
          renderUI(); 
        }
      };
      list.appendChild(b);
    });
  };

  updateTab('tab-tools', window.SWARM_CONTENT?.tools, 'unlockedTools', 'toolId');
  updateTab('tab-bags', window.SWARM_CONTENT?.bags, 'unlockedBags', 'bagId');
  updateTab('tab-fields', window.SWARM_CONTENT?.fields, 'fields', 'fieldId');
}

function update() {
  globalTick++;
  if (mouse.down) digAt(mouse.x, mouse.y);
  if (digPulse > 0) digPulse -= 0.08;
  if (hasteTimer > 0) hasteTimer--;
  if (critTimer > 0) critTimer--;
  if (shake > 0) shake -= 0.08;

  // Combo decay logic
  if (state.comboTimer > 0) {
    state.comboTimer--;
  } else if (state.combo > 0) {
    state.combo = 0;
  }

  // Pollen Frenzy timer logic
  if (state.frenzyTimer > 0) {
    state.frenzyTimer--;
    if (Math.random() < 0.3) {
      addParticle(W/2 + (Math.random()-0.5)*W*0.6, H/2 + (Math.random()-0.5)*H*0.6, "#74b9ff", 5, 2);
    }
  }

  // Boss & Sprout Random Spawning
  if (!activeBoss && Math.random() < 0.00045) spawnBoss();
  if (sprouts.length < 1 && Math.random() < 0.0009) spawnSprout();

  // Flowers regeneration
  flowers.forEach(fl => { if (fl.growth < 1) fl.growth += 0.0022; });

  // Sprinklers effect: water droplets regrow nearby flowers
  sprinklers.forEach(sp => {
    sp.angle += 0.08;
    flowers.forEach(fl => {
      if (Math.hypot(fl.x - sp.x, fl.y - sp.y) < sp.radius) {
        if (fl.growth < 1.0) fl.growth = Math.min(1.0, fl.growth + 0.008);
      }
    });
    if (Math.random() < 0.4) {
      const dropAngle = sp.angle + (Math.random()-0.5)*0.5;
      particles.push({
        x: sp.x, y: sp.y, color: "rgba(116, 185, 255, 0.7)", size: 4,
        vx: Math.cos(dropAngle) * (2 + Math.random()*3), vy: Math.sin(dropAngle) * (2 + Math.random()*3),
        life: 25, maxLife: 25
      });
    }
  });

  // Hive Pollen Converting Logic
  if (state.converting && state.pollen > 0) {
    const rate = Math.max(6, Math.ceil(state.bees.length * 4.5));
    const chunk = Math.min(state.pollen, rate);
    state.pollen -= chunk; 
    state.honey += chunk;
    if (Math.random() < 0.12) addPopup(W/2, H/2, `+${chunk}🍯`, "#f5cd30");
  } else if (state.pollen <= 0) {
    state.converting = false;
  }

  // Bees AI & Behavior
  const spdMult = (hasteTimer > 0 ? 1.8 : 1.0) * (state.frenzyTimer > 0 ? 2.5 : 1.0);
  beeEntities.forEach(b => {
    b.timer--;
    b.wingAngle = Math.sin(globalTick * 0.4 + b.idx) * 0.4;

    if (activeBoss) {
      b.mode = 'attack';
      if (b.timer <= 0) {
        b.tx = activeBoss.x + (Math.random()-0.5)*110; 
        b.ty = activeBoss.y + (Math.random()-0.5)*110;
        b.timer = 15 + Math.random()*15;
        
        const dmg = Math.ceil(b.gather * (b.gifted ? 3.2 : 2) * (critTimer > 0 ? 2 : 1) * (state.frenzyTimer > 0 ? 2 : 1));
        activeBoss.curHp -= dmg; 
        shake = 0.35; 
        playSfx('hit');
        
        addPopup(activeBoss.x + (Math.random()-0.5)*40, activeBoss.y - 20, `-${dmg}`, b.gifted ? "#f1c40f" : "#ff4757");
        addParticle(activeBoss.x, activeBoss.y, activeBoss.color, 6, 4);

        if (activeBoss.curHp <= 0) {
          playSfx('boss_defeat');
          state.honey += activeBoss.reward;
          addPopup(activeBoss.x, activeBoss.y - 40, `🏆 ${activeBoss.name} DEFEATED! +${activeBoss.reward}🍯`, "#f1c40f");
          
          for (let i = 0; i < 22; i++) {
            tokens.push({ 
              x: activeBoss.x, y: activeBoss.y, 
              type: Math.random() > 0.4 ? 'honey' : (Math.random() > 0.5 ? 'bomb' : 'crit'), 
              life: 650, 
              vx: (Math.random()-0.5)*14, vy: (Math.random()-0.5)*14 
            });
          }
          activeBoss = null;
        }
      }
    } else {
      b.mode = 'gather';
      if (b.timer <= 0) {
        b.tx = mouse.x + (Math.random()-0.5)*220; 
        b.ty = mouse.y + (Math.random()-0.5)*220;
        b.timer = 35 + Math.random()*35;
        if (!state.converting && state.pollen < getBag().cap) {
          collectPollen(b.x, b.y, b.gather, false, b);
          if (Math.random() < 0.16) {
            tokens.push({ x: b.x, y: b.y, type: b.token || 'honey', life: 420, vx: 0, vy: 0 });
          }
        }
      }
    }

    const dx = b.tx - b.x, dy = b.ty - b.y, dist = Math.hypot(dx, dy) || 1;
    b.x += (dx / dist) * b.speed * spdMult; 
    b.y += (dy / dist) * b.speed * spdMult;
  });

  // Token collection & Magnet during Frenzy
  tokens.forEach((tk, i) => {
    if (tk.vx) { 
      tk.x += tk.vx; tk.y += tk.vy; 
      tk.vx *= 0.94; tk.vy *= 0.94; 
    }
    
    // Magnet effect during Frenzy
    if (state.frenzyTimer > 0) {
      const mdx = mouse.x - tk.x, mdy = mouse.y - tk.y;
      const mdist = Math.hypot(mdx, mdy);
      if (mdist < 220) {
        tk.x += (mdx / mdist) * 8;
        tk.y += (mdy / mdist) * 8;
      }
    }

    if (Math.hypot(tk.x - mouse.x, tk.y - mouse.y) < getTool().radius + 32) { 
      triggerToken(tk); 
      tokens.splice(i, 1); 
    }
    tk.life--; 
    if (tk.life <= 0) tokens.splice(i, 1);
  });

  // Update Particles & Popups
  particles.forEach((p, i) => {
    p.x += p.vx; p.y += p.vy;
    p.life--;
    if (p.life <= 0) particles.splice(i, 1);
  });
  
  popups.forEach((p, i) => { 
    p.y += p.vy; 
    p.life--; 
    if (p.life <= 0) popups.splice(i, 1); 
  });

  // Update UI Stats
  const bag = getBag();
  const isFull = state.pollen >= bag.cap;
  const convertBtn = document.getElementById('btn-convert');
  const convertStatus = document.getElementById('convert-status');

  if (convertBtn) convertBtn.classList.toggle('pulse', isFull);
  if (convertStatus) {
    convertStatus.innerText = isFull ? '🔥 FULL! CONVERT!' : (state.converting ? '⚡ Converting...' : 'Convert Pollen');
  }

  const uiHoney = document.getElementById('ui-honey');
  const uiPollen = document.getElementById('ui-pollen');
  const uiBees = document.getElementById('ui-bees');
  const fillBar = document.getElementById('pollen-bar-fill');
  const fillText = document.getElementById('pollen-bar-text');

  if (uiHoney) uiHoney.innerText = Math.floor(state.honey).toLocaleString();
  if (uiPollen) uiPollen.innerText = `${Math.floor(state.pollen).toLocaleString()} / ${bag.cap.toLocaleString()}`;
  if (uiBees) uiBees.innerText = `${state.bees.length} / 25`;
  
  if (fillBar) fillBar.style.width = Math.min(100, (state.pollen / bag.cap) * 100) + '%';
  if (fillText) {
    fillText.innerText = state.converting ? '⚡ CONVERTING TO HONEY...' : `POLLEN: ${Math.floor(state.pollen).toLocaleString()} / ${bag.cap.toLocaleString()}`;
  }

  localStorage.setItem('bss2d_save', JSON.stringify(state));
}

function draw() {
  ctx.save(); 
  if (shake > 0) ctx.translate((Math.random()-0.5)*shake*16, (Math.random()-0.5)*shake*16);
  
  // Field Background
  ctx.fillStyle = getField().bg; 
  ctx.fillRect(0, 0, W, H);

  // Rainbow glow pulse during Frenzy
  if (state.frenzyTimer > 0) {
    ctx.fillStyle = `hsla(${globalTick * 5 % 360}, 80%, 50%, 0.08)`;
    ctx.fillRect(0, 0, W, H);
  }

  // Sprinklers Rendering
  sprinklers.forEach(sp => {
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(sp.angle);
    ctx.fillStyle = "#74b9ff";
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#0984e3";
    ctx.fillRect(-16, -3, 32, 6);
    ctx.restore();
  });

  // Render Flowers Grid
  flowers.forEach(fl => {
    const sz = 16 + fl.growth * 22;
    ctx.fillStyle = fl.color; 
    ctx.globalAlpha = 0.35 + fl.growth * 0.65;
    ctx.fillRect(fl.x - sz/2, fl.y - sz/2, sz, sz);
    if (fl.tier === 2) { 
      ctx.strokeStyle = "#f5cd30"; 
      ctx.lineWidth = 2; 
      ctx.strokeRect(fl.x - sz/2, fl.y - sz/2, sz, sz); 
    }
  });
  ctx.globalAlpha = 1;

  // Render Particles
  particles.forEach(p => {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life / p.maxLife;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI*2); ctx.fill();
  });
  ctx.globalAlpha = 1;

  // Render Sprouts
  sprouts.forEach(s => {
    ctx.save();
    ctx.fillStyle = s.meta.color; ctx.shadowBlur = 12; ctx.shadowColor = s.meta.color;
    ctx.beginPath();
    const grow = 1 + (1 - s.hp / s.maxHp) * 0.45;
    ctx.ellipse(s.x, s.y, s.size * grow, s.size * 0.85 * grow, 0, 0, Math.PI * 2); 
    ctx.fill();
    ctx.shadowBlur = 0;

    // HP Bar
    const bw = 55;
    ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(s.x - bw/2, s.y + s.size + 8, bw, 6);
    ctx.fillStyle = s.meta.color; ctx.fillRect(s.x - bw/2, s.y + s.size + 8, bw * (s.hp / s.maxHp), 6);
    ctx.restore();
  });

  // Render Active Field Boss
  if (activeBoss) {
    ctx.save();
    ctx.fillStyle = activeBoss.color; ctx.shadowBlur = 18; ctx.shadowColor = activeBoss.color;
    ctx.beginPath(); 
    ctx.roundRect(activeBoss.x - activeBoss.size/2, activeBoss.y - activeBoss.size/2, activeBoss.size, activeBoss.size, 18); 
    ctx.fill();
    ctx.shadowBlur = 0;

    // Boss Eyes
    ctx.fillStyle = "#111";
    ctx.fillRect(activeBoss.x - activeBoss.size/4, activeBoss.y - 12, 12, 12); 
    ctx.fillRect(activeBoss.x + activeBoss.size/4 - 12, activeBoss.y - 12, 12, 12);

    // Boss Health Bar Header
    const bw = activeBoss.size * 1.25;
    ctx.fillStyle = "rgba(0,0,0,0.7)"; 
    ctx.fillRect(activeBoss.x - bw/2, activeBoss.y - activeBoss.size/2 - 28, bw, 14);
    ctx.fillStyle = "#ff4757"; 
    ctx.fillRect(activeBoss.x - bw/2, activeBoss.y - activeBoss.size/2 - 28, bw * (activeBoss.curHp / activeBoss.maxHp), 14);
    
    ctx.font = "bold 13px sans-serif"; ctx.fillStyle = "#fff"; ctx.textAlign = "center";
    ctx.fillText(`${activeBoss.name} (${Math.ceil(activeBoss.curHp)}/${activeBoss.maxHp})`, activeBoss.x, activeBoss.y - activeBoss.size/2 - 34);
    ctx.restore();
  }

  // Render Ability & Field Tokens
  tokens.forEach(tk => {
    ctx.save(); 
    ctx.translate(tk.x, tk.y);
    ctx.fillStyle = tk.type === 'honey' ? '#f5cd30' : (tk.type === 'bomb' ? '#ff9f43' : (tk.type === 'haste' ? '#2ecc71' : '#ff4757'));
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
    
    // Pulse Ring
    const pulse = Math.sin(globalTick * 0.2) * 3;
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.beginPath(); ctx.arc(0, 0, 20 + pulse, 0, Math.PI*2); ctx.stroke();
    ctx.restore();
  });

  // Render Swarm Bees
  beeEntities.forEach(b => {
    ctx.save(); 
    ctx.translate(b.x, b.y);

    // Gifted Bee Radiant Aura
    if (b.gifted) {
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI*2);
      const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, 26);
      grad.addColorStop(0, "rgba(245, 205, 48, 0.45)"); 
      grad.addColorStop(1, "rgba(245, 205, 48, 0)");
      ctx.fillStyle = grad; ctx.fill();
    }

    // Flapping Wings
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.save(); ctx.rotate(b.wingAngle); ctx.fillRect(-12, -18, 10, 8); ctx.restore();
    ctx.save(); ctx.rotate(-b.wingAngle); ctx.fillRect(2, -18, 10, 8); ctx.restore();

    // Bee Body & Stripes
    ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(-11, 15, 22, 5); // Shadow
    ctx.fillStyle = b.color; ctx.fillRect(-13, -9, 26, 18);
    ctx.fillStyle = b.stripe; ctx.fillRect(-5, -9, 5, 18); ctx.fillRect(4, -9, 5, 18);

    ctx.restore();
  });

  // Tool Radius Cursor Visualizer
  const tool = getTool();
  ctx.save();
  ctx.strokeStyle = state.frenzyTimer > 0 ? "#74b9ff" : (tool.color || "#fff");
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.45 + digPulse * 0.55;
  ctx.beginPath(); 
  ctx.arc(mouse.x, mouse.y, tool.radius + digPulse * 12, 0, Math.PI * 2); 
  ctx.stroke();
  ctx.restore();

  // Quest Tracker Top Center Banner
  ctx.save();
  ctx.fillStyle = "rgba(15, 15, 20, 0.82)"; 
  ctx.fillRect(W/2 - 165, 12, 330, 54);
  ctx.strokeStyle = state.quest.completed ? "#2ecc71" : "#f5cd30"; 
  ctx.lineWidth = 2; 
  ctx.strokeRect(W/2 - 165, 12, 330, 54);

  ctx.fillStyle = "#fff"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
  ctx.fillText(state.quest.name, W/2, 30);
  ctx.fillStyle = "#333"; ctx.fillRect(W/2 - 145, 38, 290, 16);
  
  const progRatio = Math.min(1, state.quest.progress / state.quest.target);
  ctx.fillStyle = state.quest.completed ? "#2ecc71" : "#f1c40f"; 
  ctx.fillRect(W/2 - 145, 38, 290 * progRatio, 16);

  ctx.fillStyle = "#fff"; ctx.font = "bold 10px monospace";
  ctx.fillText(`${Math.floor(state.quest.progress).toLocaleString()} / ${state.quest.target.toLocaleString()}`, W/2, 50);
  ctx.restore();

  // Pollen Combo Multiplier HUD Meter
  if (state.combo > 0) {
    ctx.save();
    const comboMult = (1 + Math.floor(state.combo / 10) * 0.2).toFixed(2);
    ctx.fillStyle = state.frenzyTimer > 0 ? "#74b9ff" : "#f1c40f";
    ctx.font = "bold 18px sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`🔥 COMBO x${state.combo} (${comboMult}x Pollen)`, 320, H - 25);
    ctx.restore();
  }

  // Render Floating Popups
  popups.forEach(p => { 
    ctx.save();
    ctx.font = "bold 16px sans-serif"; 
    ctx.fillStyle = p.color; 
    ctx.textAlign = "center"; 
    ctx.shadowBlur = 4; ctx.shadowColor = "#000";
    ctx.fillText(p.text, p.x, p.y); 
    ctx.restore();
  });

  ctx.restore();
  requestAnimationFrame(() => { update(); draw(); });
}

// Initial Kickoff
syncBeeEntities(); 
initField(); 
renderUI(); 
draw();
