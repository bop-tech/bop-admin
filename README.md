# bop-admin

Internal console for the BoP team (`admin.bop.global`): a pre-sign-up dashboard, a searchable sign-up list with CSV export, and editor management. Next.js (App Router, Cache Components), Firebase Admin, Tailwind.

```bash
npm run dev     # http://localhost:3001
npm run build && npm start
```

## Access
- **Sign in with Google**, `@bop.global` accounts only. This is checked on the server (`src/app/actions/auth.ts`), which then sets an httpOnly session cookie that lasts 5 days.
- **Viewer:** anyone at `@bop.global`. **Editor:** listed in the Firestore collection `adminUsers` (document ID = email, `role: "editor"`). Editors can edit and delete sign-ups and manage editors on the Team page.
- Every page, server action and route checks access through `src/lib/dal.ts`. Firestore security rules deny all browser access; only the server (Admin SDK) reads data.

## Setup
1. `.env.local`: same values as bop-web (see `.env.example`), including `FIREBASE_DATABASE_ID=default`.
2. Firebase console → Authentication → **Google** sign-in enabled, and **Settings → Authorized domains** includes `admin.bop.global`.
3. Vercel: set the same four environment variables, then add the domain `admin.bop.global`. In Cloudflare, add the CNAME record Vercel shows, as **DNS only** (grey cloud).

## Notes
- `src/lib/presignup-options.ts` mirrors bop-web's `src/lib/presignup.ts`. Keep them in sync if the form's choices change.
- Days on the dashboard are counted in Seoul time (`Asia/Seoul`).
