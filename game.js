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
  }
}

// Persistent State
const state = JSON.parse(localStorage.getItem('bss2d_save') || 'null') || {
  honey: 50, pollen: 0, toolId: 'scooper', bagId: 'pouch', fieldId: 'dandelion',
  unlockedTools: ['scooper'], unlockedBags: ['pouch'],
  bees: [{ typeId: 'basic', level: 1 }],
  eggCost: 50, rjCost: 250, converting: false
};

document.getElementById('ver-tag').innerText = `v${window.SWARM_CONTENT.version} | ${window.SWARM_CONTENT.lastUpdateNote}`;

const mouse = { x: W / 2, y: H / 2, down: false };
let lastDig = 0, digPulse = 0, hasteTimer = 0, critTimer = 0;
let flowers = [], tokens = [], popups = [], beeEntities = [];

function getTool() { return window.SWARM_CONTENT.tools.find(t => t.id === state.toolId) || window.SWARM_CONTENT.tools[0]; }
function getBag() { return window.SWARM_CONTENT.bags.find(b => b.id === state.bagId) || window.SWARM_CONTENT.bags[0]; }
function getField() { return window.SWARM_CONTENT.fields.find(f => f.id === state.fieldId) || window.SWARM_CONTENT.fields[0]; }

function syncBeeEntities() {
  beeEntities = state.bees.map((b, i) => {
    const tpl = window.SWARM_CONTENT.beeTypes.find(t => t.id === b.typeId) || window.SWARM_CONTENT.beeTypes[0];
    return {
      ...tpl, idx: i,
      x: W/2 + (Math.random()-0.5)*150, y: H/2 + (Math.random()-0.5)*150,
      tx: W/2, ty: H/2, timer: Math.random()*60
    };
  });
}

function initField() {
  flowers = [];
  const f = getField();
  const marginX = 245, marginY = 55;
  const cols = Math.floor((W - marginX * 2) / 34);
  const rows = Math.floor((H - marginY - 65) / 34);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      flowers.push({
        x: marginX + c * 34 + 17,
        y: marginY + r * 34 + 17,
        color: f.colors[Math.floor(Math.random() * f.colors.length)],
        growth: 1.0, // 0.0 to 1.0
        tier: Math.random() > 0.85 ? 2 : 1
      });
    }
  }
}

function addPopup(x, y, text, color = "#fff") {
  popups.push({ x, y, text, color, life: 45, vy: -1.3 });
}

function collectPollen(x, y, amount, isCrit = false) {
  const bag = getBag();
  if (state.pollen >= bag.cap) return;
  const mult = getField().mult * (critTimer > 0 ? 2 : 1) * (isCrit ? 2.5 : 1);
  const gain = Math.ceil(amount * mult);
  state.pollen = Math.min(bag.cap, state.pollen + gain);
  addPopup(x, y - 10, `+${gain}${isCrit ? '!' : ''}`, isCrit ? "#ff4757" : "#f5cd30");
}

function digAt(x, y) {
  const tool = getTool();
  const bag = getBag();
  if (Date.now() - lastDig < tool.cooldown) return;
  lastDig = Date.now();
  digPulse = 1.0;
  playSfx('dig');

  if (state.pollen >= bag.cap) {
    addPopup(x, y - 20, "РЮКЗАК ПОЛОН! СДАЙ МЁД!", "#ff4757");
    return;
  }

  let total = 0;
  flowers.forEach(fl => {
    if (fl.growth > 0.25 && Math.hypot(fl.x - x, fl.y - y) <= tool.radius) {
      total += tool.power * fl.tier * fl.growth;
      fl.growth = Math.max(0.05, fl.growth - 0.35);
    }
  });
  if (total > 0) {
    const isCrit = Math.random() < (critTimer > 0 ? 0.45 : 0.12);
    collectPollen(x, y, total * 0.25, isCrit);
  }
}

canvas.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('pointerdown', e => {
  mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY;
  // Check token pickup
  tokens.forEach((tk, i) => {
    if (Math.hypot(tk.x - mouse.x, tk.y - mouse.y) < 36) {
      triggerToken(tk);
      tokens.splice(i, 1);
    }
  });
  digAt(mouse.x, mouse.y);
});
window.addEventListener('pointerup', () => mouse.down = false);

function triggerToken(tk) {
  playSfx('token');
  if (tk.type === 'honey') {
    const bonus = Math.ceil(25 * getField().mult * (1 + state.bees.length * 0.3));
    state.honey += bonus;
    addPopup(tk.x, tk.y, `+${bonus} HONEY TOKEN!`, "#f5cd30");
  } else if (tk.type === 'bomb') {
    addPopup(tk.x, tk.y, "POLLEN BOMB!", "#ff9f43");
    flowers.forEach(fl => {
      if (Math.hypot(fl.x - tk.x, fl.y - tk.y) < 130 && fl.growth > 0.2) {
        collectPollen(fl.x, fl.y, getTool().power * 1.5, false);
        fl.growth = 0.08;
      }
    });
  } else if (tk.type === 'haste') {
    hasteTimer = 400;
    addPopup(tk.x, tk.y, "HASTE x2 SPEED!", "#2ecc71");
  } else if (tk.type === 'crit' || tk.type === 'mega') {
    critTimer = 450;
    addPopup(tk.x, tk.y, "SUPER CRIT BOOST!", "#ff4757");
  }
}

// Side Panels UI Actions
document.getElementById('btn-convert').onclick = () => {
  if (state.pollen > 0) {
    state.converting = !state.converting;
    playSfx('convert');
  }
};

document.getElementById('btn-buy-egg').onclick = () => {
  if (state.honey >= state.eggCost && state.bees.length < 28) {
    state.honey -= state.eggCost;
    state.eggCost = Math.floor(state.eggCost * 1.45);
    const pool = window.SWARM_CONTENT.beeTypes;
    const roll = Math.random();
    let chosen = pool[0];
    if (roll > 0.94 && pool[4]) chosen = pool[4];
    else if (roll > 0.80 && pool[3]) chosen = pool[3];
    else if (roll > 0.50) chosen = pool[Math.min(2, pool.length - 1)];
    state.bees.push({ typeId: chosen.id, level: 1 });
    syncBeeEntities(); renderUI(); playSfx('token');
    addPopup(W/2, H/2, `NEW BEE: ${chosen.name}!`, chosen.color);
  }
};

document.getElementById('btn-royal-jelly').onclick = () => {
  if (state.honey >= state.rjCost && state.bees.length > 0) {
    state.honey -= state.rjCost;
    state.rjCost = Math.floor(state.rjCost * 1.35);
    const idx = Math.floor(Math.random() * state.bees.length);
    const rares = window.SWARM_CONTENT.beeTypes.slice(1);
    const chosen = rares[Math.floor(Math.random() * rares.length)];
    state.bees[idx].typeId = chosen.id;
    syncBeeEntities(); renderUI(); playSfx('token');
    addPopup(W/2, H/2, `MUTATED TO ${chosen.name}!`, "#a29bfe");
  }
};

function renderUI() {
  document.getElementById('egg-cost').innerText = state.eggCost;
  document.getElementById('rj-cost').innerText = state.rjCost;

  // Hive Grid
  const hg = document.getElementById('hive-grid');
  hg.innerHTML = '';
  for (let i = 0; i < 28; i++) {
    const slot = document.createElement('div');
    slot.className = 'hive-slot';
    if (state.bees[i]) {
      const tpl = window.SWARM_CONTENT.beeTypes.find(t => t.id === state.bees[i].typeId) || window.SWARM_CONTENT.beeTypes[0];
      slot.style.background = tpl.color; slot.style.color = '#111';
      slot.innerText = tpl.name.slice(0, 3).toUpperCase();
    } else {
      slot.innerText = '+';
    }
    hg.appendChild(slot);
  }

  // Fields
  const flList = document.getElementById('fields-list');
  flList.innerHTML = '';
  window.SWARM_CONTENT.fields.forEach(f => {
    const b = document.createElement('button');
    b.className = 'btn';
    const locked = state.bees.length < f.reqBees;
    b.style.borderColor = state.fieldId === f.id ? '#2ecc71' : '';
    b.innerHTML = `${locked ? '🔒' : '🌸'} ${f.name}<small>${locked ? 'Нужно пчёл: ' + f.reqBees : 'Множитель x' + f.mult}</small>`;
    b.onclick = () => { if (!locked) { state.fieldId = f.id; initField(); renderUI(); } };
    flList.appendChild(b);
  });

  // Tools
  const tlList = document.getElementById('tools-list');
  tlList.innerHTML = '';
  window.SWARM_CONTENT.tools.forEach(t => {
    const b = document.createElement('button');
    b.className = 'btn';
    const owned = state.unlockedTools.includes(t.id);
    b.style.borderColor = state.toolId === t.id ? '#f5cd30' : '';
    b.innerHTML = `${t.name}<small>${owned ? (state.toolId === t.id ? 'ЭКИПИРОВАНО' : 'Нажми выбрать') : 'Цена: ' + t.cost + '🍯'} | Сила: ${t.power}</small>`;
    b.onclick = () => {
      if (owned) { state.toolId = t.id; renderUI(); }
      else if (state.honey >= t.cost) { state.honey -= t.cost; state.unlockedTools.push(t.id); state.toolId = t.id; playSfx('token'); renderUI(); }
    };
    tlList.appendChild(b);
  });

  // Bags
  const bgList = document.getElementById('bags-list');
  bgList.innerHTML = '';
  window.SWARM_CONTENT.bags.forEach(bg => {
    const b = document.createElement('button');
    b.className = 'btn';
    const owned = state.unlockedBags.includes(bg.id);
    b.style.borderColor = state.bagId === bg.id ? '#f5cd30' : '';
    b.innerHTML = `${bg.name}<small>${owned ? (state.bagId === bg.id ? 'ЭКИПИРОВАНО' : 'Выбрать') : 'Цена: ' + bg.cost + '🍯'} | Вмещает: ${bg.cap}</small>`;
    b.onclick = () => {
      if (owned) { state.bagId = bg.id; renderUI(); }
      else if (state.honey >= bg.cost) { state.honey -= bg.cost; state.unlockedBags.push(bg.id); state.bagId = bg.id; playSfx('token'); renderUI(); }
    };
    bgList.appendChild(b);
  });
}

function update() {
  if (mouse.down) digAt(mouse.x, mouse.y);
  if (digPulse > 0) digPulse = Math.max(0, digPulse - 0.08);
  if (hasteTimer > 0) hasteTimer--;
  if (critTimer > 0) critTimer--;

  // Regrow flowers
  flowers.forEach(fl => { if (fl.growth < 1) fl.growth = Math.min(1, fl.growth + 0.0025); });

  // Convert pollen to honey
  if (state.converting) {
    if (state.pollen > 0) {
      const rate = Math.max(2, Math.ceil(state.bees.length * 1.8));
      const chunk = Math.min(state.pollen, rate);
      state.pollen -= chunk;
      state.honey += chunk;
      if (Math.random() < 0.25) addPopup(W/2 + (Math.random()-0.5)*100, H/2, `+${chunk}🍯`, "#f5cd30");
    } else {
      state.converting = false;
    }
  }

  // Update Swarm Bees
  const spdMult = hasteTimer > 0 ? 1.8 : 1.0;
  beeEntities.forEach(b => {
    b.timer--;
    if (b.timer <= 0) {
      b.tx = mouse.x + (Math.random() - 0.5) * 140;
      b.ty = mouse.y + (Math.random() - 0.5) * 140;
      b.timer = 35 + Math.random() * 45;
      // Bee harvests flower & sometimes spawns token
      if (!state.converting && state.pollen < getBag().cap) {
        collectPollen(b.x, b.y, b.gather, false);
        if (Math.random() < 0.14 && tokens.length < 10) {
          tokens.push({ x: b.x, y: b.y, type: b.token, life: 450 });
        }
      }
    }
    const dx = b.tx - b.x, dy = b.ty - b.y;
    const dist = Math.hypot(dx, dy) || 1;
    b.x += (dx / dist) * b.speed * spdMult;
    b.y += (dy / dist) * b.speed * spdMult;

    // Auto-collect tokens if cursor touches
    tokens.forEach((tk, i) => {
      if (Math.hypot(tk.x - mouse.x, tk.y - mouse.y) < getTool().radius + 16) {
        triggerToken(tk);
        tokens.splice(i, 1);
      }
    });
  });

  tokens.forEach((tk, i) => { tk.life--; if (tk.life <= 0) tokens.splice(i, 1); });
  popups.forEach((p, i) => { p.y += p.vy; p.life--; if (p.life <= 0) popups.splice(i, 1); });

  // Update HUD
  const bag = getBag();
  document.getElementById('ui-honey').innerText = Math.floor(state.honey);
  document.getElementById('ui-pollen').innerText = `${Math.floor(state.pollen)}/${bag.cap}`;
  document.getElementById('ui-bees').innerText = `${state.bees.length}/28`;
  const pct = Math.min(100, (state.pollen / bag.cap) * 100);
  document.getElementById('pollen-bar-fill').style.width = pct + '%';
  document.getElementById('pollen-bar-text').innerText = state.converting ? '⚡ ПЕРЕРАБОТКА В МЁД...' : `POLLEN: ${Math.floor(state.pollen)} / ${bag.cap}`;
  localStorage.setItem('bss2d_save', JSON.stringify(state));
}

function draw() {
  const f = getField();
  ctx.fillStyle = f.bg;
  ctx.fillRect(0, 0, W, H);

  // Classic 2017 Roblox Studs pattern
  ctx.fillStyle = "rgba(255,255,255,0.07)";
  for (let gx = 230; gx < W - 230; gx += 34) {
    for (let gy = 45; gy < H - 50; gy += 34) {
      ctx.beginPath(); ctx.arc(gx + 17, gy + 17, 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Flowers
  flowers.forEach(fl => {
    const sz = 10 + fl.growth * 14;
    ctx.fillStyle = fl.color;
    ctx.globalAlpha = 0.4 + fl.growth * 0.6;
    ctx.fillRect(fl.x - sz/2, fl.y - sz/2, sz, sz);
    if (fl.tier === 2) {
      ctx.strokeStyle = "#f5cd30"; ctx.lineWidth = 2;
      ctx.strokeRect(fl.x - sz/2, fl.y - sz/2, sz, sz);
    }
    ctx.globalAlpha = 1;
  });

  // Ability Tokens on Field
  tokens.forEach(tk => {
    ctx.save(); ctx.translate(tk.x, tk.y + Math.sin(Date.now()*0.008)*4);
    ctx.fillStyle = tk.type === 'honey' ? '#f5cd30' : (tk.type === 'bomb' ? '#ff9f43' : (tk.type === 'haste' ? '#2ecc71' : '#ff4757'));
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#111"; ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(tk.type.toUpperCase(), 0, 3);
    ctx.restore();
  });

  // Swarm Bees (2017 Blocky Bees)
  beeEntities.forEach(b => {
    ctx.save(); ctx.translate(b.x, b.y);
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(-8, 12, 16, 5);
    ctx.fillStyle = b.color; ctx.fillRect(-10, -7, 20, 14);
    ctx.fillStyle = b.stripe; ctx.fillRect(-4, -7, 4, 14); ctx.fillRect(3, -7, 4, 14);
    // Wings
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    const wingY = Math.sin(Date.now() * 0.05 + b.idx) * 3;
    ctx.fillRect(-5, -13 + wingY, 8, 6);
    ctx.restore();
  });

  // Cursor Collector Ring
  const tool = getTool();
  ctx.save(); ctx.translate(mouse.x, mouse.y);
  ctx.strokeStyle = tool.color;
  ctx.lineWidth = 2 + digPulse * 4;
  ctx.beginPath(); ctx.arc(0, 0, tool.radius * (1 - digPulse * 0.15), 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  // Popups
  popups.forEach(p => {
    ctx.font = "bold 14px sans-serif"; ctx.fillStyle = p.color; ctx.textAlign = "center";
    ctx.fillText(p.text, p.x, p.y);
  });

  requestAnimationFrame(() => { update(); draw(); });
}

syncBeeEntities();
initField();
renderUI();
draw();
