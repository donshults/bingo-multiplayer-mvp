// Multiplayer Bingo Game Server
const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const cron = require('node-cron');
const path = require('path');

const GameManager = require('./game/GameManager');
const { initDatabase } = require('./db/database');
const gameHandlers = require('./sockets/gameHandlers');

// Initialize Express app
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "*", // Allow all origins in production
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client')));

// Initialize game manager
const gameManager = new GameManager(io);

// API Routes
app.get('/api/stats', async (req, res) => {
  const stats = await gameManager.getGameStats();
  res.json(stats);
});

app.get('/api/player/:username/stats', async (req, res) => {
  const stats = await gameManager.getPlayerStats(req.params.username);
  res.json(stats);
});

app.get('/api/games/active', async (req, res) => {
  const activeGames = await gameManager.getActiveGames();
  res.json({ count: activeGames.length, games: activeGames });
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('New player connected:', socket.id);
  
  // Register game event handlers
  gameHandlers(socket, gameManager);
  
  socket.on('disconnect', () => {
    console.log('Player disconnected:', socket.id);
    gameManager.handlePlayerDisconnect(socket.id);
  });
});

// Schedule new games every minute
cron.schedule('* * * * *', () => {
  console.log('Starting new bingo game...');
  gameManager.startNewGame();
});

// Initialize database and start server
const PORT = process.env.PORT || 3001;

// Serve static files from client directory
app.use(express.static(path.join(__dirname, '../client')));

async function startServer() {
  try {
    await initDatabase();
    console.log('Database initialized');
    
    httpServer.listen(PORT, () => {
      console.log(`Bingo server running on port ${PORT}`);
      console.log('New games start every minute!');
      
      // Start first game immediately
      gameManager.startNewGame();
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();