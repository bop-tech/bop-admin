# bop-admin

Internal console for the BoP team (`admin.bop.global`): a pre-sign-up dashboard, a searchable sign-up list with CSV export, and editor management. Next.js (App Router, Cache Components), Supabase, Tailwind.

```bash
npm run dev     # http://localhost:3001
npm run build && npm start
```

## Access
- **Sign in with Google**, `@bop.global` accounts only, through Supabase Auth. Checked on the server in `src/app/auth/callback/route.ts` and again on every request. Staff sign in again after 5 days.
- **Viewer:** anyone at `@bop.global`. **Editor:** listed in the `admin_editors` table. Editors can edit and delete sign-ups and manage editors on the Team page.
- Every page, server action and route checks access through `src/lib/dal.ts`. The tables can't be read with the public key; only the servers (secret key) can.

## Setup
1. Supabase → SQL Editor: run the files in `supabase/migrations/`, oldest first. These tables are shared with bop-web.
2. `.env.local`: see `.env.example`.
3. Google Cloud → OAuth client (Web application): redirect URI `https://kwcmhptvyhvsiclmhuzf.supabase.co/auth/v1/callback`. Put its client ID and secret in Supabase → Authentication → Sign In / Providers → Google.
4. Supabase → Authentication → URL Configuration → Redirect URLs: `http://localhost:3001/auth/callback` and `https://admin.bop.global/auth/callback`.
5. Vercel: set the same environment variables, then add the domain `admin.bop.global`. In Cloudflare, add the CNAME record Vercel shows, as **DNS only** (grey cloud).

## Notes
- `src/lib/presignup-options.ts` mirrors bop-web's `src/lib/presignup.ts`. Keep them in sync if the form's choices change.
- Days on the dashboard are counted in Seoul time (`Asia/Seoul`).
