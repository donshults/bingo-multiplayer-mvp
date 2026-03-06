#!/bin/bash

# Multiplayer Bingo Setup Script

echo "🎰 Setting up Multiplayer Bingo Game..."

# Navigate to server directory
cd server

# Install dependencies
echo "📦 Installing server dependencies..."
npm install

# Initialize database
echo "🗄️ Initializing SQLite database..."
node -e "
const { initDatabase } = require('./db/database');
initDatabase()
  .then(() => console.log('✅ Database initialized!'))
  .catch(err => console.error('❌ Database init failed:', err));
"

echo ""
echo "✅ Setup complete!"
echo ""
echo "To start the game server:"
echo "  cd server"
echo "  npm start"
echo ""
echo "Then open http://localhost:3001 in your browser"
echo ""
echo "New games start every minute! 🎮"