window.GAME_CONTENT = {
  version: "2.0.2",
  lastUpdateNote: "Darkheart & Epic Duck Update",
  gears: [
    { id: "linked_sword", name: "Linked Sword", power: 2, cooldown: 300, color: "#dcdcdc", range: 65 },
    { id: "speed_coil", name: "Speed Coil", power: 0, speedBonus: 2.6, color: "#ff4444", range: 0 },
    { id: "gravity_coil", name: "Gravity Coil", power: 0, speedBonus: 1.4, color: "#4444ff", range: 0 },
    { id: "illumina", name: "Illumina", power: 6, cooldown: 220, color: "#ff77ff", range: 80 },
    { id: "darkheart", name: "Darkheart", power: 11, cooldown: 250, color: "#222222", range: 85 },
    { id: "ban_hammer", name: "Ban Hammer", power: 18, cooldown: 450, color: "#ffaa00", range: 95 }
  ],
  pets: [
    { id: "noob_cube", name: "Noob Pet", mult: 1.5, color: "#f5cd30", chance: 0.55 },
    { id: "guest_cube", name: "Guest 666", mult: 3.0, color: "#1a1a1a", chance: 0.30 },
    { id: "dominus", name: "Dominus Frigidus", mult: 8.0, color: "#88eeff", chance: 0.12 },
    { id: "dominus_aureus", name: "Dominus Aureus", mult: 15.0, color: "#ffcc00", chance: 0.03 }
  ],
  blocks: [
    { type: "Grass Stud", hp: 6, reward: 3, color: "#4b974b", size: 38, zone: "safe" },
    { type: "Tix Crate", hp: 18, reward: 12, color: "#f5cd30", size: 46, zone: "pvp" },
    { type: "Lava Core", hp: 45, reward: 35, color: "#ff3b1f", size: 56, zone: "pvp" },
    { type: "Builderman Safe", hp: 120, reward: 110, color: "#00a2ff", size: 68, zone: "pvp" },
    { type: "Epic Duck Boss", hp: 500, reward: 650, color: "#ffff00", size: 92, zone: "pvp" }
  ],
  zones: {
    sell: { x: 220, y: 210, r: 65, label: "SELL TIX", sub: "Обмен рюкзака", color: "#2ecc71" },
    egg: { x: 410, y: 210, r: 65, label: "PET EGG", sub: "25 Tix", cost: 25, color: "#f1c40f" },
    bag: { x: 600, y: 210, r: 65, label: "UPGRADE BAG", sub: "50 Tix (+15)", cost: 50, color: "#3498db" },
    rebirth: { x: 790, y: 210, r: 65, label: "REBIRTH", sub: "500 Tix (x3)", cost: 500, color: "#e74c3c" }
  }
};
