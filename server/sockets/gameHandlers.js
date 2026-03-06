function gameHandlers(socket, gameManager) {
  // Player wants to join a game
  socket.on('joinGame', async (data) => {
    const { username } = data;
    
    if (!username || username.trim().length < 3) {
      socket.emit('joinError', 'Username must be at least 3 characters');
      return;
    }
    
    await gameManager.joinGame(socket, username.trim());
  });

  // Player marks a number on their card
  socket.on('markNumber', async (data) => {
    const { gameId, number } = data;
    
    if (!gameId || !number) {
      socket.emit('markError', 'Invalid request');
      return;
    }
    
    await gameManager.markNumber(socket, gameId, number);
  });

  // Player claims bingo (for manual verification)
  socket.on('claimBingo', async (data) => {
    const { gameId } = data;
    
    // In this implementation, we auto-check on each mark
    // But this could be used for manual bingo claims
    socket.emit('bingoClaimReceived', { 
      message: 'Bingo is automatically verified when you mark numbers' 
    });
  });

  // Get current game status
  socket.on('getGameStatus', async () => {
    const stats = await gameManager.getGameStats();
    socket.emit('gameStatus', stats);
  });

  // Get player's own stats
  socket.on('getMyStats', async (data) => {
    const { username } = data;
    if (username) {
      const stats = await gameManager.getPlayerStats(username);
      socket.emit('playerStats', stats);
    }
  });

  // Leave current game
  socket.on('leaveGame', async () => {
    await gameManager.handlePlayerDisconnect(socket.id);
  });
}

module.exports = gameHandlers;