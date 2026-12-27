# TIMTIML — business website + personal CV

Anotida Manguwe's personal CV site. **Next.js + React + TypeScript** on **Vercel**. No database, no email service, no accounts.
Everything visitors see can be edited from **/admin** — no code.

## Business site

The home page now advertises TIMTIML's services: **website development, mobile app development, graphic design and IT help**, with a design showcase (your uploaded posters), a "how it works" section, featured software projects and a founder section. Your personal pages (About, CV, Projects, Journal, certificates) are all still there.

* **Request a quote** (`/request`): a short form with extra questions for each kind of service (design, website, app). The visitor chooses **WhatsApp** (your business number, or a second number if you add one), **email**, or **Copy** — their own WhatsApp / email app opens with everything written. There is no contact form, nothing is stored on the site, and no EmailJS/Formspree/servers to configure.
* **Contact page**: direct buttons for WhatsApp, a call, email and your social links.
* Change the business text, services (with bullet points and which quote-form questions they use), "how it works" steps, business email and WhatsApp numbers in `/admin → Website text` (tabs: Business home · Services · About me · Education & Skills · Projects · Contact).

## What's on the site

Home (profile picture, who I am, **what I offer**, latest updates) · About (bio, education, skills, interests, career) · Projects (live / in development / planned / exploring) · Journal (dated updates with pictures) · Gallery · Documents (certificates) · Contact · **CV** (built from the site and exportable as a PDF)

## Managing the site (no code)

Open **`your-site.vercel.app/admin`**, log in, and use the tabs:

**Website text** — edit every piece of text visitors read, then press **Save changes**:
* *Home*: the line above your name, tagline, intro, the "Who I am" cards
* *About*: biography, motto, how you work, interests, career direction
* *Education & Skills*: change **Level 2.1 → 2.2**, add a qualification, add or remove skills and skill groups
* *What I Offer*: the services you advertise (add, edit, reorder, delete)
* *Projects*: change a project's **Status** (In development → Live) and it moves to the right section automatically; edit descriptions, features and links; add new projects; untick "Include in my CV" to leave one out of the CV
* *Contact*: email, phone, WhatsApp number, GitHub, LinkedIn and other links (empty = hidden)

**Journal** — post an update: title, date, what happened, and as many pictures as you like. Edit or delete posts any time. They show on the Journal page (newest first) and the latest three show on the home page.

**Pictures & documents** — profile picture (replaces the "TIM timL" badge), gallery pictures with captions, and certificates / other documents (certificates also appear on the home page and in your CV).

**Keys & secrets** — a private notebook for API keys, secret keys, public keys, account IDs and website links:
* It asks for your password **again** before it opens, and re-locks itself after 15 minutes (or press **Lock now**).
* Everything is **encrypted before it is saved** (AES-256-GCM, key made from your password). Even though stored files have web addresses, the vault file is unreadable without your password. It is kept in a separate file from the public site data and is never shown on any public page.
* Values are hidden in the list (only the last 4 characters). Press **Reveal** or **Copy** when you need one.
* **Backup (JSON)** downloads everything as a file — keep that somewhere safe, and delete it after use.
* The vault is a place to *keep track* of keys. Keys the website itself needs (`ADMIN_SECRET`, the Blob token) must stay in Vercel → Environment Variables — never put those two in the vault.
* If you change `ADMIN_SECRET`, the old vault can no longer be opened. To avoid that, set `VAULT_KEY` (any long passphrase) once in Vercel and never change it.
* Use a long admin password (16+ characters): it is also what protects the vault. Keep banking details and card numbers out of it.

**App downloads** — publish your mobile app to the website automatically:
* Put an **App ID** (e.g. `tim-pos`) on a project in *Website text → Projects*. That project then shows a **Download the app** box: latest version, date, size, release notes, install steps, a SHA-256 checksum and earlier versions.
* Your app's GitHub Actions workflow uploads each successful build by itself — nothing is sent over WhatsApp by hand. Ready-made files and a step-by-step guide are in **`ci-templates/`** (`release.yml`, `publish-release.mjs`, `README.md`).
* Needs one extra Vercel variable, `RELEASE_TOKEN` (30+ random characters). It can only add a build to the website — nothing else. The newest 10 builds per app are kept; older files are deleted automatically.
* Your app can also check for updates by calling `/api/releases?app=tim-pos` (public, no login).
* This tab lists the published builds and lets you delete one.

### Your CV

There is nothing to upload. **/cv** is generated from the same content as the website, so whenever you edit the site, the CV is up to date. Press **Export as PDF** → in the print window choose **Save as PDF**. The CV includes: name and contact details, profile, education, technical skills, projects (the ones marked "Include in my CV"), certificates, interests and career objective.

## One-time setup (≈5 minutes)

1. **Vercel → your project → Storage → Create → Blob → Connect to this project.** (This is where your pictures and edits are saved.)
2. **Settings → Environment Variables:** add `ADMIN_SECRET` = a password of 8+ characters.
3. **Redeploy.** (Deployments → latest → ⋯ → Redeploy.) Environment changes only apply after a redeploy.
4. Visit `/admin`. The green box at the top says **Storage is connected**. If it is red it tells you exactly what is missing.

The storage key can have any prefix (`BLOB_READ_WRITE_TOKEN`, `TIM_READ_WRITE_TOKEN` …) — the site finds it.

## Local development

```bash
npm install
cp .env.example .env.local     # fill in ADMIN_SECRET (and the Blob token: `vercel env pull .env.local`)
npm run dev                    # http://localhost:3000
```

Node 20.9+ is required.

## Security

See **SECURITY.md** for what protects the site and a checklist for you. Highlights: login lockout that survives restarts, optional **two-factor login** (admin → Security tab), forged-request protection, upload content checks, security headers + Content-Security-Policy, an encrypted vault with a second password step, and weekly Dependabot updates.

## Good to know

* Public pages are rendered fresh on every visit, so a save, upload or delete in the admin shows on the very next refresh (no waiting for a cache).
* If the admin's top banner is **red**, it tells you what to fix. The most common cause is a Blob store created as **Private** — create a **Public** one (Vercel → Storage), connect it, and Redeploy. The site never overwrites your saved data when it can't read it.
* Starting text lives in `data/content.json`. Once you save from the admin, your edited version is used instead.
* Uploads are stored in Vercel Blob. Pictures are shrunk in your browser before uploading; documents can be up to 4 MB.
* Anything typed in the admin is shown as plain text (never as code), links must start with `https://`, and over-long text is trimmed.
* The admin password is checked on the server; after 8 wrong attempts it pauses for 10 minutes.
