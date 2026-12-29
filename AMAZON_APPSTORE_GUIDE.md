# Pocket Arcade — Free Amazon Appstore Submission Guide (Fire Tablets)

Publishing **Pocket Arcade** to the Amazon Appstore is **\$0** (free developer account, free submission) and is the cleanest way to run all 15 games **100% offline inside Fire Tablet Kids profiles**.

## Built APK & Ready-to-Upload Assets

| Item | Path / URL |
|---|---|
| **Signed Offline APK** | `dist/pocket-arcade-fire-tablet.apk` |
| **Package Name** | `io.github.moosj21.pocketarcade` |
| **Min / Target SDK** | API 26 (Fire OS 7+) / API 34 (Fire OS 8 ready, v1 + v2 signed) |
| **Permissions** | **None** (zero `uses-permission` entries — not even `INTERNET`) |
| **Large Store Icon (512×512)** | `store-assets/amazon-icon-512.png` |
| **Small Store Icon (114×114)** | `store-assets/amazon-icon-114.png` |
| **Privacy Policy URL** | `https://moosj21.github.io/pocket-arcade/privacy.html` |
| **Live Web Preview (for screenshots)** | `https://moosj21.github.io/pocket-arcade/` |

---

## Step 1: Create a Free Amazon Developer Account (\$0)

1. Go to [developer.amazon.com](https://developer.amazon.com/) and sign in with your Amazon account (or create a free developer account).
2. Complete the quick registration (free — no credit card or annual fee required).

---

## Step 2: Create the App & Upload the APK

1. Open the **Amazon Developer Console → Appstore → Add New App → Android**.
2. Fill in the basic details:
   - **App title:** `Pocket Arcade`
   - **Category:** `Games` → `Kids` (or `Family`)
   - **Support email:** `jacob.moos@witcc.edu`
   - **Privacy Policy URL:** `https://moosj21.github.io/pocket-arcade/privacy.html`
3. Under **App Files**, upload `dist/pocket-arcade-fire-tablet.apk`.
   - Leave **Amazon Appstore App Signing** enabled (default) so Amazon manages signing cleanly across future updates.
   - Under **Device Support**, make sure **Amazon Fire Tablets** are checked.
   - *(Tip: Uncheck Fire TV devices for now since Pocket Arcade is touchscreen-first.)*

---

## Step 3: Pricing, Metadata & Screenshots

- **Availability & Pricing:** Free (`$0.00`), all countries (or US only if you prefer).
- **Short description:**
  > 15 ad-free, 100% offline mini-games built for kids on Fire Tablets.
- **Full description:**
  > Pocket Arcade brings together 15 original, kid-friendly mini-games in one safe, ad-free hub that works 100% offline—perfect for road trips, flights, and quiet time. No ads, no in-app purchases, no accounts, and zero internet permission required.
  >
  > Includes Ages 4–6 favorites (Oink & Splash!, Starlight Unicorn, Melody Hop, Sticker Studio, Candy Rope, Brain Boost), Arcade & Speed hits (Juicy Slice, Swoop Hills, Snake Arena, Rocket Hop, Flappy Fizz), and Action & Build games (Blocky Dash, Wobble Wheels, Star Blaster, Super Hopper with a built-in level editor).
- **Icons:** Upload `store-assets/amazon-icon-512.png` (512×512) and `store-assets/amazon-icon-114.png` (114×114).
- **Screenshots (3–10 required):** Open `https://moosj21.github.io/pocket-arcade/` on your tablet or resize a desktop browser window to landscape (e.g., `1280×800`) and take 3–5 clean screenshots:
  1. Hub screen showing the game cards
  2. *Oink & Splash!* or *Starlight Unicorn*
  3. *Candy Rope* or *Sticker Studio*
  4. *Wobble Wheels* or *Super Hopper*

---

## Step 4: Content Rating, Child-Directed & Privacy Labels

Answer accurately—because Pocket Arcade is completely offline with zero SDKs, this is super simple:

- **Child-directed / COPPA:** **Yes**, intended for kids (ages 4–9 / under 13).
- **Ads:** **No** (zero ads, zero ad SDKs).
- **In-app purchases:** **No**.
- **User-generated content shared online / chat / web browser:** **No**.
- **External links:** **No**.
- **Privacy Labels / Data Collected:** **No data collected** (all game saves stay locally in `localStorage` on the tablet).
- **Cartoon Violence / Content Rating:** Mild cartoon/fantasy only (*Star Blaster* laser UFOs, *Super Hopper* stomping cartoon enemies) → **All Ages / Everyone**.

Click **Submit App**. Amazon review typically takes 1–3 business days.

---

## Step 5: Put It on Every Fire Tablet Kids Profile (100% Offline!)

Once Amazon emails you that **Pocket Arcade** is live:

1. On the **Adult profile** of the Fire Tablet (or on Amazon.com), download **Pocket Arcade** from the Amazon Appstore.
2. Open the **Parent Dashboard** at [parents.amazon.com](https://parents.amazon.com) (or **Settings → Profiles & Family Library** on the tablet).
3. Select the **Settings (gear)** icon next to each child's profile → **Add Content → Share Content → Apps and Games**.
4. Toggle **Pocket Arcade** **ON** for each kid profile.
5. Switch into each **Kids profile while on Wi-Fi** and tap **Pocket Arcade** once so it finishes downloading to the tablet.
6. After that, the green **Offline Ready ✓** badge is always lit and all 15 games work **100% offline** in cars and on planes!

---

## Updating Later

Whenever you update the games in `moosj21/pocket-arcade`, GitHub Actions automatically rebuilds `pocket-arcade-fire-tablet.apk`. Bump `versionCode` and `versionName` in `android/app/build.gradle`, commit & push, download the new APK from GitHub Actions artifacts, and upload it as a new version in the Amazon Developer Console.
