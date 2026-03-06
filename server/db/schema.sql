-- Multiplayer Bingo Game Database Schema

-- Players table
CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  games_played INTEGER DEFAULT 0,
  games_won INTEGER DEFAULT 0,
  win_rate REAL DEFAULT 0.0,
  last_played TIMESTAMP
);

-- Games table
CREATE TABLE IF NOT EXISTS games (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP,
  status TEXT CHECK(status IN ('waiting', 'active', 'completed')) DEFAULT 'waiting',
  winning_pattern TEXT DEFAULT 'line',
  numbers_called TEXT DEFAULT '[]', -- JSON array
  winner_id INTEGER,
  total_players INTEGER DEFAULT 0,
  FOREIGN KEY (winner_id) REFERENCES players(id)
);

-- Game participants
CREATE TABLE IF NOT EXISTS game_players (
  game_id INTEGER,
  player_id INTEGER,
  socket_id TEXT,
  card_numbers TEXT NOT NULL, -- JSON array of 25 numbers
  marked_numbers TEXT DEFAULT '[]', -- JSON array
  won BOOLEAN DEFAULT FALSE,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (game_id, player_id),
  FOREIGN KEY (game_id) REFERENCES games(id),
  FOREIGN KEY (player_id) REFERENCES players(id)
);

-- Called numbers history
CREATE TABLE IF NOT EXISTS called_numbers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game_id INTEGER NOT NULL,
  number INTEGER NOT NULL CHECK(number >= 1 AND number <= 75),
  letter TEXT CHECK(letter IN ('B', 'I', 'N', 'G', 'O')),
  called_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  call_order INTEGER NOT NULL,
  FOREIGN KEY (game_id) REFERENCES games(id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_games_status ON games(status);
CREATE INDEX IF NOT EXISTS idx_game_players_game ON game_players(game_id);
CREATE INDEX IF NOT EXISTS idx_game_players_player ON game_players(player_id);
CREATE INDEX IF NOT EXISTS idx_called_numbers_game ON called_numbers(game_id);
CREATE INDEX IF NOT EXISTS idx_players_username ON players(username);

-- View for active games dashboard
CREATE VIEW IF NOT EXISTS active_games_view AS
SELECT 
  g.id,
  g.start_time,
  g.status,
  COUNT(gp.player_id) as player_count,
  json_array_length(g.numbers_called) as numbers_called_count
FROM games g
LEFT JOIN game_players gp ON g.id = gp.game_id
WHERE g.status IN ('waiting', 'active')
GROUP BY g.id;