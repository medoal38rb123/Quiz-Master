
export default class Quiz {
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = numberOfQuestions;
    this.playerName = playerName;

    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  async getQuestions() {
    const url = this.buildApiUrl();
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error('Failed to fetch questions. Please try again.');
    }

    const data = await response.json();

    if (data.response_code !== 0) {
      throw new Error(
        'Not enough questions available for these options. Try a different category or difficulty.'
      );
    }

    this.questions = data.results;
    return this.questions;
  }

  buildApiUrl() {
    const params = new URLSearchParams({
      amount: this.numberOfQuestions,
      type: 'multiple',
    });

    if (this.category) {
      params.append('category', this.category);
    }

    if (this.difficulty) {
      params.append('difficulty', this.difficulty);
    }

    return `https://opentdb.com/api.php?${params.toString()}`;
  }

  incrementScore() {
    this.score += 1;
  }

  getCurrentQuestion() {
    if (this.currentQuestionIndex < 0 || this.currentQuestionIndex >= this.questions.length) {
      return null;
    }
    return this.questions[this.currentQuestionIndex];
  }

  nextQuestion() {
    this.currentQuestionIndex += 1;
    return !this.isComplete();
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  getScorePercentage() {
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  saveHighScore() {
    const highScores = this.getHighScores();

    const newScore = {
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toISOString(),
    };

    highScores.push(newScore);
    highScores.sort((a, b) => b.percentage - a.percentage);
    const top10 = highScores.slice(0, 10);

    localStorage.setItem('quizHighScores', JSON.stringify(top10));
  }

  getHighScores() {
    try {
      const stored = localStorage.getItem('quizHighScores');
      return stored ? JSON.parse(stored) : [];
    } catch (err) {
      return [];
    }
  }

  isHighScore() {
    const highScores = this.getHighScores();

    if (highScores.length < 10) {
      return true;
    }

    const lowestScore = highScores[highScores.length - 1];
    return this.getScorePercentage() > lowestScore.percentage;
  }

  endQuiz() {
    const percentage = this.getScorePercentage();
    const qualifiesForHighScore = this.isHighScore();

    if (qualifiesForHighScore) {
      this.saveHighScore();
    }

    const highScores = this.getHighScores();

    const rankClass = (index) => {
      if (index === 0) return 'gold';
      if (index === 1) return 'silver';
      if (index === 2) return 'bronze';
      return '';
    };

    const leaderboardItems = highScores
      .map(
        (entry, index) => `
          <li class="leaderboard-item ${rankClass(index)}">
            <span class="leaderboard-rank">#${index + 1}</span>
            <span class="leaderboard-name">${entry.name}</span>
            <span class="leaderboard-score">${entry.percentage}%</span>
          </li>
        `
      )
      .join('');

    return `
      <div class="game-card results-card">
        <h2 class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>

        ${
          qualifiesForHighScore
            ? `
          <div class="new-record-badge">
            <i class="fa-solid fa-star"></i> New High Score!
          </div>
        `
            : ''
        }

        <div class="leaderboard">
          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i> Leaderboard
          </h4>
          <ul class="leaderboard-list">
            ${leaderboardItems}
          </ul>
        </div>

        <div class="action-buttons">
          <button class="btn-restart">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>
    `;
  }
}