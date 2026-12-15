import os, json, re, random, urllib.request, urllib.error

API_KEY = os.environ["GEMINI_API_KEY"].strip()

def get_working_models():
    list_url = f"https://generativelanguage.googleapis.com/v1beta/models?key={API_KEY}"
    req = urllib.request.Request(list_url)
    bad_keywords = ["tts", "audio", "vision", "embedding", "image", "imagen", "veo", "robotics", "computer-use", "deep-research", "aqa"]
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        models = [
            m["name"] for m in data.get("models", [])
            if "generateContent" in m.get("supportedGenerationMethods", [])
            and "gemini" in m["name"].lower()
            and not any(bad in m["name"].lower() for bad in bad_keywords)
        ]
    models.sort(key=lambda x: (0 if "pro" in x else (1 if "flash" in x and "lite" not in x else 2), x))
    if not models:
        raise RuntimeError("No text Gemini models available")
    return models

with open("content.js", "r", encoding="utf-8") as f:
    content_code = f.read()
with open("game.js", "r", encoding="utf-8") as f:
    game_code = f.read()

history = ""
if os.path.exists("EVOLUTION_LOG.md"):
    with open("EVOLUTION_LOG.md", "r", encoding="utf-8") as f:
        lines = f.readlines()
        history = "".join(lines[-25:])

mode = random.choices(["ux_clarity_and_juice", "exponential_content"], weights=[0.75, 0.25])[0]
print(f"Evolution mode: {mode}")

master_architect_rules = f"""MASTER ARCHITECTURE & EXPONENTIAL GROWTH DIRECTIVES:
You are building a unified, cohesive, crystal-clear 2017 Roblox HTML5 hit that grows EXPONENTIALLY in quality without chaos or clutter.
Recent Evolution History (DO NOT repeat these, build logically on top of them):
{history if history else "v2.0.1 - Initial baseline"}

5 NON-NEGOTIABLE RULES FOR EXPONENTIAL GROWTH:
1. ZERO CLUTTER & CRYSTAL CLARITY: Never scatter random disconnected features. Every element must have an obvious purpose. Add clear visual signifiers: glowing directional guide arrows to the next objective (e.g., "BAG FULL -> SELL HERE!"), clean tooltips, progress bars, and intuitive onboarding cues so a 10-year-old understands everything in 1 second without reading a manual.
2. COHESIVE SYSTEM SYNERGY: New features must connect to existing loops (Farming -> Bag Tension -> Selling -> Pet/Gear Upgrades -> PvP Dominance -> Rebirth Multiplier).
3. MODERN BRAIN DOPAMINE & JUICE: Instant 0.1s feedback on every action—rising pitch audio combos, crisp hit-stop, screen shake, particle bursts, magnet loot collection, and high-stakes visual alerts when carrying rich loot in PvP.
4. STRUCTURED CODE DISCIPLINE: Keep `game.js` cleanly organized into logical sections (Config/State, Audio, Input, Entities/AI, Physics/Combat, UI/HUD, Render). Refactor messy parts while upgrading.
5. VIRAL 2017 ROBLOX SOUL: Authentic 2017 topbar, studs, classic OOF/gear sounds, funny bot chat bubbles, and big readable numbers."""

if mode == "exponential_content":
    target_file = "content.js"
    prompt = f"""{master_architect_rules}

Current `content.js`:
```javascript
{content_code}
```
Task: Evolve `content.js` systematically. Either add 1 deeply balanced 2017 Roblox gear, ultra-rare Pet, or high-stakes Boss block to `window.GAME_CONTENT` (if < 12 items), OR tune progression math so early game is super fast and exciting while late game scales exponentially.
Rules:
1. Increment patch version in `version` (e.g. "2.0.1" -> "2.0.2").
2. Update `lastUpdateNote` with a clear, punchy summary (max 32 chars).
3. Keep all existing IDs and zones intact.
4. Return ONLY raw valid JavaScript code for `content.js` without markdown fences."""
else:
    target_file = "game.js"
    prompt = f"""{master_architect_rules}

Current `content.js`:
```javascript
{content_code}
```
Current `game.js`:
```javascript
{game_code}
```
Task: Upgrade `game.js` to make the experience dramatically clearer, smoother, and more addictive. Pick the SINGLE weakest UX/gameplay bottleneck right now (e.g., lack of directional guidance when bag is full, unclear zone interactions, stiff combat/movement feel, unpolished UI/minimap, or boring bot behavior) and engineer a cohesive, polished upgrade.
Rules:
1. Unify and simplify—make the screen cleaner and easier to read, never messier.
2. Keep all existing controls, localStorage saves, and `window.GAME_CONTENT` compatibility intact.
3. Return ONLY the complete, clean, raw JavaScript code for `game.js` without markdown fences."""

payload = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8")
models = get_working_models()

new_code = None
used_model = ""
for model_name in models:
    print(f"Trying model: {model_name}")
    URL = f"https://generativelanguage.googleapis.com/v1beta/{model_name}:generateContent?key={API_KEY}"
    req = urllib.request.Request(URL, data=payload, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            cleaned = re.sub(r"^```[a-zA-Z]*\n|```$", "", text.strip(), flags=re.MULTILINE).strip()
            if len(cleaned) > 600:
                new_code = cleaned
                used_model = model_name
                print(f"Success with {model_name}")
                break
    except Exception as e:
        print(f"Failed {model_name}: {e}")
        continue

if not new_code:
    raise RuntimeError("All candidate models failed")

with open(target_file, "w", encoding="utf-8") as f:
    f.write(new_code + "\n")

with open("EVOLUTION_LOG.md", "a", encoding="utf-8") as log:
    log.write(f"- Updated `{target_file}` ({mode}) using `{used_model}`\n")

print(f"Successfully evolved {target_file}")
