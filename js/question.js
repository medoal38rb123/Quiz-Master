
import sounds from './sounds.js';

export default class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;

    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;

    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.wrongAnswers = this.questionData.incorrect_answers.map((answer) =>
      this.decodeHtml(answer)
    );

    this.allAnswers = this.shuffleAnswers();

    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = 15;

    this.handleKeyPress = this.handleKeyPress.bind(this);
  }

  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.documentElement.textContent;
  }

  shuffleAnswers() {
    const answers = [...this.wrongAnswers, this.correctAnswer];

    for (let i = answers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [answers[i], answers[j]] = [answers[j], answers[i]];
    }

    return answers;
  }

  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  displayQuestion() {
    const difficulty = this.quiz.difficulty || 'easy';

    const html = `
      <div class="game-card question-card">
        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill" style="width: ${this.getProgress()}%"></div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${this.category}</span>
          </div>
          <div class="stat-badge difficulty ${difficulty}">
            <i class="fa-solid fa-face-smile"></i>
            <span>${difficulty}</span>
          </div>
          <div class="stat-badge timer">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value">${this.timeRemaining}</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
        </div>

        <h2 class="question-text">${this.question}</h2>

        <div class="answers-grid">
          ${this.allAnswers
            .map(
              (answer, i) => `
            <button class="answer-btn" data-answer="${answer.replace(/"/g, '&quot;')}">
              <span class="answer-key">${i + 1}</span>
              <span class="answer-text">${answer}</span>
            </button>
          `
            )
            .join('')}
        </div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-4 to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value">${this.quiz.score}</div>
          </div>
        </div>
      </div>
    `;

    this.container.innerHTML = html;
    this.addEventListeners();
    this.startTimer();
  }

  addEventListeners() {
    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => this.checkAnswer(btn));
    });

    document.addEventListener('keydown', this.handleKeyPress);
  }

  handleKeyPress(e) {
    const validKeys = ['1', '2', '3', '4'];
    if (!validKeys.includes(e.key)) return;

    const buttons = this.container.querySelectorAll('.answer-btn');
    const index = parseInt(e.key, 10) - 1;

    if (buttons[index]) {
      this.checkAnswer(buttons[index]);
    }
  }

  removeEventListeners() {
    document.removeEventListener('keydown', this.handleKeyPress);
  }

  startTimer() {
    const timerValueEl = this.container.querySelector('.timer-value');
    const timerBadge = this.container.querySelector('.stat-badge.timer');

    this.timerInterval = setInterval(() => {
      this.timeRemaining -= 1;

      if (timerValueEl) {
        timerValueEl.textContent = this.timeRemaining;
      }

      if (this.timeRemaining <= 5 && timerBadge) {
        timerBadge.classList.add('warning');
      }

      if (this.timeRemaining <= 5 && this.timeRemaining > 0) {
        sounds.playTick();
      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        sounds.playTimeUp();
        this.handleTimeUp();
      }
    }, 1000);
  }

  stopTimer() {
    clearInterval(this.timerInterval);
  }

  handleTimeUp() {
    this.answered = true;
    this.removeEventListeners();

    this.highlightCorrectAnswer();

    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach((btn) => btn.classList.add('disabled'));

    const card = this.container.querySelector('.question-card');
    if (card) {
      const timeUpMessage = document.createElement('div');
      timeUpMessage.className = 'time-up-message';
      timeUpMessage.innerHTML = `<i class="fa-solid fa-clock"></i> TIME'S UP!`;
      card.appendChild(timeUpMessage);
    }

    this.animateQuestion(400);
  }

  checkAnswer(choiceElement) {
    if (this.answered) return;

    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const selectedAnswer = choiceElement.dataset.answer;
    const isCorrect =
      selectedAnswer.toLowerCase() === this.correctAnswer.toLowerCase();

    if (isCorrect) {
      choiceElement.classList.add('correct');
      this.quiz.incrementScore();
      sounds.playCorrect();
    } else {
      choiceElement.classList.add('wrong');
      this.highlightCorrectAnswer();
      sounds.playWrong();
    }

    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach((btn) => {
      if (btn !== choiceElement) {
        btn.classList.add('disabled');
      }
    });

    this.animateQuestion(400);
  }

  highlightCorrectAnswer() {
    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach((btn) => {
      if (btn.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase()) {
        btn.classList.add('correct-reveal');
      }
    });
  }

  getNextQuestion() {
    const hasNext = this.quiz.nextQuestion();

    if (hasNext) {
      const nextQuestion = new Question(this.quiz, this.container, this.onQuizEnd);
      nextQuestion.displayQuestion();
    } else {
      const wasHighScore = this.quiz.isHighScore();
      this.container.innerHTML = this.quiz.endQuiz();

      wasHighScore ? sounds.playHighScore() : sounds.playComplete();

      const restartBtn = this.container.querySelector('.btn-restart');
      if (restartBtn && this.onQuizEnd) {
        restartBtn.addEventListener('click', () => this.onQuizEnd());
      }
    }
  }

  animateQuestion(duration) {
    setTimeout(() => {
      const card = this.container.querySelector('.question-card');
      if (card) card.classList.add('exit');

      setTimeout(() => {
        this.getNextQuestion();
      }, duration);
    }, 1500);
  }
}