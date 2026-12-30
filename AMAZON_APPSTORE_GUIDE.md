# Moos Arcade — Free Amazon Appstore Submission Guide (Fire Tablets)

Publishing **Moos Arcade** to the Amazon Appstore is **\$0** (free developer account, free submission) and is the cleanest way to run **all 21 mini-games + Pinecone Valley** **100% offline inside Fire Tablet Kids profiles**.

## Built APK & Ready-to-Upload Assets

| Item | Path / URL |
|---|---|
| **Signed Offline APK** | `dist/moos-arcade-fire-tablet.apk` |
| **Package Name** | `io.github.moosj21.pocketarcade` (`versionCode 2`, `1.1.0`) |
| **Min / Target SDK** | API 26 (Fire OS 7+) / API 34 (Fire OS 8 ready, v2 signed) |
| **Permissions** | **None** (zero `android.permission.*` entries — not even `INTERNET`) |
| **Large Store Icon (512×512)** | `store-assets/amazon-icon-512.png` |
| **Small Store Icon (114×114)** | `store-assets/amazon-icon-114.png` |
| **Screenshots (1280×800 JPG)** | `store-assets/screenshots/01-arcade-hub.jpg` through `06-sticker-studio.jpg` |
| **Privacy Policy URL** | `https://moosj21.github.io/pocket-arcade/privacy.html` |

---

## Step 1: Create/Open Your Free Amazon Developer Account (\$0)

1. Go to [developer.amazon.com](https://developer.amazon.com/) and sign in.
2. Open the **Amazon Developer Console → Appstore → Moos Arcade**.

---

## Step 2: App Details & APK Upload

- **App title:** `Moos Arcade`
- **Category:** `Games` → `Kids` (or `Family`)
- **Support email:** `moosmedia@icloud.com`
- **Privacy Policy URL:** `https://moosj21.github.io/pocket-arcade/privacy.html`
- **APK File:** Upload `dist/moos-arcade-fire-tablet.apk`
  - Keep **Amazon Appstore App Signing** enabled (default).
  - Under **Device Support**, make sure **Amazon Fire Tablets** are checked.
  - *(Uncheck Fire TV devices for now since the mini-games are touchscreen-first.)*

---

## Step 3: Pricing, Metadata & Screenshots

- **Availability & Pricing:** Free (`$0.00`).
- **Short description:**
  > 21 ad-free, 100% offline kids mini-games plus Pinecone Valley on Fire Tablets.
- **Full description:**
  > Moos Arcade brings together 21 original, kid-friendly mini-games plus the cozy Pinecone Valley camp adventure in one safe, ad-free hub that works 100% offline—perfect for road trips, flights, and quiet time. No ads, no in-app purchases, no accounts, and zero internet permission required.
  >
  > Includes Ages 4–6 favorites (Oink & Splash!, Starlight Unicorn, Melody Hop, Sticker Studio, Candy Rope, Brain Boost), Arcade & Speed hits (Juicy Slice, Swoop Hills, Snake Arena, Rocket Hop, Flappy Fizz, Fruit Merge, Water Sort, Block Stack, Neon Hockey, Mini Rally, Critter Bop), Action & Build games (Blocky Dash, Wobble Wheels, Star Blaster, Super Hopper with a built-in level editor), and the full Pinecone Valley adventure (sneak snacks, fish the lake, meet 6 animal neighbors & build your cozy cabin yard!).
- **Icons:** Upload `store-assets/amazon-icon-512.png` (512×512) and `store-assets/amazon-icon-114.png` (114×114).
- **Screenshots:** Upload all 6 images from `store-assets/screenshots/`:
  1. `01-arcade-hub.jpg`
  2. `02-pinecone-valley.jpg`
  3. `03-oink-and-splash.jpg`
  4. `04-candy-rope.jpg`
  5. `05-wobble-wheels.jpg`
  6. `06-sticker-studio.jpg`

---

## Step 4: Content Rating, Child-Directed & Privacy Labels

- **Child-directed / COPPA:** **Yes**, intended for kids (ages 4–9 / under 13).
- **Ads:** **No** (zero ads, zero ad SDKs).
- **In-app purchases:** **No**.
- **User-generated content shared online / chat / web browser:** **No**.
- **External links:** **No** (Pinecone Valley is bundled inside the APK locally).
- **Privacy Labels / Data Collected:** **No data collected** (all game saves stay locally in `localStorage` on the tablet).
- **Cartoon Violence / Content Rating:** Mild cartoon/fantasy only → **All Ages / Everyone**.

Click **Submit App**. Amazon review typically takes 1–3 business days.

---

## Step 5: Put It on Every Fire Tablet Kids Profile (100% Offline!)

Once approved:
1. Download **Moos Arcade** from the Amazon Appstore on the Adult profile.
2. Open [parents.amazon.com](https://parents.amazon.com) → Child **Settings (gear)** → **Add Content → Share Content → Apps and Games**.
3. Toggle **Moos Arcade** **ON** for each kid profile.
4. Switch into each **Kids profile while on Wi-Fi** and tap **Moos Arcade** once so it finishes downloading.
5. After that, **all 21 games + Pinecone Valley** work **100% offline**!

> **Note:** Pinecone Valley lives cleanly inside its own `pinecone-valley/` folder, so whenever you want to publish it as a separate standalone Fire Tablet app later, it can be extracted cleanly with no mess.
