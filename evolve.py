import os, json, re, random, urllib.request

API_KEY = os.environ["GEMINI_API_KEY"].strip()

def get_working_models():
    list_url = f"https://generativelanguage.googleapis.com/v1beta/models?key={API_KEY}"
    bad_keywords = ["tts", "audio", "vision", "embedding", "image", "imagen", "veo", "robotics", "computer-use", "deep-research", "aqa"]
    with urllib.request.urlopen(urllib.request.Request(list_url), timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        models = [
            m["name"] for m in data.get("models", [])
            if "generateContent" in m.get("supportedGenerationMethods", [])
            and "gemini" in m["name"].lower()
            and not any(bad in m["name"].lower() for bad in bad_keywords)
        ]
    models.sort(key=lambda x: (0 if "pro" in x else (1 if "flash" in x and "lite" not in x else 2), x))
    return models

with open("content.js", "r", encoding="utf-8") as f:
    content_code = f.read()
with open("game.js", "r", encoding="utf-8") as f:
    game_code = f.read()

history = ""
if os.path.exists("EVOLUTION_LOG.md"):
    with open("EVOLUTION_LOG.md", "r", encoding="utf-8") as f:
        history = "".join(f.readlines()[-25:])

mode = random.choices(["engine_juice", "content_expansion"], weights=[0.7, 0.3])[0]

rules = f"""You are an elite Roblox 2017 & incremental-game architect evolving a viral 2D Bee Swarm Simulator parody.
Recent Evolution Log (build on top of this, never repeat):
{history if history else "v1.0.0 - Initial Bee Swarm 2D"}

CORE GOALS (Exponential Growth + Modern Brain Dopamine):
1. Keep the screen crystal-clear: flower field in center, Hive/Eggs/Fields on left panel, Collectors/Bags on right panel, cursor digs pollen.
2. Add addictive Bee Swarm mechanics: Quest Bears with progress bars, Field Bosses (King Beetle, Tunnel Bear, Mondo Chick) spawning on fields, Gifted Bees, Sprouts, Stick Bug events, Combo multipliers, juicy particles, and Web Audio API sound effects.
3. Never break existing localStorage saves or `window.SWARM_CONTENT` structure."""

if mode == "content_expansion":
    target_file = "content.js"
    prompt = f"""{rules}
Current `content.js`:
```javascript
{content_code}
```
Task: Expand `window.SWARM_CONTENT` with 1 iconic new Collector tool, Backpack, Field, or Mythic/Event Bee (up to 14 items per list), OR add a `quests` / `bosses` array with balanced rewards. Increment `version` (e.g. "1.0.0" -> "1.0.1") and update `lastUpdateNote` (max 32 chars). Return ONLY raw valid JavaScript code without markdown fences."""
else:
    target_file = "game.js"
    prompt = f"""{rules}
Current `content.js`:
```javascript
{content_code}
```
Current `game.js`:
```javascript
{game_code}
```
Task: Upgrade `game.js` with ONE polished, high-impact system (e.g., Field Bosses with HP bars & big loot drops, Sprout events on fields, Bee leveling & Gifted aura visuals, Quest tracker banner, or juicy screen-shake/beam-laser collector effects). Keep UI clean and readable. Return ONLY complete raw JavaScript code for `game.js` without markdown fences."""

payload = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8")
new_code, used_model = None, ""

for m in get_working_models():
    url = f"https://generativelanguage.googleapis.com/v1beta/{m}:generateContent?key={API_KEY}"
    req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            cleaned = re.sub(r"^```[a-zA-Z]*\n|```$", "", text.strip(), flags=re.MULTILINE).strip()
            if len(cleaned) > 600:
                new_code, used_model = cleaned, m
                break
    except Exception as e:
        print(f"Failed {m}: {e}")

if not new_code:
    raise RuntimeError("All models failed")

with open(target_file, "w", encoding="utf-8") as f:
    f.write(new_code + "\n")
with open("EVOLUTION_LOG.md", "a", encoding="utf-8") as log:
    log.write(f"- Evolved `{target_file}` ({mode}) via `{used_model}`\n")
