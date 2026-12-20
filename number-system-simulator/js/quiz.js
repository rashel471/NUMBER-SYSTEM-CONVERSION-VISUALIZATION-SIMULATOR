/**
 * ============================================================================
 * RadixLab — Interactive Quiz Engine (quiz.js)
 * ============================================================================
 * Dynamically generates multiple-choice conversion questions across all four
 * number systems and all 12 directed pairs using NumberConverter for exact
 * mathematical answers and step-by-step explanations.
 * ============================================================================
 */
(function (global) {
  "use strict";

  const DIFFICULTIES = {
    beginner: {
      id: "beginner",
      label: "Beginner",
      min: 0,
      max: 31,
      pairs: [
        [2, 10], [10, 2], [10, 8], [8, 10], [10, 16], [16, 10]
      ]
    },
    intermediate: {
      id: "intermediate",
      label: "Intermediate",
      min: 16,
      max: 255,
      pairs: [
        [2, 10], [10, 2], [2, 8], [8, 2], [2, 16], [16, 2],
        [8, 10], [10, 8], [16, 10], [10, 16], [8, 16], [16, 8]
      ]
    },
    advanced: {
      id: "advanced",
      label: "Advanced",
      min: 256,
      max: 4095,
      pairs: [
        [2, 8], [8, 2], [2, 16], [16, 2],
        [8, 16], [16, 8], [16, 10], [10, 16],
        [8, 10], [10, 8], [2, 10], [10, 2]
      ]
    }
  };

  /**
   * Inclusive random integer between min and max.
   */
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * Fisher-Yates shuffle returning a new array.
   */
  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  /**
   * Generate 3 plausible, strictly unique wrong answers in targetBase.
   */
  function buildDistractors(decimalVal, targetBase, correctStr) {
    const conv = global.NumberConverter;
    const set = new Set([correctStr]);
    const big = BigInt(decimalVal);

    // Candidate mutation offsets (small deltas & bit flips)
    const deltas = [1n, -1n, 2n, -2n, 4n, -4n, 8n, -8n, 16n, -16n, BigInt(targetBase), -BigInt(targetBase)];
    const candidates = [];

    // Flip a single bit inside the value's bit width
    const bitLen = decimalVal === 0 ? 4 : big.toString(2).length;
    for (let b = 0; b < Math.min(bitLen + 1, 12); b++) {
      const flipped = big ^ (1n << BigInt(b));
      if (flipped >= 0n) candidates.push(flipped);
    }

    // Add offset candidates
    deltas.forEach((d) => {
      if (big + d >= 0n) candidates.push(big + d);
    });

    // Reverse digits as a common student mistake (reading remainders top-down!)
    if (correctStr.length >= 2) {
      const reversed = conv.stripLeadingZeros(correctStr.split("").reverse().join(""));
      if (reversed !== correctStr) {
        set.add(reversed);
      }
    }

    // Randomly pull candidates until we have 4 total choices
    shuffle(candidates).forEach((cand) => {
      if (set.size >= 4) return;
      const formatted = conv.formatFromBigInt(cand, targetBase);
      if (formatted !== correctStr) {
        set.add(formatted);
      }
    });

    // Safety fallback loop
    let fallbackOffset = 3n;
    while (set.size < 4) {
      const formatted = conv.formatFromBigInt(big + fallbackOffset, targetBase);
      set.add(formatted);
      fallbackOffset += 1n;
    }

    return shuffle(Array.from(set).slice(0, 4));
  }

  /**
   * Generate a full quiz session state object.
   */
  function createSession(difficultyId, questionCount) {
    const conv = global.NumberConverter;
    const config = DIFFICULTIES[difficultyId] || DIFFICULTIES.beginner;
    const total = Number(questionCount) || 10;
    const questions = [];
    const seenKeys = new Set();

    let attempts = 0;
    while (questions.length < total && attempts < total * 12) {
      attempts++;
      const pair = config.pairs[randInt(0, config.pairs.length - 1)];
      const sourceBase = pair[0];
      const targetBase = pair[1];
      const value = randInt(config.min, config.max);
      const key = sourceBase + "-" + targetBase + "-" + value;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      const bigVal = BigInt(value);
      const inputStr = conv.formatFromBigInt(bigVal, sourceBase);
      const correctAnswer = conv.formatFromBigInt(bigVal, targetBase);
      const options = buildDistractors(value, targetBase, correctAnswer);
      const explanation = conv.buildCompactExplanation(inputStr, sourceBase, targetBase);

      questions.push({
        index: questions.length + 1,
        sourceBase,
        targetBase,
        inputStr,
        decimalValue: value,
        correctAnswer,
        options,
        explanation,
        selectedAnswer: null,
        isCorrect: false
      });
    }

    return {
      difficulty: config.id,
      difficultyLabel: config.label,
      questions,
      currentIndex: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      finished: false
    };
  }

  /**
   * Record the user's answer for the current question.
   */
  function answerCurrent(session, chosenOption) {
    const q = session.questions[session.currentIndex];
    if (!q || q.selectedAnswer !== null) return null;

    q.selectedAnswer = chosenOption;
    q.isCorrect = chosenOption === q.correctAnswer;

    if (q.isCorrect) {
      session.score += 1;
      session.streak += 1;
      if (session.streak > session.bestStreak) {
        session.bestStreak = session.streak;
      }
    } else {
      session.streak = 0;
    }

    return q;
  }

  /**
   * Advance to the next question or mark session finished.
   */
  function nextQuestion(session) {
    if (session.currentIndex + 1 >= session.questions.length) {
      session.finished = true;
      return null;
    }
    session.currentIndex += 1;
    return session.questions[session.currentIndex];
  }

  /**
   * Compute performance badge and message for the quiz summary screen.
   */
  function summarize(session) {
    const total = session.questions.length;
    const pct = total > 0 ? Math.round((session.score / total) * 100) : 0;

    let badge = "Keep Practicing";
    let title = "Good Effort — Try Another Round!";
    let message = "Use the Step-by-Step Simulator and Learning Center to reinforce the pairs you missed.";

    if (pct === 100) {
      badge = "Perfect Score";
      title = "Radix Master!";
      message = "Every single conversion was spot-on. Ready to step up to the next difficulty tier?";
    } else if (pct >= 80) {
      badge = "Excellent";
      title = "Strong Fluency!";
      message = "You have a solid command of positional weights and grouping shortcuts.";
    } else if (pct >= 60) {
      badge = "Solid Progress";
      title = "Well Done!";
      message = "You got most conversions right. Review the explanations below to lock in the tricky ones.";
    }

    return {
      score: session.score,
      total,
      percent: pct,
      bestStreak: session.bestStreak,
      badge,
      title,
      message
    };
  }

  global.QuizManager = {
    DIFFICULTIES,
    createSession,
    answerCurrent,
    nextQuestion,
    summarize
  };
})(window);
