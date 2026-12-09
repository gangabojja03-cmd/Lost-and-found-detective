# Deployment & Supabase Configuration Guide

## 1. Live Production & Project Details

- **Vercel Project:** `lost-and-found-detective` (`prj_RKUsZ7NSNfKI2BLSGtxZRu4QGp5C`)
- **Live Vercel Production URL:** `https://lost-and-found-detective-three.vercel.app`
- **Supabase Project:** `cemwhurdzbgmrxpxwtsx` (`https://cemwhurdzbgmrxpxwtsx.supabase.co`)

## 2. Required Vercel Environment Variables

Add these in **Vercel Dashboard → Project `lost-and-found-detective` → Settings → Environment Variables** (for **Production** and **Preview**):

- `SUPABASE_URL` — your Supabase Project URL
- `SUPABASE_ANON_KEY` — your Supabase Publishable/Anon key

> Never place `SUPABASE_SERVICE_ROLE_KEY` in frontend files or commit `.env` / `src/config.js`.
> At deploy time, `vercel.json` generates `src/config.js` from `SUPABASE_URL` and `SUPABASE_ANON_KEY` without storing secrets in Git.

## 3. Supabase Authentication Providers

Open **Supabase Dashboard → Project `cemwhurdzbgmrxpxwtsx` → Authentication → Providers**:

1. **Google OAuth**
   - Enable **Google**.
   - Supply your Google Cloud **Client ID** and **Client Secret**.
   - Add this Authorized Redirect URI in Google Cloud Console:
     `https://cemwhurdzbgmrxpxwtsx.supabase.co/auth/v1/callback`

2. **Phone Number OTP**
   - Enable **Phone**.
   - Configure your SMS provider (e.g., Twilio Account SID, Auth Token, and Messaging Service SID / Sender Number).

## 4. Supabase Authentication URL Configuration

Open **Supabase Dashboard → Project `cemwhurdzbgmrxpxwtsx` → Authentication → URL Configuration**:

- **Site URL:**
  - `https://lost-and-found-detective-three.vercel.app`
- **Redirect URLs:**
  - `https://lost-and-found-detective-three.vercel.app`
  - `https://lost-and-found-detective-three.vercel.app/**`
  - `https://lost-and-found-detective-nikitha-s-team.vercel.app/**`
  - `https://lost-and-found-detective-git-main-nikitha-s-team.vercel.app/**`
  - `http://127.0.0.1:4173`
  - `http://localhost:4173`
