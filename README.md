# DataLens - AI Data Analyst

An intelligent data analysis platform that automatically processes CSV files, generates visualizations, and uncovers insights using edge functions and AI analysis.

## Features

- **Drag-and-Drop Upload**: Upload CSV files with instant preview
- **Automatic Analysis**: Column type detection, statistical calculations, and chart generation
- **AI Insights**: Pattern detection, anomalies, trend analysis, and data quality recommendations
- **Rich Visualizations**: Bar charts, line charts, pie charts, scatter plots, area charts, and histograms
- **Data Preview**: Browse tabular data with column type information
- **Responsive Design**: Beautiful, modern UI with smooth animations

## Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Recharts
- **Backend**: Supabase (PostgreSQL, Edge Functions)
- **Build**: Vite
- **Deployment**: Vercel

## Getting Started

### Local Development

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env.local` file with your Supabase credentials:
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:5173](http://localhost:5173) in your browser

## Deployment on Vercel via GitHub

### Step 1: Push to GitHub

1. Create a new GitHub repository
2. Push your code:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: DataLens AI Data Analyst"
   git branch -M main
   git remote add origin https://github.com/your-username/your-repo.git
   git push -u origin main
   ```

### Step 2: Connect to Vercel

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub
2. Click "Add New" → "Project"
3. Select your repository from the list
4. Click "Import"

### Step 3: Configure Environment Variables

**CRITICAL**: Before deploying, add your Supabase credentials to Vercel:

1. In the Vercel project settings, go to **Settings** → **Environment Variables**
2. Add the following variables:
   - Key: `VITE_SUPABASE_URL`
     Value: `https://your-project.supabase.co`
   - Key: `VITE_SUPABASE_ANON_KEY`
     Value: `your-anon-key-here`

3. Make sure both variables are available for "Production", "Preview", and "Development" environments

4. Click "Save"

### Step 4: Deploy

1. Click "Deploy"
2. Vercel will build and deploy your application
3. Wait for the deployment to complete
4. Your app will be live at `your-project.vercel.app`

### Step 5: Verify Deployment

1. Open your Vercel deployment URL
2. The Dashboard page should load
3. Try uploading a test CSV file to verify everything works

## Environment Variables Reference

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_SUPABASE_URL` | Your Supabase project URL | `https://abc123.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Public Supabase API key | `eyJhbGciOi...` |

## File Structure

```
src/
├── components/          # Reusable UI components
│   ├── Sidebar.tsx      # Navigation sidebar
│   ├── Header.tsx       # Page header
│   ├── ChartRenderer.tsx # Chart visualization component
│   └── InsightCard.tsx  # Insight display card
├── pages/              # Page components
│   ├── Dashboard.tsx    # Main dashboard view
│   ├── Upload.tsx       # File upload page
│   └── DatasetDetail.tsx # Dataset analysis view
├── lib/                # Utilities and hooks
│   ├── supabase.ts     # Supabase client initialization
│   ├── types.ts        # TypeScript type definitions
│   └── hooks.ts        # React hooks for data fetching
├── App.tsx             # Main app component with routing
└── index.css           # Global styles and Tailwind setup

supabase/
├── functions/          # Edge functions
│   ├── process-dataset/    # CSV parsing and chart generation
│   └── generate-insights/  # Deep analysis and insight generation
└── migrations/         # Database schema migrations
```

## API Endpoints (Edge Functions)

### `process-dataset`
Analyzes a newly uploaded dataset:
- Detects column types
- Computes statistics
- Generates initial charts
- Creates basic insights

**Request**: `POST /functions/v1/process-dataset`
```json
{ "datasetId": "uuid" }
```

### `generate-insights`
Performs deeper analysis on a dataset:
- Correlation analysis between numeric columns
- Time series trend detection
- Data quality checks
- Advanced pattern detection

**Request**: `POST /functions/v1/generate-insights`
```json
{ "datasetId": "uuid" }
```

## Database Schema

### Tables
- **datasets**: Uploaded files and metadata
- **analyses**: Analysis runs and results
- **charts**: Chart configurations
- **insights**: AI-generated insights

All tables have Row-Level Security (RLS) enabled for data protection.

## Troubleshooting

### Blank Page on Vercel

If you see a blank page after deployment:
1. Check browser console for errors (F12 → Console)
2. Verify environment variables are set in Vercel dashboard
3. Clear browser cache and hard refresh (Ctrl+Shift+R or Cmd+Shift+R)
4. Check Vercel build logs for compilation errors

### API Calls Failing

If data upload or analysis is not working:
1. Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are correct
2. Check that edge functions are deployed in Supabase
3. Open browser DevTools → Network tab to inspect API requests
4. Check Supabase edge function logs for errors

### CSV Upload Issues

Supported formats:
- **Files**: CSV only (`.csv` extension)
- **Encoding**: UTF-8
- **Delimiter**: Comma (`,`)
- **Max Size**: No hard limit (limited by browser/server)
- **Rows**: Minimum 2 (header + 1 data row)

## Development

### Build for production
```bash
npm run build
```

### Run type checker
```bash
npm run typecheck
```

### Run ESLint
```bash
npm run lint
```

## License

MIT

## Support

For issues or questions, please create a GitHub issue in the repository.
