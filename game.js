const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = canvas.width = window.innerWidth;
let H = canvas.height = window.innerHeight;
window.addEventListener('resize', () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; initField(); });

// Web Audio API Retro Bee Sounds
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSfx(type) {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain); gain.connect(audioCtx.destination);
  const t = audioCtx.currentTime;
  if (type === 'dig') {
    osc.type = 'triangle'; osc.frequency.setValueAtTime(320 + Math.random()*120, t); osc.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    gain.gain.setValueAtTime(0.12, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.08);
    osc.start(t); osc.stop(t + 0.08);
  } else if (type === 'token') {
    osc.type = 'sine'; osc.frequency.setValueAtTime(660, t); osc.frequency.setValueAtTime(990, t + 0.05);
    gain.gain.setValueAtTime(0.15, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.16);
    osc.start(t); osc.stop(t + 0.16);
  } else if (type === 'convert') {
    osc.type = 'sine'; osc.frequency.setValueAtTime(520, t); osc.frequency.exponentialRampToValueAtTime(1040, t + 0.15);
    gain.gain.setValueAtTime(0.14, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
    osc.start(t); osc.stop(t + 0.15);
  } else if (type === 'hit') {
    osc.type = 'square'; osc.frequency.setValueAtTime(120, t); osc.frequency.exponentialRampToValueAtTime(40, t + 0.1);
    gain.gain.setValueAtTime(0.1, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
    osc.start(t); osc.stop(t + 0.1);
  } else if (type === 'pop') {
    osc.type = 'sine'; osc.frequency.setValueAtTime(800, t); osc.frequency.exponentialRampToValueAtTime(200, t + 0.2);
    gain.gain.setValueAtTime(0.2, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
    osc.start(t); osc.stop(t + 0.2);
  }
}

// Persistent State
const state = JSON.parse(localStorage.getItem('bss2d_save') || 'null') || {
  honey: 50, pollen: 0, toolId: 'scooper', bagId: 'pouch', fieldId: 'dandelion',
  unlockedTools: ['scooper'], unlockedBags: ['pouch'],
  bees: [{ typeId: 'basic', level: 1, gifted: false }],
  eggCost: 50, rjCost: 250, converting: false,
  quest: { name: "Black Bear's First Task", target: 500, progress: 0, reward: 250, completed: false }
};

document.getElementById('ver-tag').innerText = `v${window.SWARM_CONTENT.version} | ${window.SWARM_CONTENT.lastUpdateNote}`;

const mouse = { x: W / 2, y: H / 2, down: false };
let lastDig = 0, digPulse = 0, hasteTimer = 0, critTimer = 0, shake = 0;
let flowers = [], tokens = [], popups = [], beeEntities = [], sprouts = [];

const BOSS_TYPES = {
  beetle: { name: "KING BEETLE", hp: 1500, color: "#eb4d4b", size: 80, reward: 500 },
  chick: { name: "MONDO CHICK", hp: 8000, color: "#f9ca24", size: 120, reward: 2500 },
  bear: { name: "TUNNEL BEAR", hp: 25000, color: "#636e72", size: 150, reward: 10000 }
};
let activeBoss = null;

function getTool() { return window.SWARM_CONTENT.tools.find(t => t.id === state.toolId) || window.SWARM_CONTENT.tools[0]; }
function getBag() { return window.SWARM_CONTENT.bags.find(b => b.id === state.bagId) || window.SWARM_CONTENT.bags[0]; }
function getField() { return window.SWARM_CONTENT.fields.find(f => f.id === state.fieldId) || window.SWARM_CONTENT.fields[0]; }

function syncBeeEntities() {
  beeEntities = state.bees.map((b, i) => {
    const tpl = window.SWARM_CONTENT.beeTypes.find(t => t.id === b.typeId) || window.SWARM_CONTENT.beeTypes[0];
    return {
      ...tpl, ...b, idx: i,
      x: W/2 + (Math.random()-0.5)*200, y: H/2 + (Math.random()-0.5)*200,
      tx: W/2, ty: H/2, timer: Math.random()*60, mode: 'gather'
    };
  });
}

function initField() {
  flowers = []; sprouts = []; activeBoss = null;
  const f = getField();
  const marginX = 310, marginY = 70;
  const cols = Math.floor((W - marginX * 2) / 48);
  const rows = Math.floor((H - marginY - 85) / 48);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      flowers.push({
        x: marginX + c * 48 + 24, y: marginY + r * 48 + 24,
        color: f.colors[Math.floor(Math.random() * f.colors.length)],
        growth: 1.0, tier: Math.random() > 0.85 ? 2 : 1
      });
    }
  }
}

function spawnSprout() {
  const f = getField();
  const marginX = 350, marginY = 100;
  sprouts.push({
    x: marginX + Math.random() * (W - marginX * 2),
    y: marginY + Math.random() * (H - marginY - 150),
    hp: 500 * f.mult, maxHp: 500 * f.mult, size: 40
  });
  addPopup(W/2, 100, "🌱 A SPROUT HAS APPEARED!", "#2ecc71");
}

function spawnBoss() {
  const f = getField();
  let type = BOSS_TYPES.beetle;
  if (f.id === 'mountain') type = BOSS_TYPES.bear;
  else if (f.id === 'bamboo' || f.id === 'strawberry') type = BOSS_TYPES.chick;
  activeBoss = { ...type, x: W/2, y: H/2, maxHp: type.hp, curHp: type.hp };
  addPopup(W/2, H/2 - 100, `⚠️ ${activeBoss.name} APPEARED! ⚠️`, "#ff4757");
}

function addPopup(x, y, text, color = "#fff") {
  popups.push({ x, y, text, color, life: 45, vy: -1.4 });
}

function collectPollen(x, y, amount, isCrit = false, beeSource = false) {
  const bag = getBag();
  if (state.pollen >= bag.cap) return;
  const fMult = getField().mult;
  const giftMult = (beeSource && beeSource.gifted) ? 1.5 : 1.0;
  const gain = Math.ceil(amount * fMult * (critTimer > 0 ? 2 : 1) * (isCrit ? 2.5 : 1) * giftMult);
  state.pollen = Math.min(bag.cap, state.pollen + gain);
  
  if (!state.quest.completed) {
    state.quest.progress += gain;
    if (state.quest.progress >= state.quest.target) {
        state.quest.completed = true;
        state.honey += state.quest.reward;
        addPopup(W/2, 150, "✅ QUEST COMPLETE! +" + state.quest.reward + "🍯", "#f1c40f");
        setTimeout(newQuest, 3000);
    }
  }
  addPopup(x, y - 12, `+${gain}${isCrit ? '!' : ''}`, isCrit ? "#ff4757" : "#f5cd30");
}

function newQuest() {
  const targets = [2500, 7500, 20000, 50000, 150000];
  const names = ["Flower Collection", "Honey Harvesting", "Bee Training", "Pollen Rush", "Mythic Grind"];
  const rank = Math.floor(state.honey / 5000);
  state.quest = {
    name: names[rank % names.length],
    target: targets[rank % targets.length] || 500000,
    progress: 0, reward: (targets[rank % targets.length] || 500000) / 2,
    completed: false
  };
}

function digAt(x, y) {
  const tool = getTool();
  if (Date.now() - lastDig < tool.cooldown) return;
  lastDig = Date.now();
  digPulse = 1.0;
  playSfx('dig');

  sprouts.forEach((s, i) => {
    if (Math.hypot(s.x - x, s.y - y) < tool.radius + 40) {
      s.hp -= tool.power * 2;
      if (s.hp <= 0) {
        playSfx('pop');
        for(let j=0; j<25; j++) tokens.push({ x: s.x, y: s.y, type: Math.random() > 0.3 ? 'honey' : 'bomb', life: 500, vx: (Math.random()-0.5)*10, vy: (Math.random()-0.5)*10 });
        sprouts.splice(i, 1);
      }
    }
  });

  let total = 0;
  flowers.forEach(fl => {
    if (fl.growth > 0.2 && Math.hypot(fl.x - x, fl.y - y) <= tool.radius + 10) {
      total += tool.power * fl.tier * fl.growth;
      fl.growth = Math.max(0.05, fl.growth - 0.35);
    }
  });
  if (total > 0) collectPollen(x, y, total * 0.25, Math.random() < 0.12);
}

canvas.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('pointerdown', e => {
  mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY;
  tokens.forEach((tk, i) => {
    if (Math.hypot(tk.x - mouse.x, tk.y - mouse.y) < 45) { triggerToken(tk); tokens.splice(i, 1); }
  });
  digAt(mouse.x, mouse.y);
});
window.addEventListener('pointerup', () => mouse.down = false);

function triggerToken(tk) {
  playSfx('token');
  if (tk.type === 'honey') {
    const bonus = Math.ceil(25 * getField().mult * (1 + state.bees.length * 0.3));
    state.honey += bonus;
    addPopup(tk.x, tk.y, `+${bonus}🍯`, "#f5cd30");
  } else if (tk.type === 'bomb') {
    flowers.forEach(fl => {
      if (Math.hypot(fl.x - tk.x, fl.y - tk.y) < 150 && fl.growth > 0.2) {
        collectPollen(fl.x, fl.y, getTool().power * 1.5);
        fl.growth = 0.08;
      }
    });
  } else if (tk.type === 'haste') hasteTimer = 400;
  else if (tk.type === 'crit' || tk.type === 'mega') critTimer = 450;
}

// Tabs switching
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const target = btn.dataset.tab;
    ['tools', 'bags', 'fields'].forEach(t => { document.getElementById('tab-' + t).style.display = t === target ? 'flex' : 'none'; });
  };
});

document.getElementById('btn-convert').onclick = () => { if (state.pollen > 0) { state.converting = !state.converting; playSfx('convert'); } };

document.getElementById('btn-buy-egg').onclick = () => {
  if (state.honey >= state.eggCost && state.bees.length < 25) {
    state.honey -= state.eggCost;
    state.eggCost = Math.floor(state.eggCost * 1.45);
    const pool = window.SWARM_CONTENT.beeTypes;
    const roll = Math.random();
    let chosen = pool[0];
    if (roll > 0.94) chosen = pool[4]; else if (roll > 0.80) chosen = pool[3]; else if (roll > 0.50) chosen = pool[Math.min(2, pool.length - 1)];
    state.bees.push({ typeId: chosen.id, level: 1, gifted: Math.random() < 0.02 });
    syncBeeEntities(); renderUI(); playSfx('token');
  }
};

document.getElementById('btn-royal-jelly').onclick = () => {
  if (state.honey >= state.rjCost && state.bees.length > 0) {
    state.honey -= state.rjCost;
    state.rjCost = Math.floor(state.rjCost * 1.25);
    const idx = Math.floor(Math.random() * state.bees.length);
    const rares = window.SWARM_CONTENT.beeTypes.slice(1);
    const chosen = rares[Math.floor(Math.random() * rares.length)];
    state.bees[idx].typeId = chosen.id;
    state.bees[idx].gifted = Math.random() < 0.05;
    syncBeeEntities(); renderUI(); playSfx('token');
  }
};

function renderUI() {
  document.getElementById('egg-cost').innerText = state.eggCost;
  document.getElementById('rj-cost').innerText = state.rjCost;
  const hg = document.getElementById('hive-grid');
  hg.innerHTML = '';
  for (let i = 0; i < 25; i++) {
    const slot = document.createElement('div');
    slot.className = 'hive-slot' + (state.bees[i]?.gifted ? ' gifted' : '');
    if (state.bees[i]) {
      const tpl = window.SWARM_CONTENT.beeTypes.find(t => t.id === state.bees[i].typeId);
      slot.style.background = tpl.color;
      slot.innerText = tpl.name.slice(0, 3).toUpperCase();
    } else slot.innerText = '+';
    hg.appendChild(slot);
  }
  const updateTab = (id, content, stateKey, stateEquip) => {
    const list = document.getElementById(id);
    list.innerHTML = '';
    content.forEach(item => {
      const b = document.createElement('button');
      const owned = state[stateKey].includes(item.id);
      const locked = item.reqBees !== undefined && state.bees.length < item.reqBees;
      b.className = 'shop-item' + (state[stateEquip] === item.id ? ' equipped' : '') + (locked ? ' locked' : '');
      b.innerHTML = `${item.name}<small>${locked ? 'Needs ' + item.reqBees + ' Bees' : (owned ? (state[stateEquip] === item.id ? '✅ Equipped' : 'Equip') : 'Cost: ' + item.cost + '🍯')}</small>`;
      b.onclick = () => {
        if (locked) return;
        if (owned) { state[stateEquip] = item.id; if(id==='tab-fields') initField(); renderUI(); }
        else if (state.honey >= item.cost) { state.honey -= item.cost; state[stateKey].push(item.id); state[stateEquip] = item.id; playSfx('token'); if(id==='tab-fields') initField(); renderUI(); }
      };
      list.appendChild(b);
    });
  };
  updateTab('tab-tools', window.SWARM_CONTENT.tools, 'unlockedTools', 'toolId');
  updateTab('tab-bags', window.SWARM_CONTENT.bags, 'unlockedBags', 'bagId');
  updateTab('tab-fields', window.SWARM_CONTENT.fields, 'fields', 'fieldId'); // simplified logic
}

function update() {
  if (mouse.down) digAt(mouse.x, mouse.y);
  if (digPulse > 0) digPulse -= 0.08;
  if (hasteTimer > 0) hasteTimer--;
  if (critTimer > 0) critTimer--;
  if (shake > 0) shake -= 0.1;

  if (!activeBoss && Math.random() < 0.0005) spawnBoss();
  if (sprouts.length < 1 && Math.random() < 0.001) spawnSprout();

  flowers.forEach(fl => { if (fl.growth < 1) fl.growth += 0.002; });

  if (state.converting && state.pollen > 0) {
    const rate = Math.max(5, Math.ceil(state.bees.length * 4));
    const chunk = Math.min(state.pollen, rate);
    state.pollen -= chunk; state.honey += chunk;
    if (Math.random() < 0.1) addPopup(W/2, H/2, `+${chunk}🍯`, "#f5cd30");
  } else if (state.pollen <= 0) state.converting = false;

  const spdMult = hasteTimer > 0 ? 1.8 : 1.0;
  beeEntities.forEach(b => {
    b.timer--;
    if (activeBoss) {
      b.mode = 'attack';
      if (b.timer <= 0) {
        b.tx = activeBoss.x + (Math.random()-0.5)*100; b.ty = activeBoss.y + (Math.random()-0.5)*100;
        b.timer = 15 + Math.random()*15;
        const dmg = b.gather * (b.gifted ? 3 : 2) * (critTimer > 0 ? 2 : 1);
        activeBoss.curHp -= dmg; shake = 0.4; playSfx('hit');
        addPopup(activeBoss.x, activeBoss.y, `-${dmg}`, "#ff4757");
        if (activeBoss.curHp <= 0) {
          state.honey += activeBoss.reward;
          for(let i=0; i<15; i++) tokens.push({ x: activeBoss.x, y: activeBoss.y, type: Math.random()>0.5?'honey':'bomb', life: 600, vx: (Math.random()-0.5)*12, vy: (Math.random()-0.5)*12 });
          activeBoss = null;
        }
      }
    } else {
      b.mode = 'gather';
      if (b.timer <= 0) {
        b.tx = mouse.x + (Math.random()-0.5)*200; b.ty = mouse.y + (Math.random()-0.5)*200;
        b.timer = 40 + Math.random()*40;
        if (!state.converting && state.pollen < getBag().cap) {
          collectPollen(b.x, b.y, b.gather, false, b);
          if (Math.random() < 0.15) tokens.push({ x: b.x, y: b.y, type: b.token, life: 400, vx: 0, vy: 0 });
        }
      }
    }
    const dx = b.tx - b.x, dy = b.ty - b.y, dist = Math.hypot(dx, dy) || 1;
    b.x += (dx/dist) * b.speed * spdMult; b.y += (dy/dist) * b.speed * spdMult;
  });

  tokens.forEach((tk, i) => {
    if (tk.vx) { tk.x += tk.vx; tk.y += tk.vy; tk.vx *= 0.95; tk.vy *= 0.95; }
    if (Math.hypot(tk.x - mouse.x, tk.y - mouse.y) < getTool().radius + 30) { triggerToken(tk); tokens.splice(i, 1); }
    tk.life--; if (tk.life <= 0) tokens.splice(i, 1);
  });
  popups.forEach((p, i) => { p.y += p.vy; p.life--; if (p.life <= 0) popups.splice(i, 1); });

  const bag = getBag();
  const isFull = state.pollen >= bag.cap;
  document.getElementById('btn-convert').classList.toggle('pulse', isFull);
  document.getElementById('convert-status').innerText = isFull ? '🔥 FULL! CONVERT!' : (state.converting ? '⚡ Converting...' : 'Convert Pollen');
  document.getElementById('ui-honey').innerText = Math.floor(state.honey);
  document.getElementById('ui-pollen').innerText = `${Math.floor(state.pollen)} / ${bag.cap}`;
  document.getElementById('ui-bees').innerText = `${state.bees.length} / 25`;
  document.getElementById('pollen-bar-fill').style.width = Math.min(100, (state.pollen / bag.cap) * 100) + '%';
  document.getElementById('pollen-bar-text').innerText = state.converting ? '⚡ CONVERTING...' : `POLLEN: ${Math.floor(state.pollen)} / ${bag.cap}`;
  localStorage.setItem('bss2d_save', JSON.stringify(state));
}

function draw() {
  ctx.save(); if (shake > 0) ctx.translate((Math.random()-0.5)*shake*15, (Math.random()-0.5)*shake*15);
  ctx.fillStyle = getField().bg; ctx.fillRect(0, 0, W, H);

  flowers.forEach(fl => {
    const sz = 16 + fl.growth * 22;
    ctx.fillStyle = fl.color; ctx.globalAlpha = 0.4 + fl.growth * 0.6;
    ctx.fillRect(fl.x - sz/2, fl.y - sz/2, sz, sz);
    if (fl.tier === 2) { ctx.strokeStyle = "#f5cd30"; ctx.lineWidth = 2; ctx.strokeRect(fl.x - sz/2, fl.y - sz/2, sz, sz); }
  });
  ctx.globalAlpha = 1;

  sprouts.forEach(s => {
    ctx.fillStyle = "#2ecc71"; ctx.beginPath();
    const grow = 1 + (1 - s.hp/s.maxHp) * 0.5;
    ctx.ellipse(s.x, s.y, s.size*grow, s.size*0.8*grow, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillRect(s.x-20, s.y+s.size+5, 40, 5);
    ctx.fillStyle = "#2ecc71"; ctx.fillRect(s.x-20, s.y+s.size+5, 40 * (s.hp/s.maxHp), 5);
  });

  if (activeBoss) {
    ctx.fillStyle = activeBoss.color; ctx.shadowBlur = 15; ctx.shadowColor = activeBoss.color;
    ctx.beginPath(); ctx.roundRect(activeBoss.x - activeBoss.size/2, activeBoss.y - activeBoss.size/2, activeBoss.size, activeBoss.size, 15); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = "#111";
    ctx.fillRect(activeBoss.x-activeBoss.size/4, activeBoss.y-10, 10, 10); ctx.fillRect(activeBoss.x+activeBoss.size/4-10, activeBoss.y-10, 10, 10);
    const bw = activeBoss.size * 1.2;
    ctx.fillStyle = "#333"; ctx.fillRect(activeBoss.x - bw/2, activeBoss.y - activeBoss.size/2 - 25, bw, 12);
    ctx.fillStyle = "#ff4757"; ctx.fillRect(activeBoss.x - bw/2, activeBoss.y - activeBoss.size/2 - 25, bw * (activeBoss.curHp/activeBoss.maxHp), 12);
    ctx.font = "bold 14px monospace"; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(activeBoss.name, activeBoss.x, activeBoss.y - activeBoss.size/2 - 32);
  }

  tokens.forEach(tk => {
    ctx.save(); ctx.translate(tk.x, tk.y);
    ctx.fillStyle = tk.type === 'honey' ? '#f5cd30' : (tk.type === 'bomb' ? '#ff9f43' : (tk.type === 'haste' ? '#2ecc71' : '#ff4757'));
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  });

  beeEntities.forEach(b => {
    ctx.save(); ctx.translate(b.x, b.y);
    if (b.gifted) {
        ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI*2);
        const grad = ctx.createRadialGradient(0,0,10, 0,0,25);
        grad.addColorStop(0, "rgba(245, 205, 48, 0.3)"); grad.addColorStop(1, "rgba(245, 205, 48, 0)");
        ctx.fillStyle = grad; ctx.fill();
    }
    ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(-11, 15, 22, 6);
    ctx.fillStyle = b.color; ctx.fillRect(-13, -9, 26, 18);
    ctx.fillStyle = b.stripe; ctx.fillRect(-5, -9, 5, 18); ctx.fillRect(4, -9, 5, 18);
    ctx.restore();
  });

  // Quest UI Banner
  ctx.fillStyle = "rgba(0,0,0,0.7)"; ctx.fillRect(W/2 - 150, 10, 300, 50);
  ctx.strokeStyle = "#f5cd30"; ctx.lineWidth = 2; ctx.strokeRect(W/2 - 150, 10, 300, 50);
  ctx.fillStyle = "#fff"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
  ctx.fillText(state.quest.name, W/2, 28);
  ctx.fillStyle = "#555"; ctx.fillRect(W/2 - 130, 35, 260, 15);
  ctx.fillStyle = "#2ecc71"; ctx.fillRect(W/2 - 130, 35, 260 * Math.min(1, state.quest.progress/state.quest.target), 15);
  ctx.fillStyle = "#fff"; ctx.font = "10px sans-serif";
  ctx.fillText(`${Math.floor(state.quest.progress)} / ${state.quest.target}`, W/2, 46);

  popups.forEach(p => { ctx.font = "bold 16px sans-serif"; ctx.fillStyle = p.color; ctx.textAlign = "center"; ctx.fillText(p.text, p.x, p.y); });
  ctx.restore();
  requestAnimationFrame(() => { update(); draw(); });
}

syncBeeEntities(); initField(); renderUI(); draw();
