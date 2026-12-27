# Security notes

## What protects this site

| Risk | Protection |
|---|---|
| Someone guesses the admin password | Failed attempts are counted **in storage** (not just memory). After 8 wrong guesses the login locks for 15 minutes — even from many different addresses. |
| Someone learns the password | Optional **two-factor login** (6-digit code from your phone). Switch it on in `/admin → Security`. |
| A stolen/left-open login | Logins last 24 hours. The **Keys & secrets vault** asks for the password (and code) again and re-locks after 15 minutes. |
| A malicious website tricks your browser into changing things (CSRF) | Cookies are `SameSite=Strict` + every change is checked to come from your own admin page. |
| Fake or dangerous uploads | Only pictures and office documents; the file's **real contents** must match its type (HTML/programs disguised as images or PDFs are refused). SVG is not allowed. |
| Script injection into pages | Everything you type in the admin is shown as plain text. Links must start with `https://`. Browsers also enforce a Content-Security-Policy. |
| Someone embeds/frames the site, sniffs files, downgrades to HTTP | `X-Frame-Options`, `frame-ancestors`, `nosniff`, HSTS and a strict Referrer/Permissions policy are sent with every page. |
| Stored secrets read from storage | The vault is **encrypted** (AES-256-GCM) with a key made from your password; it is never mixed with public site data. |
| Fake app builds being published | Only GitHub Actions with `RELEASE_TOKEN` can add a build, and only files inside your own storage's `portfolio/releases/` folder are accepted. |
| Spam / abuse of forms | There is no form that sends data to the site: quote requests open the visitor's own WhatsApp or email app, so there is nothing to spam or exploit. |
| Out-of-date tools with known holes | Dependabot opens weekly update pull requests (`.github/dependabot.yml`). |

## Your checklist (things only you can do)

1. **Admin password: 14+ characters** (set `ADMIN_SECRET` in Vercel). Don't reuse it anywhere.
2. **Switch on two-factor login** (`/admin → Security` shows the steps).
3. Turn on **two-step verification** for your **GitHub** and **Vercel** accounts.
4. In GitHub: protect the `main` branch (Settings → Branches), enable **secret scanning** and Dependabot alerts.
5. In Vercel → **Firewall**: add a rate-limit rule for `/api/*`. Know where **Attack Challenge Mode** is, in case of an attack.
6. Keep `.env` files out of Git (already ignored). If a key ever leaks, replace it at once: `ADMIN_SECRET`, `RELEASE_TOKEN`, the Blob key.
7. Merge Dependabot pull requests when the site still builds.

## If something looks wrong
* Changing `ADMIN_SECRET` logs out every session at once (use this if you suspect a stolen login). Set `VAULT_KEY` first if you use the vault, otherwise the vault can't be opened afterwards.
* Locked out of 2-factor? Delete `ADMIN_TOTP_SECRET` in Vercel and redeploy.
* The site looks broken after this update? The most likely cause is the Content-Security-Policy in `lib/security-headers.ts` — remove the `Content-Security-Policy` line and redeploy, then tell whoever maintains the site which resource was blocked (your browser's Console shows it).
