// Client-side Bingo Card representation
class BingoCard {
    constructor(numbers) {
        this.numbers = numbers;
    }
    
    getNumbers() {
        return this.numbers;
    }
    
    hasNumber(number) {
        return this.numbers.includes(number);
    }
    
    getNumberPosition(number) {
        return this.numbers.indexOf(number);
    }
    
    // Check if marked numbers form a winning pattern
    checkWin(markedNumbers) {
        const marked = new Set(markedNumbers);
        marked.add('FREE'); // Always count FREE space
        
        // Check rows
        for (let row = 0; row < 5; row++) {
            if (this.checkRow(row, marked)) return true;
        }
        
        // Check columns
        for (let col = 0; col < 5; col++) {
            if (this.checkColumn(col, marked)) return true;
        }
        
        // Check diagonals
        if (this.checkDiagonal(marked, true)) return true;
        if (this.checkDiagonal(marked, false)) return true;
        
        return false;
    }
    
    checkRow(row, marked) {
        for (let col = 0; col < 5; col++) {
            const index = row * 5 + col;
            if (!marked.has(this.numbers[index])) {
                return false;
            }
        }
        return true;
    }
    
    checkColumn(col, marked) {
        for (let row = 0; row < 5; row++) {
            const index = row * 5 + col;
            if (!marked.has(this.numbers[index])) {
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
            
            if (!marked.has(this.numbers[index])) {
                return false;
            }
        }
        return true;
    }
}