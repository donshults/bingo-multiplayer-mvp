const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs').promises;

// Database file path
const DB_PATH = path.join(__dirname, 'bingo.db');

// Create database connection
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database');
  }
});

// Enable foreign keys
db.run('PRAGMA foreign_keys = ON');

// Initialize database with schema
async function initDatabase() {
  try {
    const schemaSQL = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
    
    return new Promise((resolve, reject) => {
      db.exec(schemaSQL, (err) => {
        if (err) {
          console.error('Error initializing database:', err);
          reject(err);
        } else {
          console.log('Database schema initialized');
          resolve();
        }
      });
    });
  } catch (error) {
    console.error('Error reading schema file:', error);
    throw error;
  }
}

// Database helper functions
const dbHelpers = {
  // Run a query that modifies data
  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.run(sql, params, function(err) {
        if (err) {
          console.error('Database run error:', err);
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  },

  // Get a single row
  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) {
          console.error('Database get error:', err);
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  },

  // Get multiple rows
  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) {
          console.error('Database all error:', err);
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  },

  // Transaction helper
  async transaction(callback) {
    return new Promise((resolve, reject) => {
      db.serialize(async () => {
        db.run('BEGIN TRANSACTION');
        try {
          const result = await callback();
          db.run('COMMIT');
          resolve(result);
        } catch (error) {
          db.run('ROLLBACK');
          reject(error);
        }
      });
    });
  }
};

// Player-related database functions
const playerDB = {
  async create(username) {
    const sql = 'INSERT INTO players (username) VALUES (?)';
    return dbHelpers.run(sql, [username]);
  },

  async findByUsername(username) {
    const sql = 'SELECT * FROM players WHERE username = ?';
    return dbHelpers.get(sql, [username]);
  },

  async updateStats(playerId, won = false) {
    const sql = `
      UPDATE players 
      SET games_played = games_played + 1,
          games_won = games_won + ?,
          win_rate = CAST(games_won + ? AS REAL) / (games_played + 1),
          last_played = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    return dbHelpers.run(sql, [won ? 1 : 0, won ? 1 : 0, playerId]);
  },

  async getStats(playerId) {
    const sql = 'SELECT * FROM players WHERE id = ?';
    return dbHelpers.get(sql, [playerId]);
  }
};

// Game-related database functions
const gameDB = {
  async create() {
    const sql = 'INSERT INTO games (start_time) VALUES (CURRENT_TIMESTAMP)';
    return dbHelpers.run(sql);
  },

  async updateStatus(gameId, status) {
    const sql = 'UPDATE games SET status = ? WHERE id = ?';
    return dbHelpers.run(sql, [status, gameId]);
  },

  async addCalledNumber(gameId, number) {
    const letter = getLetterForNumber(number);
    
    // Update called numbers in games table
    const game = await dbHelpers.get('SELECT numbers_called FROM games WHERE id = ?', [gameId]);
    const calledNumbers = JSON.parse(game.numbers_called || '[]');
    calledNumbers.push(number);
    
    await dbHelpers.run(
      'UPDATE games SET numbers_called = ? WHERE id = ?',
      [JSON.stringify(calledNumbers), gameId]
    );
    
    // Add to called_numbers table
    const sql = `
      INSERT INTO called_numbers (game_id, number, letter, call_order)
      VALUES (?, ?, ?, ?)
    `;
    return dbHelpers.run(sql, [gameId, number, letter, calledNumbers.length]);
  },

  async endGame(gameId, winnerId) {
    const sql = `
      UPDATE games 
      SET status = 'completed', 
          end_time = CURRENT_TIMESTAMP,
          winner_id = ?
      WHERE id = ?
    `;
    return dbHelpers.run(sql, [winnerId, gameId]);
  },

  async getActiveGames() {
    const sql = 'SELECT * FROM active_games_view';
    return dbHelpers.all(sql);
  }
};

// Game player functions
const gamePlayerDB = {
  async addPlayer(gameId, playerId, socketId, cardNumbers) {
    const sql = `
      INSERT INTO game_players (game_id, player_id, socket_id, card_numbers)
      VALUES (?, ?, ?, ?)
    `;
    return dbHelpers.run(sql, [gameId, playerId, socketId, JSON.stringify(cardNumbers)]);
  },

  async markNumber(gameId, playerId, number) {
    const player = await dbHelpers.get(
      'SELECT marked_numbers FROM game_players WHERE game_id = ? AND player_id = ?',
      [gameId, playerId]
    );
    
    const markedNumbers = JSON.parse(player.marked_numbers || '[]');
    if (!markedNumbers.includes(number)) {
      markedNumbers.push(number);
      
      const sql = `
        UPDATE game_players 
        SET marked_numbers = ?
        WHERE game_id = ? AND player_id = ?
      `;
      return dbHelpers.run(sql, [JSON.stringify(markedNumbers), gameId, playerId]);
    }
  },

  async setWinner(gameId, playerId) {
    const sql = `
      UPDATE game_players 
      SET won = TRUE
      WHERE game_id = ? AND player_id = ?
    `;
    return dbHelpers.run(sql, [gameId, playerId]);
  },

  async getPlayerCard(gameId, playerId) {
    const sql = `
      SELECT card_numbers, marked_numbers 
      FROM game_players 
      WHERE game_id = ? AND player_id = ?
    `;
    const result = await dbHelpers.get(sql, [gameId, playerId]);
    if (result) {
      result.card_numbers = JSON.parse(result.card_numbers);
      result.marked_numbers = JSON.parse(result.marked_numbers);
    }
    return result;
  }
};

// Helper function to get letter for number
function getLetterForNumber(number) {
  if (number <= 15) return 'B';
  if (number <= 30) return 'I';
  if (number <= 45) return 'N';
  if (number <= 60) return 'G';
  return 'O';
}

module.exports = {
  db,
  initDatabase,
  dbHelpers,
  playerDB,
  gameDB,
  gamePlayerDB
};