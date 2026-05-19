# Deploy frontend preview to Vercel

This project builds a **static HTML site** on GitHub Actions (PHP 8.3 + Node 20) and deploys it to Vercel. Vercel’s own build image cannot run this stack reliably.

## One-time setup

### 1. GitHub repository

Push this project to GitHub (`main` branch).

### 2. Vercel project

1. Sign in at [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub repo.
2. You can leave build settings as-is; GitHub Actions will deploy instead of Vercel’s builder.
3. After the first successful deploy, copy your production URL (e.g. `https://iline-it-statamic.vercel.app`).

### 3. Vercel tokens (for GitHub Actions)

1. Vercel → **Account Settings** → **Tokens** → create a token.
2. Vercel project → **Settings** → **General** → copy **Project ID**.
3. Vercel team/account → **Settings** → copy **Team ID** (this is `VERCEL_ORG_ID`).

### 4. GitHub secrets

Repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**:

| Secret | Value |
|--------|--------|
| `APP_KEY` | From local `.env` — only the value after `APP_KEY=` (e.g. `base64:…=`) |
| `APP_URL` | Your Vercel URL, e.g. `https://your-project.vercel.app` |
| `VERCEL_TOKEN` | Token from step 3 |
| `VERCEL_ORG_ID` | Team / account ID |
| `VERCEL_PROJECT_ID` | Project ID |

### 5. Push to deploy

```bash
git push origin main
```

Open **GitHub** → **Actions** → watch **Build and deploy to Vercel**. When it finishes, your Vercel URL shows the latest site.

## Client review workflow

1. Edit templates / CSS / JS locally.
2. Commit and push to `main`.
3. GitHub Actions builds and deploys (~3–5 min).
4. Client refreshes the same Vercel link.

## Preview locally

```bash
npm run build
rm -f public/hot
php please ssg:generate
php please ssg:serve
```

## Adding a new page

1. Create `content/collections/pages/your-slug.md` with the correct `template:`.
2. Add `entry: your-slug` to `content/trees/collections/pages.yaml`.
3. Push to `main`.

## Notes

- Statamic Control Panel is **not** on the live Vercel site (static export only).
- Do not run `npm run dev` before generating the static site; remove `public/hot` and use `npm run build`.
- `build.sh` is kept for reference; deployment uses GitHub Actions instead of Vercel’s PHP/Node environment.
