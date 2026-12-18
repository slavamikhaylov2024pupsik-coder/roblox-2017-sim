window.SWARM_CONTENT = {
  version: "1.0.2",
  lastUpdateNote: "Coconut Field & Vicious Update",
  tools: [
    { id: "scooper", name: "Plastic Scooper", cost: 0, power: 3, radius: 38, cooldown: 280, color: "#dfe6e9" },
    { id: "rake", name: "Golden Rake", cost: 150, power: 10, radius: 55, cooldown: 240, color: "#f5cd30" },
    { id: "scythe", name: "Crimson Scythe", cost: 750, power: 28, radius: 72, cooldown: 200, color: "#ff4757" },
    { id: "porcelain", name: "Porcelain Dipper", cost: 3500, power: 85, radius: 95, cooldown: 170, color: "#70a1ff" },
    { id: "petal", name: "Petal Wand", cost: 18000, power: 220, radius: 130, cooldown: 125, color: "#ff9ff3" },
    { id: "tide", name: "Tide Popper", cost: 65000, power: 580, radius: 165, cooldown: 105, color: "#1e90ff" }
  ],
  bags: [
    { id: "pouch", name: "Tiny Pouch", cost: 0, cap: 50 },
    { id: "jar", name: "Honey Jar", cost: 100, cap: 200 },
    { id: "backpack", name: "Red Backpack", cost: 500, cap: 1000 },
    { id: "canister", name: "Porcelain Port-O-Hive", cost: 2500, cap: 5000 },
    { id: "coconut", name: "Coconut Canister", cost: 15000, cap: 35000 },
    { id: "tide_can", name: "Tide Canister", cost: 95000, cap: 150000 }
  ],
  fields: [
    { id: "dandelion", name: "Dandelion Field", reqBees: 0, mult: 1, bg: "#3b873e", colors: ["#ffffff", "#f5cd30"] },
    { id: "strawberry", name: "Strawberry Field (2x)", reqBees: 3, mult: 2.5, bg: "#2e6f40", colors: ["#ff4757", "#ffffff", "#ff6b81"] },
    { id: "bamboo", name: "Blue Flower Field (5x)", reqBees: 6, mult: 6, bg: "#265c42", colors: ["#1e90ff", "#70a1ff", "#ffffff"] },
    { id: "mountain", name: "Mountain Top (15x)", reqBees: 10, mult: 18, bg: "#34495e", colors: ["#ff4757", "#1e90ff", "#f5cd30"] },
    { id: "pine", name: "Pine Tree Forest (40x)", reqBees: 20, mult: 40, bg: "#0c2461", colors: ["#2ecc71", "#27ae60", "#ffffff"] },
    { id: "coconut", name: "Coconut Field (100x)", reqBees: 35, mult: 100, bg: "#f3f4f6", colors: ["#ffffff", "#d2b48c"] }
  ],
  beeTypes: [
    { id: "basic", name: "Basic Bee", rarity: "Common", color: "#f5cd30", stripe: "#111", gather: 2, speed: 3.2, token: "honey" },
    { id: "bomber", name: "Bomber Bee", rarity: "Rare", color: "#dfe4ea", stripe: "#2f3542", gather: 5, speed: 3.6, token: "bomb" },
    { id: "hasty", name: "Hasty Bee", rarity: "Rare", color: "#fffa65", stripe: "#e67e22", gather: 4, speed: 5.2, token: "haste" },
    { id: "crimson", name: "Crimson Bee", rarity: "Legendary", color: "#ff4757", stripe: "#111", gather: 14, speed: 4.5, token: "crit" },
    { id: "tabby", name: "Tabby Mythic Bee", rarity: "Mythic", color: "#ff9f43", stripe: "#5f27cd", gather: 35, speed: 5.5, token: "mega" },
    { id: "gummy", name: "Gummy Bee", rarity: "Event", color: "#badc58", stripe: "#ffffff", gather: 28, speed: 4.2, token: "goo" },
    { id: "vicious", name: "Vicious Bee", rarity: "Event", color: "#2f3542", stripe: "#4b6584", gather: 45, speed: 6.8, token: "spike" }
  ],
  quests: [
    { id: "black_1", npc: "Black Bear", title: "Honey Sampling", req: 500, reward: 250, type: "pollen" },
    { id: "black_2", npc: "Black Bear", title: "Red Bloom", req: 2000, reward: 1000, type: "pollen", field: "strawberry" },
    { id: "mother_1", npc: "Mother Bear", title: "Raising Bees", req: 1, reward: 500, type: "egg_hatch" },
    { id: "science_1", npc: "Science Bear", title: "Chemical Testing", req: 15000, reward: 8000, type: "pollen", field: "bamboo" }
  ],
  bosses: [
    { id: "king_beetle", name: "King Beetle", hp: 1000, field: "strawberry", respawn: 1800, loot: { honey: 5000, royal_jelly: 1 } },
    { id: "tunnel_bear", name: "Tunnel Bear", hp: 5000, field: "mountain", respawn: 3600, loot: { honey: 25000, silver_egg: 1 } },
    { id: "mondo_chick", name: "Mondo Chick", hp: 15000, field: "mountain", respawn: 4800, loot: { honey: 100000, star_treat: 1 } }
  ]
};
