const BingoCard = require('./BingoCard');
const NumberCaller = require('./NumberCaller');
const { playerDB, gameDB, gamePlayerDB, dbHelpers } = require('../db/database');

class GameManager {
  constructor(io) {
    this.io = io;
    this.games = new Map(); // gameId -> game state
    this.players = new Map(); // socketId -> player info
    this.activeGame = null;
  }

  async startNewGame() {
    try {
      // Create new game in database
      const { id: gameId } = await gameDB.create();
      
      // Initialize game state
      const game = {
        id: gameId,
        status: 'waiting',
        players: new Map(), // playerId -> player info
        numberCaller: new NumberCaller(),
        startTime: Date.now(),
        joinDeadline: Date.now() + 30000, // 30 seconds to join
        calledNumbers: [],
        winner: null
      };
      
      this.games.set(gameId, game);
      this.activeGame = gameId;
      
      // Broadcast new game starting
      this.io.emit('newGameStarting', {
        gameId,
        joinDeadline: game.joinDeadline,
        countdown: 30
      });
      
      // Start countdown
      this.startJoinCountdown(gameId);
      
      console.log(`New game ${gameId} created, waiting for players...`);
    } catch (error) {
      console.error('Error starting new game:', error);
    }
  }

  startJoinCountdown(gameId) {
    const game = this.games.get(gameId);
    if (!game) return;
    
    const countdown = setInterval(() => {
      const timeLeft = Math.max(0, Math.floor((game.joinDeadline - Date.now()) / 1000));
      
      this.io.emit('joinCountdown', { gameId, timeLeft });
      
      if (timeLeft === 0) {
        clearInterval(countdown);
        this.startGame(gameId);
      }
    }, 1000);
  }

  async startGame(gameId) {
    const game = this.games.get(gameId);
    if (!game || game.players.size === 0) {
      console.log(`Game ${gameId} cancelled - no players`);
      await gameDB.updateStatus(gameId, 'completed');
      this.games.delete(gameId);
      return;
    }
    
    game.status = 'active';
    await gameDB.updateStatus(gameId, 'active');
    
    // Notify all players game is starting
    this.io.to(`game-${gameId}`).emit('gameStarted', {
      gameId,
      playerCount: game.players.size
    });
    
    // Start calling numbers
    this.startCallingNumbers(gameId);
  }

  async startCallingNumbers(gameId) {
    const game = this.games.get(gameId);
    if (!game) return;
    
    const callInterval = setInterval(async () => {
      if (game.status !== 'active') {
        clearInterval(callInterval);
        return;
      }
      
      const number = game.numberCaller.callNext();
      if (!number) {
        // All numbers called, end game as draw
        clearInterval(callInterval);
        await this.endGame(gameId, null, 'draw');
        return;
      }
      
      game.calledNumbers.push(number);
      await gameDB.addCalledNumber(gameId, number);
      
      // Broadcast called number to all players in game
      this.io.to(`game-${gameId}`).emit('numberCalled', {
        number,
        letter: this.getLetterForNumber(number),
        calledNumbers: game.calledNumbers
      });
      
      console.log(`Game ${gameId}: Called ${this.getLetterForNumber(number)}-${number}`);
    }, 5000); // Call number every 5 seconds
  }

  async joinGame(socket, username) {
    try {
      const activeGameId = this.activeGame;
      const game = this.games.get(activeGameId);
      
      if (!game || game.status !== 'waiting') {
        socket.emit('joinError', 'No game available to join');
        return;
      }
      
      if (Date.now() > game.joinDeadline) {
        socket.emit('joinError', 'Join period has ended');
        return;
      }
      
      // Check if player already in a game
      const existingPlayer = this.players.get(socket.id);
      if (existingPlayer && existingPlayer.currentGame) {
        socket.emit('joinError', 'Already in a game');
        return;
      }
      
      // Get or create player
      let player = await playerDB.findByUsername(username);
      if (!player) {
        const { id } = await playerDB.create(username);
        player = await playerDB.findByUsername(username);
      }
      
      // Generate bingo card
      const bingoCard = new BingoCard();
      const cardNumbers = bingoCard.getNumbers();
      
      // Add player to game
      await gamePlayerDB.addPlayer(activeGameId, player.id, socket.id, cardNumbers);
      
      // Update game state
      game.players.set(player.id, {
        id: player.id,
        username: player.username,
        socketId: socket.id,
        card: bingoCard,
        markedNumbers: []
      });
      
      // Update player tracking
      this.players.set(socket.id, {
        playerId: player.id,
        username: player.username,
        currentGame: activeGameId
      });
      
      // Join socket room
      socket.join(`game-${activeGameId}`);
      
      // Send game info to player
      socket.emit('joinedGame', {
        gameId: activeGameId,
        card: cardNumbers,
        playerStats: player,
        timeToStart: Math.max(0, Math.floor((game.joinDeadline - Date.now()) / 1000))
      });
      
      // Broadcast updated player count
      this.io.emit('playerJoined', {
        gameId: activeGameId,
        playerCount: game.players.size,
        username
      });
      
      console.log(`Player ${username} joined game ${activeGameId}`);
    } catch (error) {
      console.error('Error joining game:', error);
      socket.emit('joinError', 'Failed to join game');
    }
  }

  async markNumber(socket, gameId, number) {
    try {
      const player = this.players.get(socket.id);
      if (!player || player.currentGame !== gameId) {
        socket.emit('markError', 'Not in this game');
        return;
      }
      
      const game = this.games.get(gameId);
      if (!game || game.status !== 'active') {
        socket.emit('markError', 'Game not active');
        return;
      }
      
      if (!game.calledNumbers.includes(number)) {
        socket.emit('markError', 'Number not called yet');
        return;
      }
      
      const gamePlayer = game.players.get(player.playerId);
      if (!gamePlayer) return;
      
      // Mark number in database
      await gamePlayerDB.markNumber(gameId, player.playerId, number);
      
      // Update local state
      if (!gamePlayer.markedNumbers.includes(number)) {
        gamePlayer.markedNumbers.push(number);
      }
      
      // Check for win
      const hasWon = this.checkWin(gamePlayer.card, gamePlayer.markedNumbers);
      if (hasWon && !game.winner) {
        await this.handleWin(gameId, player.playerId);
      }
      
      socket.emit('numberMarked', { number, markedNumbers: gamePlayer.markedNumbers });
    } catch (error) {
      console.error('Error marking number:', error);
      socket.emit('markError', 'Failed to mark number');
    }
  }

  checkWin(bingoCard, markedNumbers) {
    return bingoCard.checkWin(markedNumbers);
  }

  async handleWin(gameId, playerId) {
    const game = this.games.get(gameId);
    if (!game || game.winner) return;
    
    game.winner = playerId;
    game.status = 'completed';
    
    const player = game.players.get(playerId);
    
    // Update database
    await gamePlayerDB.setWinner(gameId, playerId);
    await playerDB.updateStats(playerId, true);
    await gameDB.endGame(gameId, playerId);
    
    // Update other players' stats
    for (const [pid, p] of game.players) {
      if (pid !== playerId) {
        await playerDB.updateStats(pid, false);
      }
    }
    
    // Broadcast winner
    this.io.to(`game-${gameId}`).emit('gameWon', {
      winner: player.username,
      winningNumbers: player.markedNumbers,
      totalCalls: game.calledNumbers.length
    });
    
    console.log(`Game ${gameId} won by ${player.username}!`);
    
    // Clean up game after a delay
    setTimeout(() => {
      this.cleanupGame(gameId);
    }, 10000);
  }

  async endGame(gameId, winnerId = null, reason = 'completed') {
    const game = this.games.get(gameId);
    if (!game) return;
    
    game.status = 'completed';
    
    if (!winnerId) {
      // Game ended without winner (draw or cancelled)
      await gameDB.endGame(gameId, null);
      
      // Update all players' stats
      for (const [playerId] of game.players) {
        await playerDB.updateStats(playerId, false);
      }
    }
    
    this.io.to(`game-${gameId}`).emit('gameEnded', { reason });
    
    setTimeout(() => {
      this.cleanupGame(gameId);
    }, 5000);
  }

  cleanupGame(gameId) {
    const game = this.games.get(gameId);
    if (!game) return;
    
    // Remove players from game tracking
    for (const [playerId, player] of game.players) {
      const socketPlayer = this.players.get(player.socketId);
      if (socketPlayer) {
        socketPlayer.currentGame = null;
      }
    }
    
    // Remove game
    this.games.delete(gameId);
    
    if (this.activeGame === gameId) {
      this.activeGame = null;
    }
    
    console.log(`Game ${gameId} cleaned up`);
  }

  async handlePlayerDisconnect(socketId) {
    const player = this.players.get(socketId);
    if (!player || !player.currentGame) return;
    
    const game = this.games.get(player.currentGame);
    if (!game) return;
    
    // Remove player from game
    game.players.delete(player.playerId);
    this.players.delete(socketId);
    
    // Notify others
    this.io.to(`game-${player.currentGame}`).emit('playerLeft', {
      username: player.username,
      remainingPlayers: game.players.size
    });
    
    // If no players left and game active, end it
    if (game.players.size === 0 && game.status === 'active') {
      await this.endGame(player.currentGame, null, 'abandoned');
    }
  }

  async getGameStats() {
    const activeGames = await gameDB.getActiveGames();
    const totalPlayers = Array.from(this.players.values()).filter(p => p.currentGame).length;
    
    return {
      activeGames: activeGames.length,
      totalPlayers,
      nextGameIn: this.activeGame ? 
        Math.max(0, 60 - Math.floor((Date.now() - this.games.get(this.activeGame).startTime) / 1000)) : 
        0
    };
  }

  async getPlayerStats(username) {
    const player = await playerDB.findByUsername(username);
    return player || null;
  }

  async getActiveGames() {
    return await gameDB.getActiveGames();
  }

  getLetterForNumber(number) {
    if (number <= 15) return 'B';
    if (number <= 30) return 'I';
    if (number <= 45) return 'N';
    if (number <= 60) return 'G';
    return 'O';
  }
}

module.exports = GameManager;