window.SWARM_CONTENT = {
  version: "1.0.0",
  lastUpdateNote: "Initial Bee Swarm 2D Build",
  tools: [
    { id: "scooper", name: "Plastic Scooper", cost: 0, power: 3, radius: 38, cooldown: 280, color: "#dfe6e9" },
    { id: "rake", name: "Golden Rake", cost: 150, power: 10, radius: 55, cooldown: 240, color: "#f5cd30" },
    { id: "scythe", name: "Crimson Scythe", cost: 750, power: 28, radius: 72, cooldown: 200, color: "#ff4757" },
    { id: "porcelain", name: "Porcelain Dipper", cost: 3500, power: 85, radius: 95, cooldown: 170, color: "#70a1ff" }
  ],
  bags: [
    { id: "pouch", name: "Tiny Pouch", cost: 0, cap: 50 },
    { id: "jar", name: "Honey Jar", cost: 100, cap: 200 },
    { id: "backpack", name: "Red Backpack", cost: 500, cap: 1000 },
    { id: "canister", name: "Porcelain Port-O-Hive", cost: 2500, cap: 5000 }
  ],
  fields: [
    { id: "dandelion", name: "Dandelion Field", reqBees: 0, mult: 1, bg: "#3b873e", colors: ["#ffffff", "#f5cd30"] },
    { id: "strawberry", name: "Strawberry Field (2x)", reqBees: 3, mult: 2.5, bg: "#2e6f40", colors: ["#ff4757", "#ffffff", "#ff6b81"] },
    { id: "bamboo", name: "Blue Flower Field (5x)", reqBees: 6, mult: 6, bg: "#265c42", colors: ["#1e90ff", "#70a1ff", "#ffffff"] },
    { id: "mountain", name: "Mountain Top (15x)", reqBees: 10, mult: 18, bg: "#34495e", colors: ["#ff4757", "#1e90ff", "#f5cd30"] }
  ],
  beeTypes: [
    { id: "basic", name: "Basic Bee", rarity: "Common", color: "#f5cd30", stripe: "#111", gather: 2, speed: 3.2, token: "honey" },
    { id: "bomber", name: "Bomber Bee", rarity: "Rare", color: "#dfe4ea", stripe: "#2f3542", gather: 5, speed: 3.6, token: "bomb" },
    { id: "hasty", name: "Hasty Bee", rarity: "Rare", color: "#fffa65", stripe: "#e67e22", gather: 4, speed: 5.2, token: "haste" },
    { id: "crimson", name: "Crimson Bee", rarity: "Legendary", color: "#ff4757", stripe: "#111", gather: 14, speed: 4.5, token: "crit" },
    { id: "tabby", name: "Tabby Mythic Bee", rarity: "Mythic", color: "#ff9f43", stripe: "#5f27cd", gather: 35, speed: 5.5, token: "mega" }
  ]
};
