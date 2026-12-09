# Deployment & Supabase Configuration Guide

## 1. Project & Build Setup

- **Framework:** Zero-build static frontend (`index.html`, `styles.css`, `src/*.js`, `assets/items/*.jpg`)
- **Build Command (Render & Vercel):** `node scripts/build-config.mjs` (generates gitignored `src/config.js` from environment variables)
- **Publish / Output Directory:** `.` (repository root)

## 2. Required Environment Variables (Render & Vercel)

Set these in your hosting dashboard (**Render → Static Site → Environment** and **Vercel → Project Settings → Environment Variables**):

- `SUPABASE_URL` — your Supabase Project URL
- `SUPABASE_ANON_KEY` — your Supabase Publishable/Anon key

> Never place `SUPABASE_SERVICE_ROLE_KEY` in frontend files or commit `.env` / `src/config.js`.

## 3. Render Static Site Setup

- **Service Type:** Static Site (or Blueprint using `render.yaml`)
- **Repository:** `https://github.com/gangabojja03-cmd/Lost-and-found-detective` (`main` branch)
- **Build Command:** `node scripts/build-config.mjs`
- **Publish Directory:** `.`
- **Environment Variables:** `SUPABASE_URL`, `SUPABASE_ANON_KEY`

## 4. Vercel Setup

- **Project:** `lost-and-found-detective` (`prj_RKUsZ7NSNfKI2BLSGtxZRu4QGp5C`)
- **Live Vercel URL:** `https://lost-and-found-detective-three.vercel.app`
- **Build Command & Output:** Configured in `vercel.json` (`node scripts/build-config.mjs`, output `.`)

## 5. Supabase Authentication Providers (`cemwhurdzbgmrxpxwtsx`)

Open **Supabase Dashboard → Project `cemwhurdzbgmrxpxwtsx` → Authentication → Providers**:

1. **Google OAuth**
   - Enable **Google**, supply Google Cloud **Client ID** and **Client Secret**.
   - Add Authorized Redirect URI in Google Cloud Console:
     `https://cemwhurdzbgmrxpxwtsx.supabase.co/auth/v1/callback`

2. **Phone Number OTP**
   - Enable **Phone** and configure your SMS provider (e.g., Twilio Account SID, Auth Token, and Messaging Service SID / Sender Number).

## 6. Supabase Authentication URL Configuration

Open **Supabase Dashboard → Project `cemwhurdzbgmrxpxwtsx` → Authentication → URL Configuration**:

- **Site URL:** `https://<your-render-service>.onrender.com` (once Render assigns your URL)
- **Additional Redirect URLs (keep both Render & Vercel working):**
  - `https://<your-render-service>.onrender.com`
  - `https://<your-render-service>.onrender.com/**`
  - `https://lost-and-found-detective-three.vercel.app`
  - `https://lost-and-found-detective-three.vercel.app/**`
  - `https://lost-and-found-detective-nikitha-s-team.vercel.app/**`
  - `https://lost-and-found-detective-git-main-nikitha-s-team.vercel.app/**`
  - `http://127.0.0.1:4173`
  - `http://localhost:4173`
