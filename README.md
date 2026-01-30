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
2. Set the `GEMINI_API_KEY` in `.env.local` to your Gemini API key:
   ```bash
   echo "GEMINI_API_KEY=your-api-key-here" > .env.local
   ```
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
2. Import project in [Vercel Dashboard](https://vercel.com)
3. Add environment variable: `GEMINI_API_KEY`
4. Deploy! 🚀
