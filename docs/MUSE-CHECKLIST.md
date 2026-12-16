# Muse checklist — go live in ~15 minutes, free, no terminal, no payment method

Goal: site on **GitHub Pages**, real-time picks on **Firebase (Spark / free plan)**.
Never enter a card. If any screen asks for billing or says "Upgrade to Blaze", stop and tell Alvin — none of the steps below need it.
Console screens get redesigned now and then; if a label differs slightly, pick the closest match.

Repo: https://github.com/hmd7zkv6ks-blip/spices-thai-picker

## Part A — GitHub (do first)
1. Open the repo → **Pull requests** → PR "Spices Thai Kitchen group-order app" → **Merge pull request** → **Confirm merge**. (Pages deploys from `main`.)
2. **Make the repo public** (GitHub Pages is free only for public repos): repo → **Settings** → **General** → scroll to the bottom **Danger Zone** → **Change repository visibility** → **Change to public** → follow the confirmations.
   *Safe: the repo contains no secrets — Firebase web keys are public by design and the rules protect the data. Alvin decides this; skip and ask him if unsure.*
   *Don't want it public? Alternative: Cloudflare Pages or Netlify free tier can build a private repo — ask Claude for that variant.*
3. Repo → **Settings** → left sidebar **Pages** → under **Build and deployment** set **Source** to **GitHub Actions**. (Nothing else to click there.)
4. Leave this tab; come back in Part D after Firebase is ready.

## Part B — Firebase console (https://console.firebase.google.com, signed in with Alvin's Google account)
1. **Create a project** (or **Add project**) → name it `spices-thai-picker` → **Continue**.
   - If it offers *Gemini in Firebase*: turn **off** → **Continue**.
   - *Google Analytics*: toggle **off** → **Create project** → wait → **Continue**.
   - Write down the **Project ID** shown (looks like `spices-thai-picker-ab12c`). You can see it later under ⚙️ **Project settings → General → Project ID**.
2. **Turn on Anonymous sign-in:** left menu **Build → Authentication** (may sit under *Security*) → **Get started** → tab **Sign-in method** → **Anonymous** → toggle **Enable** → **Save**.
3. **Allow the GitHub site domain (safety step):** Authentication → tab **Settings** → **Authorized domains** → **Add domain** → `hmd7zkv6ks-blip.github.io` → **Add**.
4. **Create Firestore:** left menu **Build → Firestore Database** → **Create database**.
   - Database ID: leave `(default)`. Edition: **Standard**. 
   - Location: **nam5 (United States)** → **Next**.
   - Security rules: choose **Start in production mode** → **Create**. Wait until it opens on the **Data** tab.
5. **Paste the security rules:**
   - In another tab open https://github.com/hmd7zkv6ks-blip/spices-thai-picker/blob/main/firestore.rules → click the **Copy raw file** icon (top-right of the file box).
   - Back in Firestore → tab **Rules** → click inside the editor → **Ctrl/Cmd+A** → **Ctrl/Cmd+V** (replaces everything) → **Publish**. Confirm it says published with no red errors.
6. **Register the web app:** ⚙️ **Project settings** → **General** → scroll to **Your apps** → click the web icon **`</>`**.
   - App nickname: `spices-web`. **Do NOT** tick "Also set up Firebase Hosting". → **Register app**.
7. **Find the config values:** on the next screen (or later: **Your apps → spices-web → SDK setup and configuration → Config**) you'll see:
   ```
   const firebaseConfig = { apiKey: "…", authDomain: "…", projectId: "…", storageBucket: "…", messagingSenderId: "…", appId: "…" };
   ```
   Copy the exact values of **apiKey**, **projectId**, **appId** (and authDomain). Then **Continue to console**.
8. *(Recommended)* **Auto-delete old rooms:** Firestore Database → tab **Time-to-live (TTL)** (sometimes under **Indexes/More**) → **Create policy** for each of these **collection group** names with timestamp field `expiresAt`:
   `rooms`, `members`, `picks`, `events`, `reactions`, `notes`, `presence`, `hosts`, `private`. (If the page is slow or confusing, skip it — rooms still work; ask Claude about it later.)

## Part C — Give the values to GitHub
Repo → **Settings** → **Secrets and variables** → **Actions** → tab **Variables** → **New repository variable**. Add these (names must match exactly; paste the value **without quotes**):

| Name | Value |
|---|---|
| `VITE_FIREBASE_API_KEY` | the `apiKey` |
| `VITE_FIREBASE_PROJECT_ID` | the `projectId` |
| `VITE_FIREBASE_APP_ID` | the `appId` |
| `VITE_FIREBASE_AUTH_DOMAIN` | the `authDomain` (optional; defaults to `<projectId>.firebaseapp.com`) |

*(They are "Variables", not "Secrets" — these web keys are public by design.)*

## Part D — Publish and test
1. Repo → **Actions** tab → **Deploy to GitHub Pages** → **Run workflow** → branch `main` → **Run workflow**. Wait for green ✅ (~1–2 min). (It also runs automatically on every push to `main`.) A yellow "Demo mode" warning means a variable is missing — fix Part C and re-run.
2. The site URL is shown on the finished run under **deploy**, and in Settings → Pages: `https://hmd7zkv6ks-blip.github.io/spices-thai-picker/`
3. **Smoke test:** open that URL → there must be **no** yellow "DEMO MODE" bar → type a name → **Start a group order** → tap **Share link** → open that link in an **Incognito/Private window**, enter another name, add a dish → switch back: the pick appears in **Want to order (live)** within a couple of seconds.
4. Report back to Alvin: the site URL, and whether the smoke test passed.

## If something fails
- Yellow DEMO bar on the live site → Part C variable missing/misspelled → fix → re-run workflow.
- "Connection problem (permission-denied)" → rules not published (Part B step 5) or Anonymous sign-in not enabled (step 2).
- Workflow "Pages not enabled / 404 on deploy" → Part A step 3 (Source = GitHub Actions) or the repo is still private (step 2).
- Anything asking for a payment method → stop and message Alvin.

## Re-publishing the security rules (needed after the "permission-denied on Start a group order" fix)
Whenever `firestore.rules` changes on `main`, the Firebase console copy must be replaced — it does **not** update from GitHub by itself.
1. After the fix PR is merged, open https://github.com/hmd7zkv6ks-blip/spices-thai-picker/blob/main/firestore.rules → click the **Copy raw file** icon.
2. Firebase console → **Build → Firestore Database** → tab **Rules** → click inside the editor → **Ctrl/Cmd+A** → **Ctrl/Cmd+V** → **Publish**. Confirm there are no red error markers and a success message appears.
3. Wait ~1 minute, tell Claude "rules republished" — Claude then runs `tests/live-probe.mjs` against the live project to verify (no manual testing needed).
4. If a write is still denied, use **Rules → Rules playground**: Simulation type **create**, Location `/databases/(default)/documents/rooms/THAI-ABCDEFGH/private/host`, Authenticated **on** (provider *anonymous*), Data `{"key":"abc"}` → **Run**. It highlights the exact rule line that failed — send Claude a screenshot/the highlighted line.
