# Vercel Environment Variables Setup - Visual Guide

## Where to Find Your Credentials

### Step 1: Get Supabase Credentials

1. Go to [supabase.com](https://supabase.com)
2. Sign in and open your project
3. Click **Settings** (gear icon in sidebar)
4. Click **API** tab
5. You'll see:
   ```
   Project URL: https://your-project-id.supabase.co
   Anon public key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ```
6. Copy these values (they're different for each project)

### Step 2: Add to Vercel

#### Option A: During Project Import (Recommended)

1. In Vercel import screen, before clicking "Deploy"
2. Look for **"Environment Variables"** section
3. Add these two variables:

| Key | Value |
|-----|-------|
| `VITE_SUPABASE_URL` | `https://your-project-id.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | (Paste your Anon Key) |

4. For each variable, check all three:
   - ☑️ Production
   - ☑️ Preview  
   - ☑️ Development

5. Click **"Deploy"**

#### Option B: After Deployment

If you forgot to add variables:

1. Go to [vercel.com/dashboard](https://vercel.com/dashboard)
2. Click your project name
3. Go to **Settings** tab
4. In sidebar, click **Environment Variables**
5. Add the same two variables (same process as Option A)
6. Click **"Save"**
7. Redeploy: Go to Deployments → Latest → Click "..." → "Redeploy"

## Verification

After deployment:

1. Visit your Vercel deployment URL
2. Open DevTools (F12) → Console tab
3. You should **NOT** see warnings about missing env vars
4. Dashboard should load with no errors
5. Try uploading a test CSV file

## If Something Goes Wrong

### Blank Page
- Check console for errors (F12 → Console)
- Verify variables in Vercel Settings → Environment Variables
- Hard refresh (Ctrl+Shift+R)

### Variables Not Working
- Verify exact spelling: `VITE_SUPABASE_URL` (not `SUPABASE_URL`)
- Verify all three environment checkboxes are checked
- Wait 1-2 minutes for deployment to update
- Redeploy the project

### Getting Correct Values

**VITE_SUPABASE_URL format**:
- Should start with: `https://`
- Ends with: `.supabase.co`
- Example: `https://abc123def456.supabase.co`
- Location: Supabase Dashboard → Settings → API → Project URL

**VITE_SUPABASE_ANON_KEY format**:
- Long string starting with: `eyJ`
- Usually ~150+ characters
- Example: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOi...`
- Location: Supabase Dashboard → Settings → API → Anon public key

## Safety Notes

⚠️ **IMPORTANT**: 
- The Anon Key is meant to be public (for browser use)
- Never commit `.env` files with real credentials
- Always use `.env.local` for local development
- Vercel's environment variables are encrypted

✅ **Safe to Share**:
- Your Vercel project URL (it's public anyway)
- The project name

❌ **Never Share**:
- Your Supabase Service Role Key
- Database passwords
- Real `.env` files with credentials

## Double-Check Checklist

Before clicking Deploy:

- [ ] Have both env var names spelled correctly
- [ ] Have both values from Supabase (not empty)
- [ ] All three environment checkboxes (Prod/Preview/Dev) are checked
- [ ] Can see both variables in the form before clicking Add
- [ ] Clicked Save/Add button (don't skip this!)

## Example Screenshot Reference

When adding environment variables in Vercel, you should see:

```
Environment Variables
[VITE_SUPABASE_URL] [https://your-project.supabase.co]
  ☑ Production  ☑ Preview  ☑ Development

[VITE_SUPABASE_ANON_KEY] [eyJhbGciOiJIUzI...truncated...]
  ☑ Production  ☑ Preview  ☑ Development

[+ Add] [Save]
```

After clicking Add/Save, redeploy the project to apply the variables.

## Need Help?

1. Check the full `DEPLOYMENT.md` file
2. Review `README.md` for troubleshooting section
3. Check Vercel build logs (Deployments → failed build → View Logs)
4. Verify Supabase edge functions are deployed
