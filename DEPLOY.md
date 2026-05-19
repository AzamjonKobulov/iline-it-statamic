# Deploy frontend preview to Vercel

This project exports a **static HTML site** for client previews. Each git push to your connected branch triggers a new Vercel deployment.

## One-time setup

1. Push this repo to **GitHub** (not from OneDrive sync alone — use a real git remote).

2. Sign in at [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub repo.

3. Vercel should detect `vercel.json` automatically:
   - **Build command:** `./build.sh`
   - **Output directory:** `storage/app/static`

4. Add an environment variable in Vercel → **Settings → Environment Variables**:
   - **Key:** `APP_KEY` (not `API_KEY`)
   - **Value:** copy only the part after `=` from your local `.env` (e.g. `base64:…=` including the trailing `=`)

5. Deploy. After the first deploy, optionally set `APP_URL` to your Vercel URL (e.g. `https://your-project.vercel.app`). The build script also sets this from `VERCEL_URL` automatically.

## Client review workflow

1. Edit templates/CSS/JS locally.
2. Commit and push to GitHub (`main` or your preview branch).
3. Vercel rebuilds in ~2–5 minutes and updates the live URL.
4. Send the client the same Vercel link each time — they always see the latest deploy.

## Preview locally before pushing

```bash
npm run build
rm -f public/hot
php please ssg:generate
php please ssg:serve
```

Open the URL shown in the terminal (usually `http://127.0.0.1:8000`).

## Notes

- The **Statamic Control Panel** is not available on the Vercel site (static export only).
- Do not run `npm run dev` before deploying; the build removes `public/hot` and uses production assets.
- Content changes in `content/` are included on the next deploy after you push.

### Adding a new page later

1. Create `content/collections/pages/your-slug.md` with `template:` set to your Antlers view name.
2. Add `entry: your-slug` to `content/trees/collections/pages.yaml`.
3. Push to GitHub — Vercel rebuilds with the new HTML file.
