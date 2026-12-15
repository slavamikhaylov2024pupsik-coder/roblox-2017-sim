import os, json, re, urllib.request

API_KEY = os.environ["GEMINI_API_KEY"]
URL = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={API_KEY}"

with open("content.js", "r", encoding="utf-8") as f:
    current_content = f.read()

prompt = f"""You are an autonomous game designer evolving a viral 2017-style Roblox HTML5 Canvas game ("Pet & Sword Simulator 2017").
Here is the current `content.js` file:
```javascript
{current_content}
```
Task: Evolve the game! Add 1 new iconic 2017 Roblox gear (e.g., Gravity Coil, Ban Hammer, Hyperlaser Gun, Darkheart), OR 1 new rare Pet, OR 1 new high-reward Block/Boss node to `window.GAME_CONTENT`.
Rules:
1. Increment the patch version string in `version` (e.g. "1.0.0" -> "1.0.1").
2. Update `lastUpdateNote` with a short catchy title of what you added (max 35 chars).
3. Keep all existing gears, pets, blocks, and zones intact so player saves never break.
4. Return ONLY valid raw JavaScript code for `content.js` without markdown fences or explanations."""

payload = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8")
req = urllib.request.Request(URL, data=payload, headers={"Content-Type": "application/json"})

with urllib.request.urlopen(req, timeout=60) as resp:
    data = json.loads(resp.read().decode("utf-8"))
    new_code = data["candidates"][0]["content"]["parts"][0]["text"]
    new_code = re.sub(r"^```[a-zA-Z]*\n|```$", "", new_code.strip(), flags=re.MULTILINE).strip()

if "window.GAME_CONTENT" in new_code and "zones" in new_code:
    with open("content.js", "w", encoding="utf-8") as f:
        f.write(new_code + "\n")
    print("Evolution applied successfully.")
else:
    raise ValueError("Invalid generated content.js")
