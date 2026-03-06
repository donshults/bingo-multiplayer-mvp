class NumberCaller {
  constructor() {
    this.availableNumbers = this.initializeNumbers();
    this.calledNumbers = [];
  }

  initializeNumbers() {
    const numbers = [];
    for (let i = 1; i <= 75; i++) {
      numbers.push(i);
    }
    return numbers;
  }

  callNext() {
    if (this.availableNumbers.length === 0) {
      return null; // All numbers have been called
    }

    // Pick random index
    const randomIndex = Math.floor(Math.random() * this.availableNumbers.length);
    const number = this.availableNumbers[randomIndex];
    
    // Remove from available and add to called
    this.availableNumbers.splice(randomIndex, 1);
    this.calledNumbers.push(number);
    
    return number;
  }

  getCalledNumbers() {
    return [...this.calledNumbers];
  }

  getRemainingNumbers() {
    return [...this.availableNumbers];
  }

  getCallCount() {
    return this.calledNumbers.length;
  }

  hasBeenCalled(number) {
    return this.calledNumbers.includes(number);
  }

  reset() {
    this.availableNumbers = this.initializeNumbers();
    this.calledNumbers = [];
  }

  // Get the letter for a bingo number
  static getLetterForNumber(number) {
    if (number >= 1 && number <= 15) return 'B';
    if (number >= 16 && number <= 30) return 'I';
    if (number >= 31 && number <= 45) return 'N';
    if (number >= 46 && number <= 60) return 'G';
    if (number >= 61 && number <= 75) return 'O';
    return '';
  }

  // Format number with letter (e.g., "B-7", "O-75")
  static formatNumber(number) {
    return `${this.getLetterForNumber(number)}-${number}`;
  }
}

module.exports = NumberCaller;