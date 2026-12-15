import os, json, re, random, urllib.request

API_KEY = os.environ["GEMINI_API_KEY"]
URL = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={API_KEY}"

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
Add 1 new iconic 2017 Roblox gear (e.g. Gravity Coil, Hyperlaser Gun, Darkheart, Rainbow Carpet), OR 1 new rare Pet, OR 1 new high-reward Block/Boss node.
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
req = urllib.request.Request(URL, data=payload, headers={"Content-Type": "application/json"})

with urllib.request.urlopen(req, timeout=90) as resp:
    data = json.loads(resp.read().decode("utf-8"))
    new_code = data["candidates"][0]["content"]["parts"][0]["text"]
    new_code = re.sub(r"^```[a-zA-Z]*\n|```$", "", new_code.strip(), flags=re.MULTILINE).strip()

if len(new_code) > 400:
    with open(target_file, "w", encoding="utf-8") as f:
        f.write(new_code + "\n")
    print(f"Successfully updated {target_file}")
else:
    raise ValueError("Generated code too short")
