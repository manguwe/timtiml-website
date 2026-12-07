# Automatic app publishing — step by step

Result: every time your app builds successfully on GitHub, the new version appears on your website
(**Projects → your project → "Download the app"**), with the version, date, size and release notes.

## One-time setup

### A. On the website (Vercel)
1. Vercel → your website project → **Settings → Environment Variables** → add `RELEASE_TOKEN`
   = a long random string (30+ characters; mix letters and numbers). Save it somewhere — you need it in step B.
2. **Redeploy** the website (Deployments → latest → ⋯ → Redeploy).
3. Open `/admin` → **Website text → Projects** → open your point-of-sale project → set **App ID for downloads** to `tim-pos`
   (any lowercase name works — it just has to match `APP_ID` in the workflow) → **Save changes**.
4. Open `/admin` → **App downloads**: it should say "Publishing is switched on".

### B. In your APP repo on GitHub
1. Go to the repo → **Settings → Secrets and variables → Actions → New repository secret** and add three secrets:
   | Name | Value |
   |---|---|
   | `SITE_URL` | your website address, e.g. `https://timtiml-website.vercel.app` (no trailing slash) |
   | `RELEASE_TOKEN` | the same string you put in Vercel |
   | `BLOB_READ_WRITE_TOKEN` | your Blob key: Vercel → Storage → your Blob store → **.env.local** tab → copy the value of the `…_READ_WRITE_TOKEN` line |
2. Copy `publish-release.mjs` into your app repo as `scripts/publish-release.mjs`.
3. Copy `release.yml` into your app repo as `.github/workflows/release.yml`.
4. Edit the **"Build the app"** step in `release.yml` so it builds your app into an `.apk` (examples are in the file).
5. Commit and push to `main`. Watch the **Actions** tab: a green tick means the app is on your website.

## After that
You do nothing. Each push that builds successfully publishes a new version; the website keeps the newest 10 and removes older files.

## Good to know
* **Unzipping isn't needed.** The workflow uploads the `.apk` file itself. (GitHub only zips things when you download an "artifact" by hand.) If your pipeline outputs a zip, the template shows where to add one `unzip` line.
* **Signing:** phones only install *signed* APKs. Add your signing keystore to your build (as GitHub secrets) — the build tool for your app explains how.
* **iPhone:** iPhones can't install apps from a website. Use TestFlight for iOS.
* **Security:** `RELEASE_TOKEN` can only add a build to the website — nothing else. It must not be shared. `BLOB_READ_WRITE_TOKEN` is the key to your file storage: keep the app repo private, and never print it in logs.
* **Update checks inside the app:** your app can ask `https://YOUR-SITE/api/releases?app=tim-pos` for the newest version (`latest.version`, `latest.url`, `latest.notes`) and offer an "Update available" button — no login needed.
