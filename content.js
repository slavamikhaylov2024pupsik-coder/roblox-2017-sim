window.GAME_CONTENT = {
  version: "1.0.0",
  lastUpdateNote: "Initial 2017 Classic Build",
  gears: [
    { id: "linked_sword", name: "Linked Sword", power: 1, cooldown: 350, color: "#cccccc", range: 55 },
    { id: "speed_coil", name: "Speed Coil", power: 0, speedBonus: 2.2, color: "#ff4444", range: 0 },
    { id: "illumina", name: "Illumina", power: 5, cooldown: 250, color: "#ff88ff", range: 70 }
  ],
  pets: [
    { id: "noob_cube", name: "Noob Pet", mult: 1.5, color: "#f5cd30", chance: 0.6 },
    { id: "guest_cube", name: "Guest 666", mult: 3.0, color: "#111111", chance: 0.3 },
    { id: "dominus", name: "Dominus Frigidus", mult: 10.0, color: "#aaddff", chance: 0.1 }
  ],
  blocks: [
    { type: "Grass Stud", hp: 5, reward: 2, color: "#4b974b", size: 36, zone: "safe" },
    { type: "Tix Crate", hp: 15, reward: 8, color: "#f5cd30", size: 44, zone: "pvp" },
    { type: "Lava Core", hp: 50, reward: 35, color: "#ff3300", size: 54, zone: "pvp" }
  ],
  zones: {
    sell: { x: 180, y: 180, r: 65, label: "SELL TIX", color: "#2ecc71" },
    egg: { x: 360, y: 180, r: 65, label: "EGG (25 Tix)", cost: 25, color: "#f1c40f" },
    rebirth: { x: 540, y: 180, r: 65, label: "REBIRTH (500)", cost: 500, color: "#e74c3c" }
  }
};
