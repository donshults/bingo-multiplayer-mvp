# Railway Deployment Guide for Bingo Multiplayer

## Prerequisites
- GitHub repository with the project code
- Railway account
- Railway CLI (optional) or web dashboard

## Step 1: Prepare GitHub Repository

```bash
cd /home/clawdbot/clawd/agents/commander-data/projects/bingo-multiplayer-mvp

# Initialize git repo
git init
git add .
git commit -m "Initial commit: Multiplayer Bingo MVP"

# Create GitHub repo (using gh CLI or manually)
# gh repo create bingo-multiplayer --public
# git remote add origin https://github.com/donshults/bingo-multiplayer.git
# git push -u origin main
```

## Step 2: Deploy to Railway

### Option A: Using Railway Dashboard

1. Go to https://railway.app/dashboard
2. Click "New Project"
3. Select "Deploy from GitHub repo"
4. Choose the bingo-multiplayer repository
5. Railway will auto-detect Node.js and configure

### Option B: Using Railway CLI

```bash
# Install Railway CLI if not already installed
# npm install -g @railway/cli

# Login to Railway
railway login

# Initialize new project
railway init

# Link to GitHub repo
railway link

# Deploy
railway up
```

## Step 3: Configure Environment

In Railway dashboard, go to your service settings and add:

```env
NODE_ENV=production
```

Railway automatically provides:
- PORT (don't override this)
- Database can be SQLite (file-based, included)

## Step 4: Custom Domain (Optional)

1. In Railway service settings, go to "Settings" → "Domains"
2. Click "Generate Domain" for a railway.app subdomain
3. Or add custom domain like "bingo.callteksupport.net"

## Step 5: Post-Deployment

The app will:
- Automatically initialize SQLite database on first run
- Start scheduling new games every minute
- Be accessible at your Railway domain

## Monitoring

- Check Railway dashboard for deployment logs
- Monitor "Deployments" tab for build status
- View "Logs" tab for runtime logs

## Quick Deploy Script

```bash
#!/bin/bash
# One-click deploy script

# Ensure we're in the right directory
cd /home/clawdbot/clawd/agents/commander-data/projects/bingo-multiplayer-mvp

# Initialize git if needed
if [ ! -d .git ]; then
    git init
    git add .
    git commit -m "Initial commit: Multiplayer Bingo MVP"
fi

# Deploy to Railway (requires CLI)
railway up

# Show deployment URL
railway open
```

## Important Notes

- SQLite database is stored in `server/db/bingo.db`
- Database persists between deployments (Railway volumes)
- WebSocket connections handled automatically
- No additional configuration needed for Socket.io

## Troubleshooting

If deployment fails:
1. Check Railway logs for build errors
2. Ensure all dependencies are in package.json
3. Verify PORT environment variable is not hardcoded
4. Check that static files path is correct

If WebSockets don't work:
- Railway supports WebSockets by default
- Ensure client connects to correct origin
- Check browser console for connection errors