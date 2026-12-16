# 🌶️ Spices Thai Picker

A group-order page for **Spices Thai Kitchen** (402 S 1st Ave, Arcadia · (626) 446-7703).
Host starts a room → sends **one link** → friends add a name and pick food → everyone's picks show up **live** →
host locks the order, copies one combined phone order, calls it in, then copies per-person totals for payback.
No accounts, no payment, no tracking. Nothing is ordered through the app.

## Deploy it & share your first room (free, no terminal)
The site is published by **GitHub Pages** from this repo (`.github/workflows/pages.yml`); **Firebase** is used only for the live data (Firestore + anonymous sign-in).
The exact click-by-click steps — GitHub settings, creating the Firebase project, enabling Anonymous auth, creating Firestore, pasting the security rules,
registering the web app and adding the three config variables — are in **[docs/MUSE-CHECKLIST.md](docs/MUSE-CHECKLIST.md)**.

Summary: merge to `main` → Settings → Pages → Source: *GitHub Actions* → create the Firebase project (Anonymous auth + Firestore + paste `firestore.rules`) →
add repo Variables `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` → run the *Deploy to GitHub Pages* workflow → open
`https://<your-github-name>.github.io/spices-thai-picker/`, type your name, **Start a group order**, tap **Share link**.

Notes: GitHub Pages is free only for **public** repos (no secrets live in the repo). Cost: $0 (Firebase Spark plan, no card). Old rooms auto-delete with the optional TTL policy.
**Without Firebase variables** the build runs in clearly-labelled **DEMO MODE** (tabs on one device only — not live sharing between phones).
Optional terminal path (Firebase Hosting) still works: edit `src/config.js`, `.firebaserc`, then `npm run deploy`.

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
