# 🌶️ Spices Thai Picker

A group-order page for **Spices Thai Kitchen** (402 S 1st Ave, Arcadia · (626) 446-7703).
Host starts a room → sends **one link** → friends add a name and pick food → everyone's picks show up **live** →
host locks the order, copies one combined phone order, calls it in, then copies per-person totals for payback.
No accounts, no payment, no tracking. Nothing is ordered through the app.

## Deploy it & share your first room (≈10 minutes, free)

1. **Make a free Firebase project** — https://console.firebase.google.com → *Add project* (turn Google Analytics **off**).
2. **Turn on two things** in that project:
   - *Build → Authentication → Get started → Sign-in method → **Anonymous** → Enable* (friends never see a login; this just lets the rules know "who is who").
   - *Build → Firestore Database → Create database* (production mode, any US region).
3. **Paste your keys:** *Project settings (gear) → Your apps → Web (`</>`) → Register app* → copy the config into the
   clearly marked block in [`src/config.js`](src/config.js) (`apiKey`, `authDomain`, `projectId`, `appId`). Also put your project id in `.firebaserc`.
4. **Publish** (needs Node 20+):
   ```bash
   npm install
   npx firebase login
   npm run deploy        # builds, publishes the site AND the security rules (firestore.rules)
   ```
   You get a URL like `https://YOUR-PROJECT.web.app`.
5. **Auto-delete rooms** (optional but recommended): every room doc carries an `expiresAt` (7 days). In the console go to
   *Firestore → TTL* and add a TTL policy on field `expiresAt` for collection groups `rooms`, `members`, `picks`, `events`, `reactions`, `notes`, `presence`, `hosts`, `private`. Hosts can also
   delete a room instantly (Host tab → Danger zone).
6. **Start a room:** open your site, type your name, **Start a group order**. Tap **Share link** and send it to friends.
   Keep the address bar link with `&host=…` private — it is what makes you the host. (It's remembered on your device.)

**Cost:** $0 on Firebase's free Spark plan — a dinner order is a few hundred reads/writes against a 50,000/day free allowance.
**Without Firebase keys** the app runs in clearly-labelled **DEMO MODE** (works between browser tabs on one device only — it is *not* live sharing between phones).

## How privacy & security work
- Rooms are reachable only by their unguessable code (`THAI-` + 8 random characters). There is no room list, and the rules forbid listing rooms.
- Only a display name and food picks are stored. No phone/email, no analytics.
- `firestore.rules` enforce: you can only create/edit/delete **your own** picks; only the host can lock, set times, or remove other people's items; locked / past-deadline rooms reject pick writes.
- The host key lives in a secret document nobody can read; a device becomes host by proving it knows the key.
- Two people picking at once never overwrite each other: every pick is its own document.

## Editing the menu
All dishes, prices, descriptions and photo names are one array at the top of [`src/menu.js`](src/menu.js). Prices came from the restaurant's online menu (2026-12-16);
notes beside three items record where the 1-12-26 PDF differs. Photos live in `public/img/t` (thumbs) and `public/img/l` (big). Set `photo: 'file-stem'` on a dish to use one;
`null` shows an emoji card. Only real photos of that exact dish are used — never a different dish.

## Tests
```bash
npm run test:unit   # prices, tax, split rounding, grouping, copy formats
npm run test:e2e    # host + 2 friends in real browsers against the Firebase emulator (needs Java)
```
