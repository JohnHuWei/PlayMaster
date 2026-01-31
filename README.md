<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1AKxGGE4oItdL2PTNQ2SIODg6Rbl7wV6Z

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   ```bash
   npm install
   ```
2. Set environment variables in `.env.local`:
   ```bash
   # Required: Gemini API Key
   GEMINI_API_KEY=your-gemini-api-key-here
   
   # Required for multiplayer: Supabase credentials
   VITE_SUPABASE_URL=https://xxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key-here
   ```
   
   > 📖 **Multiplayer Setup**: See [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for detailed Supabase configuration instructions.
3. Run the app:
   ```bash
   npm run dev
   ```

## Deploy to Vercel

### Quick Deploy (5 minutes)
See [QUICK_DEPLOY.md](./QUICK_DEPLOY.md) for a quick start guide.

### Detailed Guide
See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete deployment instructions.

**Key Steps:**
1. Push your code to GitHub/GitLab/Bitbucket
2. Set up Supabase database (see [SUPABASE_SETUP.md](./SUPABASE_SETUP.md))
3. Import project in [Vercel Dashboard](https://vercel.com)
4. Add environment variables:
   - `GEMINI_API_KEY`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy! 🚀
