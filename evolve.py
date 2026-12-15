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
    # Sort so standard flash/pro models go first
    models.sort(key=lambda x: (0 if "flash" in x and "lite" not in x else (1 if "flash" in x else (2 if "pro" in x else 3)), x))
    if not models:
        raise RuntimeError("No text Gemini models available")
    return models

target_file = random.choice(["content.js", "content.js", "game.js"])
print(f"Target for evolution: {target_file}")

with open("content.js", "r", encoding="utf-8") as f:
    content_code = f.read()
with open("game.js", "r", encoding="utf-8") as f:
    game_code = f.read()

if target_file == "content.js":
    prompt = f"""You are evolving a viral 2017 Roblox HTML5 game.
Current `content.js`:
```javascript
{content_code}
```
Add 1 new iconic 2017 Roblox gear (e.g. Gravity Coil, Hyperlaser Gun, Darkheart, Rainbow Carpet, Subspace Tripmine), OR 1 new rare Pet, OR 1 new high-reward Block/Boss node.
Rules:
1. Increment patch version in `version` (e.g. "2.0.0" -> "2.0.1").
2. Update `lastUpdateNote` with a short title of the new feature (max 32 chars).
3. Keep all existing items and zones intact.
4. Return ONLY raw valid JavaScript code for `content.js` without markdown fences."""
else:
    prompt = f"""You are evolving the engine `game.js` of a viral 2017 Roblox HTML5 simulator.
Current `content.js` (for reference):
```javascript
{content_code}
```
Current `game.js`:
```javascript
{game_code}
```
Add ONE exciting visual or gameplay feature to `game.js` (for example: random meteor shower event in PvP arena, golden Tix rain event, dash ability on Spacebar with cooldown, or boss enemy spawning periodically).
Rules:
1. Do NOT break existing controls, rendering, localStorage, or `window.GAME_CONTENT` references.
2. Keep the code clean, complete, and self-contained.
3. Return ONLY the complete raw JavaScript code for `game.js` without markdown fences."""

payload = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8")
models = get_working_models()

new_code = None
for model_name in models:
    print(f"Trying model: {model_name}")
    URL = f"https://generativelanguage.googleapis.com/v1beta/{model_name}:generateContent?key={API_KEY}"
    req = urllib.request.Request(URL, data=payload, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            cleaned = re.sub(r"^```[a-zA-Z]*\n|```$", "", text.strip(), flags=re.MULTILINE).strip()
            if len(cleaned) > 400:
                new_code = cleaned
                print(f"Success with {model_name}")
                break
    except Exception as e:
        print(f"Failed {model_name}: {e}")
        continue

if not new_code:
    raise RuntimeError("All candidate models failed to generate valid code")

with open(target_file, "w", encoding="utf-8") as f:
    f.write(new_code + "\n")
print(f"Successfully updated {target_file}")
