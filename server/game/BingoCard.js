class BingoCard {
  constructor() {
    this.card = this.generateCard();
  }

  generateCard() {
    const card = [];
    const ranges = {
      B: { min: 1, max: 15 },
      I: { min: 16, max: 30 },
      N: { min: 31, max: 45 },
      G: { min: 46, max: 60 },
      O: { min: 61, max: 75 }
    };

    // Generate numbers for each column
    for (const [letter, range] of Object.entries(ranges)) {
      const columnNumbers = this.generateColumnNumbers(range.min, range.max, 5);
      card.push(...columnNumbers);
    }

    // Free space in center (position 12)
    card[12] = 'FREE';

    return card;
  }

  generateColumnNumbers(min, max, count) {
    const numbers = [];
    const available = [];
    
    // Create array of available numbers
    for (let i = min; i <= max; i++) {
      available.push(i);
    }
    
    // Randomly select required count
    for (let i = 0; i < count; i++) {
      const index = Math.floor(Math.random() * available.length);
      numbers.push(available.splice(index, 1)[0]);
    }
    
    return numbers;
  }

  getNumbers() {
    return this.card;
  }

  // Check if player has won
  checkWin(markedNumbers) {
    // Convert marked numbers to a Set for faster lookup
    const marked = new Set(markedNumbers);
    
    // Always count FREE space as marked
    marked.add('FREE');
    
    // Check rows
    for (let row = 0; row < 5; row++) {
      if (this.checkRow(row, marked)) return true;
    }
    
    // Check columns
    for (let col = 0; col < 5; col++) {
      if (this.checkColumn(col, marked)) return true;
    }
    
    // Check diagonals
    if (this.checkDiagonal(marked, true)) return true; // top-left to bottom-right
    if (this.checkDiagonal(marked, false)) return true; // top-right to bottom-left
    
    return false;
  }

  checkRow(row, marked) {
    for (let col = 0; col < 5; col++) {
      const index = row * 5 + col;
      if (!marked.has(this.card[index])) {
        return false;
      }
    }
    return true;
  }

  checkColumn(col, marked) {
    for (let row = 0; row < 5; row++) {
      const index = row * 5 + col;
      if (!marked.has(this.card[index])) {
        return false;
      }
    }
    return true;
  }

  checkDiagonal(marked, isMainDiagonal) {
    for (let i = 0; i < 5; i++) {
      const index = isMainDiagonal ? 
        i * 5 + i :  // main diagonal
        i * 5 + (4 - i); // anti-diagonal
      
      if (!marked.has(this.card[index])) {
        return false;
      }
    }
    return true;
  }

  // Check if card has a specific number
  hasNumber(number) {
    return this.card.includes(number);
  }

  // Get position of number on card (0-24, -1 if not found)
  getNumberPosition(number) {
    return this.card.indexOf(number);
  }

  // Format card for display
  formatCard() {
    const rows = [];
    const headers = ['B', 'I', 'N', 'G', 'O'];
    
    // Add headers
    rows.push(headers.join('\t'));
    
    // Add numbers in rows
    for (let row = 0; row < 5; row++) {
      const rowNumbers = [];
      for (let col = 0; col < 5; col++) {
        const index = col * 5 + row; // Column-major order
        rowNumbers.push(this.card[index]);
      }
      rows.push(rowNumbers.join('\t'));
    }
    
    return rows.join('\n');
  }
}

module.exports = BingoCard;