// Main Application Controller
class BingoApp {
    constructor() {
        this.screens = {
            login: document.getElementById('loginScreen'),
            lobby: document.getElementById('lobbyScreen'),
            game: document.getElementById('gameScreen')
        };
        
        this.currentScreen = 'login';
        this.username = null;
        this.gameId = null;
        this.bingoCard = null;
        this.markedNumbers = new Set();
        this.calledNumbers = new Set();
        
        this.initializeEventListeners();
        this.initializeSocketListeners();
        this.startLiveStats();
    }
    
    initializeEventListeners() {
        // Login form
        const joinBtn = document.getElementById('joinBtn');
        const usernameInput = document.getElementById('usernameInput');
        
        joinBtn.addEventListener('click', () => this.handleJoin());
        usernameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleJoin();
        });
        
        // Play again button
        document.getElementById('playAgainBtn').addEventListener('click', () => {
            this.resetGame();
            this.showScreen('login');
        });
    }
    
    initializeSocketListeners() {
        // Connection events
        socket.on('connect', () => {
            console.log('Connected to server');
        });
        
        // Game events
        socket.on('newGameStarting', (data) => {
            if (this.currentScreen === 'login') {
                this.updateNextGameTimer(Math.floor(data.countdown));
            }
        });
        
        socket.on('joinedGame', (data) => {
            this.handleJoinedGame(data);
        });
        
        socket.on('joinError', (error) => {
            this.showError(error);
        });
        
        socket.on('joinCountdown', (data) => {
            if (this.currentScreen === 'lobby') {
                document.getElementById('countdownTimer').textContent = data.timeLeft;
            }
        });
        
        socket.on('playerJoined', (data) => {
            if (this.currentScreen === 'lobby' && data.gameId === this.gameId) {
                document.getElementById('playerCount').textContent = data.playerCount;
            }
        });
        
        socket.on('gameStarted', (data) => {
            if (data.gameId === this.gameId) {
                this.showScreen('game');
                document.getElementById('gamePlayerCount').textContent = data.playerCount;
            }
        });
        
        socket.on('numberCalled', (data) => {
            this.handleNumberCalled(data);
        });
        
        socket.on('numberMarked', (data) => {
            this.markedNumbers = new Set(data.markedNumbers);
            this.updateCardDisplay();
        });
        
        socket.on('gameWon', (data) => {
            this.handleGameWon(data);
        });
        
        socket.on('gameStatus', (stats) => {
            this.updateLiveStats(stats);
        });
        
        socket.on('playerStats', (stats) => {
            if (stats) {
                document.getElementById('wins').textContent = stats.games_won;
                document.getElementById('gamesPlayed').textContent = stats.games_played;
            }
        });
    }
    
    handleJoin() {
        const username = document.getElementById('usernameInput').value.trim();
        
        if (!username || username.length < 3) {
            this.showError('Username must be at least 3 characters');
            return;
        }
        
        this.username = username;
        socket.emit('joinGame', { username });
    }
    
    handleJoinedGame(data) {
        this.gameId = data.gameId;
        this.bingoCard = new BingoCard(data.card);
        
        // Update player info
        document.getElementById('playerName').textContent = this.username;
        document.getElementById('wins').textContent = data.playerStats?.games_won || 0;
        document.getElementById('gamesPlayed').textContent = data.playerStats?.games_played || 0;
        document.getElementById('gameId').textContent = data.gameId;
        
        // Show lobby
        this.showScreen('lobby');
        document.getElementById('countdownTimer').textContent = data.timeToStart;
        
        // Render bingo card
        this.renderBingoCard();
    }
    
    renderBingoCard() {
        const grid = document.getElementById('bingoGrid');
        grid.innerHTML = '';
        
        const numbers = this.bingoCard.getNumbers();
        
        numbers.forEach((number, index) => {
            const cell = document.createElement('div');
            cell.className = 'bingo-cell';
            cell.dataset.number = number;
            cell.dataset.index = index;
            
            if (number === 'FREE') {
                cell.classList.add('free', 'marked');
                cell.textContent = 'FREE';
            } else {
                cell.textContent = number;
                cell.addEventListener('click', () => this.handleCellClick(number));
            }
            
            grid.appendChild(cell);
        });
    }
    
    handleCellClick(number) {
        if (this.calledNumbers.has(number) && !this.markedNumbers.has(number)) {
            socket.emit('markNumber', { gameId: this.gameId, number });
        }
    }
    
    handleNumberCalled(data) {
        const { number, letter, calledNumbers } = data;
        
        // Update called numbers set
        this.calledNumbers = new Set(calledNumbers);
        
        // Update current number display
        document.querySelector('.number-letter').textContent = letter;
        document.querySelector('.number-value').textContent = number;
        
        // Update called numbers list
        this.updateCalledNumbersList();
        
        // Highlight called numbers on card
        this.updateCardDisplay();
    }
    
    updateCalledNumbersList() {
        const listEl = document.getElementById('calledNumbersList');
        listEl.innerHTML = '';
        
        const numbers = Array.from(this.calledNumbers).reverse();
        
        numbers.forEach((num, index) => {
            const el = document.createElement('div');
            el.className = 'called-number-item';
            if (index === 0) el.classList.add('latest');
            el.textContent = `${this.getLetterForNumber(num)}-${num}`;
            listEl.appendChild(el);
        });
    }
    
    updateCardDisplay() {
        const cells = document.querySelectorAll('.bingo-cell');
        
        cells.forEach(cell => {
            const number = parseInt(cell.dataset.number);
            
            if (this.calledNumbers.has(number)) {
                cell.classList.add('called');
            }
            
            if (this.markedNumbers.has(number) || cell.dataset.number === 'FREE') {
                cell.classList.add('marked');
            }
        });
    }
    
    handleGameWon(data) {
        const overlay = document.getElementById('winOverlay');
        const title = document.getElementById('winTitle');
        const message = document.getElementById('winMessage');
        
        if (data.winner === this.username) {
            title.textContent = '🎉 YOU WON! 🎉';
            message.textContent = `Congratulations! You got BINGO in ${data.totalCalls} calls!`;
        } else {
            title.textContent = 'Game Over';
            message.textContent = `${data.winner} won this round!`;
        }
        
        overlay.classList.add('active');
    }
    
    showScreen(screenName) {
        // Hide all screens
        Object.values(this.screens).forEach(screen => {
            screen.classList.remove('active');
        });
        
        // Show requested screen
        if (this.screens[screenName]) {
            this.screens[screenName].classList.add('active');
            this.currentScreen = screenName;
        }
    }
    
    showError(message) {
        const errorEl = document.getElementById('loginError');
        errorEl.textContent = message;
        setTimeout(() => {
            errorEl.textContent = '';
        }, 3000);
    }
    
    updateLiveStats(stats) {
        document.getElementById('activeGamesCount').textContent = stats.activeGames || 0;
        document.getElementById('playersOnlineCount').textContent = stats.totalPlayers || 0;
        document.getElementById('nextGameTimer').textContent = stats.nextGameIn || 0;
    }
    
    updateNextGameTimer(seconds) {
        document.getElementById('nextGameTimer').textContent = seconds;
    }
    
    startLiveStats() {
        // Request stats immediately
        socket.emit('getGameStatus');
        
        // Then update every 5 seconds
        setInterval(() => {
            socket.emit('getGameStatus');
        }, 5000);
    }
    
    resetGame() {
        this.gameId = null;
        this.bingoCard = null;
        this.markedNumbers.clear();
        this.calledNumbers.clear();
        document.getElementById('winOverlay').classList.remove('active');
    }
    
    getLetterForNumber(number) {
        if (number <= 15) return 'B';
        if (number <= 30) return 'I';
        if (number <= 45) return 'N';
        if (number <= 60) return 'G';
        return 'O';
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new BingoApp();
});