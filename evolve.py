import os, json, re, random, urllib.request

API_KEY = os.environ["GEMINI_API_KEY"]

def get_best_models():
    url = f"https://generativelanguage.googleapis.com/v1beta/models?key={API_KEY}"
    req = urllib.request.Request(url)
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    models = []
    for m in data.get("models", []):
        name = m.get("name", "")
        methods = m.get("supportedGenerationMethods", [])
        low = name.lower()
        if "generateContent" in methods and "gemini" in low:
            if not any(bad in low for bad in ["tts", "audio", "imagen", "veo", "embedding", "aqa", "lite"]):
                models.append(name)
    models.sort(key=lambda x: (0 if "pro" in x else 1, x))
    return models or ["models/gemini-2.5-flash"]

with open("content.js", "r", encoding="utf-8") as f:
    content_js = f.read()

with open("game.js", "r", encoding="utf-8") as f:
    game_js = f.read()

log_history = ""
if os.path.exists("EVOLUTION_LOG.md"):
    with open("EVOLUTION_LOG.md", "r", encoding="utf-8") as f:
        lines = f.readlines()
        log_history = "".join(lines[-25:])

mode = "engine_juice" if random.random() < 0.72 else "content_expansion"

if mode == "content_expansion":
    target_file = "content.js"
    prompt = f"""You are an expert game designer evolving a 2D Bee Swarm Simulator (2017 Roblox style).
Recent history:
{log_history}

Current `content.js`:
```javascript
{content_js}
```
Task: Expand `window.SWARM_CONTENT` by adding 1 new exciting item: a high-tier digging tool, a new bee type with a unique token, a new field, a bear quest, or a field boss.
Rules:
1. Increment `version` patch number (e.g. "1.0.2" -> "1.0.3") and update `lastUpdateNote` (max 32 chars).
2. Keep all existing arrays (`tools`, `bags`, `fields`, `beeTypes`, `quests`, `bosses`) intact.
3. Return ONLY valid raw JavaScript for `content.js`, no markdown fences."""
else:
    target_file = "game.js"
    prompt = f"""You are a senior HTML5 Canvas game engineer polishing a 2D Bee Swarm Simulator (`game.js`).
Recent history:
{log_history}

Current `game.js`:
```javascript
{game_js}
```
Task: Add 1 polished, addictive gameplay or visual enhancement while preserving ALL existing core mechanics.
Good ideas:
- Sprout events spawning on the field with a shared HP bar and token shower when popped.
- Critical hit sparks, honey conversion beam animations from bees to hive, or combo multipliers while holding click.
- Gifted bee aura rings and passive bonus badges.
- Seasonal weather overlays (pollen wind, night fireflies, meteor shower).

CRITICAL RULES:
1. NEVER remove or break `bindEvents`, `digAt`, `convertPollen`, `buyEgg`, `useRoyalJelly`, `renderUI`, `renderShop`, `beeEntities`, or `pointerdown`.
2. Return the COMPLETE working `game.js` file without placeholders or truncation.
3. Return ONLY raw JavaScript code without markdown fences."""

models = get_best_models()
new_code = None
used_model = ""

for model_name in models[:5]:
    try:
        print(f"Trying {model_name} for {target_file}...")
        url = f"https://generativelanguage.googleapis.com/v1beta/{model_name}:generateContent?key={API_KEY}"
        payload = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8")
        req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=90) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            raw = data["candidates"][0]["content"]["parts"][0]["text"]
            cleaned = re.sub(r"^```[a-zA-Z]*\n|```$", "", raw.strip(), flags=re.MULTILINE).strip()
            if len(cleaned) > 400:
                new_code = cleaned
                used_model = model_name
                break
    except Exception as e:
        print(f"Model {model_name} failed: {e}")

if not new_code:
    raise RuntimeError("All Gemini models failed.")

with open(target_file, "w", encoding="utf-8") as f:
    f.write(new_code + "\n")

with open("EVOLUTION_LOG.md", "a", encoding="utf-8") as f:
    f.write(f"- Evolved `{target_file}` ({mode}) via `{used_model}`\n")

print(f"Successfully evolved {target_file} using {used_model}")
