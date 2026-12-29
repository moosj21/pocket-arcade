# Pocket Arcade (15 Offline Games)

A lightweight, **100% offline-first**, ad-free HTML5/PWA game hub designed for kids ages 4–9 on both **iPad (Safari)** and **Amazon Fire HD 8 (Silk Browser)**.

Zero external dependencies, zero CDNs, zero ads, and 100% original characters and artwork.

## All 15 Games

### Ages 4–6 (Gentle, Creative & Learning)
1. **Oink & Splash!** — Jump in muddy puddles, pop rainbow bubbles, collect golden ducks & unlock silly hats. No game-over!
2. **Starlight Unicorn** — Hold to flutter upward, grab stars/gems/wands, dodge grumpy storm clouds & customize coats/crowns/trails.
3. **Melody Hop** — Two music modes: **Bounce Ball** (hop across glowing neon platforms) & **Piano Keys** (4 falling music lanes) playing **10 longer melodies** (42–62 notes each) with piano/marimba/synth voices.
4. **Sticker Studio** — Color 6 line-art scenes (Castle, Meadow, Ocean, Space, Dino Valley, Treehouse) with Rainbow & Sparkle brushes plus 18 stickers!
5. **Candy Rope** — **30 physics-verified levels** across 3 themed worlds (*Candy Meadow*, *Bubble Cove*, *Starlight Factory*, 90 stars) with bouncy jelly pads, bubble lifts & a hungry green critter.
6. **Brain Boost** — Light 3-in-1 learning arcade: **Math Rockets**, **Word Pop**, and **Memory Match**.

### Arcade & Speed (High-Energy Offline Play)
7. **Juicy Slice** — Swipe glowing blade trails to split 6 juicy fruits in half with Freeze Bananas & combos (**Kids Zen** or **Arcade** mode).
8. **Swoop Hills** — Hold to dive down rolling hills & release on upslopes to soar sky-high into **FEVER** rainbow trails!
9. **Snake Arena** — Offline `.io`-style glowing neon arena with 10 smart AI bots, floating joystick, **BOOST**, live Top-5 leaderboard, mini-map & 5 unlockable skins.
10. **Rocket Hop** — Endless vertical cloud jumper with bouncy springs, cracked clouds, Rocket Jetpacks, Magnet Helmets & stompable UFOs.
11. **Flappy Fizz** — Crisp glossy flapper with **Easy** (wider gaps) and **Classic** modes, day-to-twilight skies, medals & 4 unlockable birds.

### Action & Build (Platformers, Physics & Shooters)
12. **Blocky Dash** — Voxel runner with Day/Sunset/Night cycles, double-jump, **STOMP** crate-smashing, Slime bounces, supply drops & 5 skins.
13. **Wobble Wheels** — Squishy soft-body car across **24 longer obstacle tracks** (3 themed worlds: *Sunny Hills*, *Canyon Ramps*, *Cloud Circuit*) with **Brake**, **Gas**, and **JELLY GROW** (puff 1.55× bigger to clear gaps!).
14. **Star Blaster** — Cartoon space laser shooter with auto-fire, **MEGA BEAM**, power-ups & boss saucers every 3rd wave.
15. **Super Hopper** — Side-scrolling platformer with **18 big multi-section levels** (56–68 cols across *Green Meadow*, *Sunset Canyon*, *Starlight Sky*) AND a **60-column Build Your Own Level** editor (save & play up to **5 custom levels** offline!).

---

## 1. Test Locally
From this directory:
```bash
python3 -m http.server 8000
```
Then open `http://localhost:8000` in your browser.

---

## 2. Host for Free on GitHub Pages (Recommended)
iPad Safari and Fire Silk require **HTTPS** for offline Service Worker caching. GitHub Pages gives you free automatic HTTPS:
1. Create a new GitHub repository (e.g., `pocket-arcade`).
2. Push the contents of this folder to the `main` branch.
3. Go to **Settings → Pages → Build and deployment → Source: Deploy from a branch**, pick `main` / `/ (root)`, and click **Save**.
4. After ~1 minute, your game hub will be live at `https://<your-username>.github.io/pocket-arcade/`.

---

## 3. Install Offline on Tablets

### iPad
1. Connect to Wi-Fi once and open your link in **Safari**.
2. Wait until the top badge turns green: **Offline Ready ✓**.
3. Tap **Share → Add to Home Screen → Add**.
4. Launch **Pocket Arcade** from the Home Screen — it runs full-screen and **100% offline** in the car or on planes!

### Amazon Fire HD 8 (2022)
1. On the Adult profile (with **Settings → Parental Controls** enabled if skipping Amazon Kids+), open your link in **Silk Browser**.
2. Wait for the **Offline Ready ✓** badge.
3. Open the Silk menu (`⋮`) → **Add to Home Screen**.
4. *(Optional future upgrade: wrap this exact folder into a native Android `.apk` using Capacitor.)*

---

## Updating & Future Monetization
* **Updates:** Bump `CACHE_NAME` in `sw.js` (e.g., `pocket-arcade-v3`), push to GitHub, and open once on Wi-Fi so both tablets refresh their offline cache.
* **Monetization-safe:** 100% original characters, names, sounds, and graphics. `js/storage.js` includes an `entitlements` hook for adding parent-gated game packs later for the **Amazon Appstore** (free dev account), **Google Play** (\$25 one-time), or **Apple App Store** (\$99/yr).
