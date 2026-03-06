# Multiplayer Bingo Game MVP

## Project Overview
Real-time multiplayer Bingo game with automated games starting every minute.

## Core Features
- **Automated Games**: New games start every 60 seconds
- **Real-time Caller**: Live number calling with visual/audio cues
- **Player Management**: One game per player at a time
- **Status Dashboard**: Live game count and player statistics
- **SQLite Database**: Local persistence for game state and player records

## Technical Architecture

### Backend Stack
- **Node.js** with Express
- **Socket.io** for real-time communication
- **SQLite3** for database
- **Node-cron** for scheduled game starts

### Frontend Stack
- **React** or vanilla JS (for MVP simplicity)
- **Socket.io-client** for real-time updates
- **CSS Grid** for bingo card layout

### Database Schema
```sql
-- Players table
CREATE TABLE players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  games_played INTEGER DEFAULT 0,
  games_won INTEGER DEFAULT 0
);

-- Games table
CREATE TABLE games (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP,
  status TEXT CHECK(status IN ('waiting', 'active', 'completed')),
  winning_pattern TEXT,
  numbers_called TEXT -- JSON array
);

-- Game participants
CREATE TABLE game_players (
  game_id INTEGER,
  player_id INTEGER,
  card_numbers TEXT NOT NULL, -- JSON array of 25 numbers
  marked_numbers TEXT, -- JSON array
  won BOOLEAN DEFAULT FALSE,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (game_id, player_id),
  FOREIGN KEY (game_id) REFERENCES games(id),
  FOREIGN KEY (player_id) REFERENCES players(id)
);

-- Called numbers history
CREATE TABLE called_numbers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game_id INTEGER NOT NULL,
  number INTEGER NOT NULL,
  called_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (game_id) REFERENCES games(id)
);
```

## Game Flow

### 1. Game Scheduling
- Cron job runs every minute
- Creates new game with 30-second join window
- Game starts calling numbers after join period

### 2. Number Calling
- Random selection from 1-75 (B-I-N-G-O ranges)
- 5-second intervals between calls
- Broadcast to all players in game

### 3. Win Detection
- Client-side detection with server verification
- Support multiple winning patterns (line, full house, corners)
- Immediate game end on first winner

### 4. Player Experience
- Join lobby shows next game countdown
- Auto-generate unique bingo card on join
- Real-time number marking
- Visual/audio feedback for called numbers

## MVP Implementation Plan

### Phase 1: Backend Core (Day 1)
- [ ] Project setup with Express + Socket.io
- [ ] SQLite database initialization
- [ ] Game scheduling system
- [ ] Number calling logic
- [ ] Socket events structure

### Phase 2: Frontend Basics (Day 2)
- [ ] Game lobby with countdown
- [ ] Bingo card display (5x5 grid)
- [ ] Real-time number updates
- [ ] Win detection UI

### Phase 3: Integration (Day 3)
- [ ] Connect frontend to backend
- [ ] Test multiplayer functionality
- [ ] Add player statistics
- [ ] Dashboard with active games

### Phase 4: Polish (Day 4)
- [ ] Error handling
- [ ] Responsive design
- [ ] Basic styling
- [ ] Deployment setup

## Directory Structure
```
bingo-multiplayer-mvp/
├── server/
│   ├── index.js
│   ├── db/
│   │   ├── database.js
│   │   └── schema.sql
│   ├── game/
│   │   ├── GameManager.js
│   │   ├── BingoCard.js
│   │   └── NumberCaller.js
│   └── sockets/
│       └── gameHandlers.js
├── client/
│   ├── index.html
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   ├── app.js
│   │   ├── BingoCard.js
│   │   └── socket.js
│   └── assets/
├── package.json
└── README.md
```