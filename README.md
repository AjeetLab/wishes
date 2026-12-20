# Midnight Wishes

A responsive greeting maker for birthdays, anniversaries, weddings, friendship, family, festivals, milestones, and everyday encouragement. It is built with React, Vite, TypeScript, Tailwind CSS, Framer Motion, React Router, Lucide, QRCode, Three.js, and Firebase. It includes 24 occasions, ten editable designs, a live preview, personal and background image uploads, editable background/text colors, three synthesized soundtrack choices, an optional opening sound effect, a recipient reveal page, QR codes, WhatsApp sharing, and an in-browser demo mode.

Occasions include New Year, birthday, anniversary, wedding, engagement, Valentine’s Day, friendship, family, thank you, congratulations, graduation, new baby, baby shower, get well soon, housewarming, retirement, farewell, Christmas, Diwali, Eid, Holi, Mother’s Day, Father’s Day, and just because.

The site is installable as a Progressive Web App (PWA): use **Install app** in a supported browser, or the browser's **Add to Home Screen** option on iOS. The service worker caches the app shell and static assets for offline startup.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Without Firebase settings the editor saves wishes in this browser's local storage. This is useful for trying the sample flow, but local-mode links only work in that same browser. A real shareable wish requires Firebase configuration.

## Enable Firebase sharing

1. Create a Firebase project and register a **Web app**.
2. Enable **Authentication → Sign-in method → Anonymous**.
3. Create a Cloud Firestore database and a Storage bucket.
4. Copy the web app configuration into `.env.local` using the `VITE_FIREBASE_*` names from `.env.example`.
5. Publish `firestore.rules` in Firestore's Rules tab and `storage.rules` in Storage's Rules tab.
6. Restart Vite after changing environment variables.

The Firebase web configuration is a public client configuration, not an Admin credential. Never put service-account keys or Firebase Admin credentials in this project. Anonymous sign-in associates each wish with an owner UID; rules allow direct reads for recipient links, deny collection listing, allow owner-only updates, and deny deletes. Storage accepts only JPEG, PNG, or WebP uploads up to 2 MB under the authenticated owner's path. Validate your production Firebase rules in the Firebase Emulator before launch.

## Build and deploy

```bash
npm run build
npm run preview
```

Deploy the contents of `dist/` to any static host configured to serve `index.html` for SPA routes such as `/wish/:id`. For Firebase Hosting, use a rewrite to `/index.html`, then deploy the Firestore and Storage rules along with the site. Configure the six Firebase environment variables as build-time environment variables in your hosting provider. Do not commit `.env.local`.

## GitHub Pages

The repository includes `.github/workflows/deploy-pages.yml`. Pushes to `main` build the Vite app and publish it to GitHub Pages under `https://ajeetlab.github.io/wishes/`. Firebase variables can be stored as GitHub Actions secrets with the `VITE_FIREBASE_*` names shown in `.env.example`; the app also works in local-storage demo mode without them. The deployment workflow creates `404.html` as an SPA fallback for recipient routes such as `/wishes/wish/:id`.

## Demo

Visit `/wishes/wish/demo` on GitHub Pages (or `/wish/demo` on a root deployment) for a built-in friendship sample reveal. Choose an occasion from the home page or editor; the selected greeting, heading, description, and message are carried into the live preview and recipient reveal. The editor also has a “Preview a friend’s wish” action; the sample is local UI content and is never written to the production Firestore collection.

## Notes

- Music is synthesized in the browser (chimes, piano, or starlight tones) and only starts after the recipient explicitly opens the wish and presses Play. The optional opening sound effect only plays after the recipient clicks the reveal button.
- Three.js fireworks are loaded on demand, use a low-power WebGL renderer, and are disabled for reduced-motion preferences. CSS star and card effects remain as a lightweight fallback.
- Reduced-motion preferences are respected.
- Optional expiration is checked by the recipient page; configure Firestore TTL separately if you want expired documents automatically removed.
- The edit action is available on the creator's success screen. Firebase updates are protected by the anonymous owner UID and local-mode edits are confined to the same browser.
