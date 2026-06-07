# Vercel Deployment Checklist

## Pre-Deployment

- [ ] Supabase project is set up with tables and edge functions
- [ ] `.env.local` file contains valid `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- [ ] Local testing: `npm run dev` works and app loads
- [ ] Can upload a test CSV and analyze it locally
- [ ] Build succeeds: `npm run build` (no errors)
- [ ] TypeScript check passes: `npm run typecheck`

## GitHub Setup

- [ ] Repository created on GitHub (public or private)
- [ ] All code pushed to main branch
- [ ] `.env.local` is in `.gitignore` (never commit secrets!)
- [ ] Repository URL noted: `https://github.com/username/repo-name`

## Vercel Deployment

- [ ] Sign in to [vercel.com](https://vercel.com) with GitHub account
- [ ] Click "Add New" → "Project"
- [ ] Select repository from the list
- [ ] Click "Import"

### Critical: Environment Variables

⚠️ **DO THIS BEFORE CLICKING DEPLOY** ⚠️

1. In the import screen, look for "Environment Variables" section
2. Add two variables:
   - **Name**: `VITE_SUPABASE_URL`
     **Value**: (Your Supabase URL)
   - **Name**: `VITE_SUPABASE_ANON_KEY`
     **Value**: (Your Supabase Anon Key)
3. Select all three checkboxes for each variable (Production, Preview, Development)
4. Click "Add"

If you missed this step, you can add them after in:
**Vercel Dashboard** → **Settings** → **Environment Variables**

## Post-Deployment

- [ ] Deployment completes successfully (green checkmark)
- [ ] Visit deployment URL (e.g., `your-project.vercel.app`)
- [ ] Dashboard page loads (no blank screen)
- [ ] Can click "Upload Dataset" button
- [ ] Can select a CSV file
- [ ] Upload completes successfully
- [ ] Dataset appears in dashboard

## If Deployment Fails

### Blank Page

1. Open DevTools (F12) → Console tab
2. Check for error messages about missing Supabase credentials
3. Verify environment variables are set in Vercel Settings
4. Hard refresh page (Ctrl+Shift+R or Cmd+Shift+R)

### Build Error

1. Go to Vercel Dashboard → Deployments
2. Click on the failed deployment
3. Click "View Build Logs"
4. Look for error messages
5. Common issues:
   - Missing `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY`
   - Dependencies not installed
   - TypeScript errors

### API Calls Failing

1. Check browser Network tab (F12 → Network)
2. Look for failed requests to `/functions/v1/`
3. Verify Supabase edge functions are deployed
4. Confirm API keys are valid

## Making Changes

After deployment, to make changes:

1. Edit files locally
2. Test with `npm run dev`
3. Commit and push to GitHub: `git push origin main`
4. Vercel automatically redeploys
5. Check deployment status at vercel.com

## Environment Variables Reference

Get these from Supabase:

1. Go to [supabase.com](https://supabase.com)
2. Open your project
3. Click "Settings" → "API"
4. Copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **Anon public key** → `VITE_SUPABASE_ANON_KEY`

⚠️ Never share or commit these values!

## Questions?

- Check full README.md for detailed documentation
- Review browser console errors (F12 → Console)
- Check Vercel build logs for deployment errors
- Verify Supabase edge functions are working (test in Supabase dashboard)
