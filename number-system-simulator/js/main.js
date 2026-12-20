/**
 * ============================================================================
 * RadixLab — Main Application Controller (main.js)
 * ============================================================================
 * Coordinates navigation, theme switching, simulator rendering, interactive
 * bit visualizer, step-by-step explanation cards, learning center widgets,
 * quiz workflow, and localStorage history UI.
 * ============================================================================
 */
(function () {
  "use strict";

  const NC = window.NumberConverter;
  const HM = window.HistoryManager;
  const QM = window.QuizManager;

  const THEME_KEY = "ns_sim_theme_v1";
  const MAX_INTERACTIVE_BITS = 16;
  const STEP_TRUNCATE_LIMIT = 50;

  const SECTION_META = {
    home: {
      title: "Dashboard",
      subtitle: "Explore Binary, Decimal, Octal & Hexadecimal systems"
    },
    simulator: {
      title: "Conversion Simulator",
      subtitle: "All 12 directed conversions with BigInt precision & step-by-step proofs"
    },
    learn: {
      title: "Learning Center",
      subtitle: "Understand positional weights, radix rules & CS applications"
    },
    quiz: {
      title: "Practice Quiz",
      subtitle: "Randomized challenges across Beginner, Intermediate & Advanced tiers"
    },
    history: {
      title: "Conversion History",
      subtitle: "Persistent localStorage log of your previous conversions"
    },
    about: {
      title: "About Project",
      subtitle: "Software architecture, documentation & developer information"
    }
  };

  /* --------------------------------------------------------------------------
   * Application State
   * -------------------------------------------------------------------------- */
  const state = {
    activeSection: "home",
    lastConversion: null,
    activeMethodIndex: 0,
    showAllSteps: false,
    quizDifficulty: "beginner",
    quizCount: 10,
    quizSession: null,
    bitWidth: 8
  };

  /* --------------------------------------------------------------------------
   * DOM Helpers
   * -------------------------------------------------------------------------- */
  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function arrowSvg() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
  }

  function badgeHtml(base) {
    const meta = NC.getBaseMeta(base);
    return '<span class="badge-base ' + meta.badgeClass + '">' + meta.short + "</span>";
  }

  /* --------------------------------------------------------------------------
   * Toast Notifications
   * -------------------------------------------------------------------------- */
  function showToast(message, variant) {
    const container = $("toastContainer");
    const toast = document.createElement("div");
    toast.className = "toast" + (variant ? " toast-" + variant : "");
    toast.textContent = message;
    container.appendChild(toast);

    window.setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(8px)";
      toast.style.transition = "all 0.2s ease";
      window.setTimeout(() => toast.remove(), 220);
    }, 2400);
  }

  /* --------------------------------------------------------------------------
   * Clipboard Copy (with file:// fallback)
   * -------------------------------------------------------------------------- */
  function copyText(text, label) {
    if (!text) return;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        () => showToast("Copied " + (label || text) + " to clipboard", "success"),
        () => fallbackCopy(text, label)
      );
    } else {
      fallbackCopy(text, label);
    }
  }

  function fallbackCopy(text, label) {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.focus();
    area.select();
    try {
      document.execCommand("copy");
      showToast("Copied " + (label || text) + " to clipboard", "success");
    } catch (_err) {
      showToast("Could not copy automatically. Please copy manually.", "error");
    }
    area.remove();
  }

  /* --------------------------------------------------------------------------
   * Theme Management
   * -------------------------------------------------------------------------- */
  function applyTheme(theme) {
    const resolved = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", resolved);
    const label = $("themeLabel");
    if (label) label.textContent = resolved === "dark" ? "Light" : "Dark";
    try {
      localStorage.setItem(THEME_KEY, resolved);
    } catch (_err) {
      // Ignore storage errors
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch (_err) {
      saved = null;
    }
    if (saved) {
      applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
      applyTheme("light");
    } else {
      applyTheme("dark");
    }
  }

  /* --------------------------------------------------------------------------
   * Navigation & Mobile Drawer
   * -------------------------------------------------------------------------- */
  function setSidebarOpen(isOpen) {
    $("sidebar").classList.toggle("open", isOpen);
    $("sidebarBackdrop").classList.toggle("open", isOpen);
    $("menuToggleBtn").setAttribute("aria-expanded", String(isOpen));
  }

  function navigateTo(sectionId) {
    if (!SECTION_META[sectionId]) return;
    state.activeSection = sectionId;

    document.querySelectorAll(".view").forEach((view) => {
      view.classList.toggle("active", view.id === "view-" + sectionId);
    });

    document.querySelectorAll(".nav-item").forEach((btn) => {
      const active = btn.dataset.section === sectionId;
      btn.classList.toggle("active", active);
      if (active) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    $("pageTitle").textContent = SECTION_META[sectionId].title;
    $("pageSubtitle").textContent = SECTION_META[sectionId].subtitle;
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (sectionId === "history") {
      renderHistory();
    }
  }

  /* --------------------------------------------------------------------------
   * Simulator: Hints, Validation, Conversion & Output
   * -------------------------------------------------------------------------- */
  function updateInputHints() {
    const src = Number($("sourceBase").value);
    const meta = NC.getBaseMeta(src);
    $("validDigitsHint").innerHTML = "Allowed digits: <code>" + meta.digitsCompact + "</code>";
    $("inputBaseSubscript").textContent = "Base " + meta.base;
    $("numberInput").placeholder = meta.placeholder;
  }

  function showInputError(message) {
    const errEl = $("inputError");
    errEl.textContent = message;
    errEl.hidden = false;
    $("numberInput").classList.add("is-invalid");
  }

  function clearInputMessages() {
    $("inputError").hidden = true;
    $("inputError").textContent = "";
    $("inputNote").hidden = true;
    $("inputNote").textContent = "";
    $("numberInput").classList.remove("is-invalid");
  }

  function renderEmptyResult() {
    const src = Number($("sourceBase").value);
    const dst = Number($("targetBase").value);
    $("conversionRoute").innerHTML = badgeHtml(src) + arrowSvg() + badgeHtml(dst);
    $("resultBitCount").textContent = "Waiting for input";
    $("resultEquation").innerHTML = "Enter a number and click Convert";
    $("resultValue").textContent = "—";
    $("resultValue").classList.add("is-placeholder");
    $("resultSubscript").textContent = "";
    $("copyResultBtn").disabled = true;
    $("copyGroupedBtn").disabled = true;
    $("savedIndicator").textContent = "";
    $("allBase2").textContent = "—";
    $("allBase10").textContent = "—";
    $("allBase8").textContent = "—";
    $("allBase16").textContent = "—";
    $("methodTabs").innerHTML = "";
    $("stepsMethodDesc").textContent = "Run a conversion to inspect the mathematical step-by-step explanation.";
    $("stepsContent").innerHTML = '<div class="step-note">Ready when you are — try entering <code>25</code> in Decimal or clicking one of the quick examples above.</div>';
    renderBitVisualizer(0n, false);
  }

  function runConversion(options) {
    const opts = options || {};
    const saveToHistory = opts.save !== false;
    const raw = $("numberInput").value;
    const src = Number($("sourceBase").value);
    const dst = Number($("targetBase").value);

    clearInputMessages();

    const result = NC.convert(raw, src, dst);
    if (!result.ok) {
      state.lastConversion = null;
      showInputError(result.error);
      $("savedIndicator").textContent = "";
      $("copyResultBtn").disabled = true;
      $("copyGroupedBtn").disabled = true;
      return null;
    }

    state.lastConversion = result;
    state.activeMethodIndex = 0;
    state.showAllSteps = false;

    if (result.hadLeadingZeros) {
      const noteEl = $("inputNote");
      noteEl.textContent = "Leading zeros normalized: " + result.rawInput + " → " + result.normalizedInput;
      noteEl.hidden = false;
    }

    // Render Route & Result
    $("conversionRoute").innerHTML = badgeHtml(src) + arrowSvg() + badgeHtml(dst);
    $("resultBitCount").textContent = result.bitLength + (result.bitLength === 1 ? " bit" : " bits");
    $("resultEquation").innerHTML = escapeHtml(result.normalizedInput) + "<sub>" + src + "</sub> =";
    $("resultValue").textContent = result.result;
    $("resultValue").classList.remove("is-placeholder");
    $("resultSubscript").textContent = String(dst);
    $("copyResultBtn").disabled = false;
    $("copyGroupedBtn").disabled = false;

    // Render All 4 Bases Snapshot
    $("allBase2").textContent = result.allBases[2];
    $("allBase10").textContent = result.allBases[10];
    $("allBase8").textContent = result.allBases[8];
    $("allBase16").textContent = result.allBases[16];

    // Save to History when requested
    if (saveToHistory) {
      const saved = HM.add(result);
      updateHistoryCounters();
      $("savedIndicator").textContent = saved.added ? "Saved to history" : "Already in history";
      window.setTimeout(() => {
        if ($("savedIndicator").textContent) {
          $("savedIndicator").textContent = "";
        }
      }, 2600);
    }

    // Render Bit Visualizer & Step-by-Step Explanation
    renderBitVisualizer(result.decimalValue, true);
    renderExplanation(result);

    return result;
  }

  /* --------------------------------------------------------------------------
   * Interactive Bit Register Visualizer
   * -------------------------------------------------------------------------- */
  function renderBitVisualizer(decimalValue, isValid) {
    const strip = $("bitStrip");
    const summary = $("bitVizSummary");
    const badge = $("bitWidthBadge");
    const resetBtn = $("bitResetBtn");
    const invertBtn = $("bitInvertBtn");

    if (!isValid) {
      strip.innerHTML = '<div class="bit-viz-disabled">Enter a valid integer to inspect its interactive binary register.</div>';
      summary.textContent = "";
      badge.textContent = "—";
      resetBtn.disabled = true;
      invertBtn.disabled = true;
      return;
    }

    const binStr = decimalValue === 0n ? "0" : decimalValue.toString(2);
    if (binStr.length > MAX_INTERACTIVE_BITS) {
      strip.innerHTML = '<div class="bit-viz-disabled">This integer requires <strong>' + binStr.length + " bits</strong> — too wide for the 16-bit interactive toggle strip, though the exact BigInt conversion and steps above are completely accurate.</div>";
      summary.textContent = "";
      badge.textContent = binStr.length + " bits";
      resetBtn.disabled = true;
      invertBtn.disabled = true;
      return;
    }

    const width = binStr.length <= 8 ? 8 : binStr.length <= 12 ? 12 : 16;
    state.bitWidth = width;
    badge.textContent = width + "-bit view";
    resetBtn.disabled = false;
    invertBtn.disabled = false;

    const padded = binStr.padStart(width, "0");
    let html = "";
    const activeWeights = [];

    for (let i = 0; i < width; i++) {
      const bitIndex = width - 1 - i;
      const bit = padded[i];
      const weight = 1 << bitIndex;
      const isOn = bit === "1";
      if (isOn) activeWeights.push(weight.toLocaleString());

      html +=
        '<button type="button" class="bit-cell' + (isOn ? " bit-on" : "") + '" data-bit-index="' + bitIndex + '" aria-pressed="' + isOn + '" title="Toggle 2^' + bitIndex + " (" + weight + ')">' +
        '<span class="bit-pow">2' + NC.toSuperscript(bitIndex) + "</span>" +
        '<span class="bit-digit">' + bit + "</span>" +
        '<span class="bit-weight">' + weight + "</span>" +
        "</button>";
    }

    strip.innerHTML = html;
    summary.textContent = activeWeights.length > 0
      ? "Active weights: " + activeWeights.join(" + ") + " = " + decimalValue.toString(10)
      : "All bits are 0 → Decimal value = 0";
  }

  function applyBigIntToSimulator(newBigVal) {
    const src = Number($("sourceBase").value);
    const formatted = NC.formatFromBigInt(newBigVal, src);
    $("numberInput").value = formatted;
    runConversion({ save: false });
  }

  /* --------------------------------------------------------------------------
   * Step-by-Step Explanation Renderer
   * -------------------------------------------------------------------------- */
  function renderExplanation(conversion) {
    const tabsEl = $("methodTabs");
    const descEl = $("stepsMethodDesc");
    const contentEl = $("stepsContent");
    const methods = conversion.methods;

    if (state.activeMethodIndex >= methods.length) {
      state.activeMethodIndex = 0;
    }

    // Method tabs (shown when more than one educational approach is available)
    if (methods.length > 1) {
      tabsEl.innerHTML = methods.map((m, idx) =>
        '<button type="button" role="tab" aria-selected="' + (idx === state.activeMethodIndex) + '" class="method-tab' + (idx === state.activeMethodIndex ? " active" : "") + '" data-method-index="' + idx + '">' + escapeHtml(m.label) + "</button>"
      ).join("");
    } else {
      tabsEl.innerHTML = '<span class="badge-soft">' + escapeHtml(methods[0].label) + "</span>";
    }

    const activeMethod = methods[state.activeMethodIndex];
    descEl.textContent = activeMethod.description;

    const htmlParts = activeMethod.stages.map((stage) => renderStage(stage, conversion));
    contentEl.innerHTML = htmlParts.join("");
  }

  function renderStage(stage, conversion) {
    if (stage.type === "identity") {
      return (
        '<div>' +
        '<div class="step-stage-title">' + escapeHtml(stage.title) + "</div>" +
        '<div class="total-banner"><strong>' + escapeHtml(stage.value) + "<sub>" + stage.base + "</sub></strong> = <strong>" + escapeHtml(stage.result) + "<sub>" + stage.base + "</sub></strong></div>" +
        "</div>"
      );
    }

    if (stage.type === "division") {
      const steps = stage.steps;
      const shouldTruncate = !state.showAllSteps && steps.length > STEP_TRUNCATE_LIMIT;
      const visibleSteps = shouldTruncate
        ? steps.slice(0, 20).concat([null], steps.slice(-20))
        : steps;

      let rowsHtml = "";
      visibleSteps.forEach((s) => {
        if (s === null) {
          rowsHtml +=
            '<div class="truncated-toggle-wrap">' +
            "<span>Showing first 20 and last 20 of <strong>" + steps.length + "</strong> division steps for fast rendering.</span>" +
            '<button type="button" class="btn btn-secondary btn-sm" id="toggleAllStepsBtn">Show All Steps</button>' +
            "</div>";
          return;
        }
        const remLabel = stage.targetBase === 16 && s.remainder >= 10
          ? s.remainder + " (" + s.remainderChar + ")"
          : s.remainderChar;
        rowsHtml +=
          '<div class="division-row">' +
          '<span class="step-num">' + s.index + "</span>" +
          '<span class="division-expr">' + escapeHtml(s.dividend) + " &divide; " + s.divisor + " = " + escapeHtml(s.quotient) + "</span>" +
          '<span class="rem-pill">remainder ' + escapeHtml(remLabel) + "</span>" +
          "</div>";
      });

      return (
        "<div>" +
        '<div class="step-stage-title">' + escapeHtml(stage.title) + "</div>" +
        '<div class="division-list">' + rowsHtml + "</div>" +
        '<div class="step-note" style="margin-top:10px;">' + escapeHtml(stage.note) + "</div>" +
        '<div class="total-banner" style="margin-top:10px;">Final result: <strong>' + escapeHtml(stage.result) + "<sub>" + stage.targetBase + "</sub></strong></div>" +
        "</div>"
      );
    }

    if (stage.type === "expansion") {
      const terms = stage.terms;
      const shouldTruncate = !state.showAllSteps && terms.length > STEP_TRUNCATE_LIMIT;
      const visibleTerms = shouldTruncate
        ? terms.slice(0, 20).concat([null], terms.slice(-20))
        : terms;

      let rowsHtml = "";
      visibleTerms.forEach((t) => {
        if (t === null) {
          rowsHtml +=
            '<div class="truncated-toggle-wrap">' +
            "<span>Showing first 20 and last 20 of <strong>" + terms.length + "</strong> positional terms.</span>" +
            '<button type="button" class="btn btn-secondary btn-sm" id="toggleAllStepsBtn">Show All Terms</button>' +
            "</div>";
          return;
        }
        const digitDisplay = t.base === 16 && t.digitValue >= 10
          ? t.digitChar + " (" + t.digitValue + ")"
          : t.digitChar;
        rowsHtml +=
          '<div class="expansion-row">' +
          "<span>" + escapeHtml(digitDisplay) + " &times; " + t.base + escapeHtml(t.powerSup) + " <small style='color:var(--text-muted)'>(weight " + escapeHtml(t.weight) + ")</small></span>" +
          '<span class="expansion-contrib">= ' + escapeHtml(t.contribution) + "</span>" +
          "</div>";
      });

      const sumPreview = terms.length <= 14
        ? terms.map((t) => t.contribution).join(" + ") + " = "
        : "Sum of all " + terms.length + " terms = ";

      return (
        "<div>" +
        '<div class="step-stage-title">' + escapeHtml(stage.title) + "</div>" +
        '<div class="expansion-list">' + rowsHtml + "</div>" +
        '<div class="step-note" style="margin-top:10px;">' + escapeHtml(stage.note) + "</div>" +
        '<div class="total-banner" style="margin-top:10px;">Total = ' + escapeHtml(sumPreview) + "<strong>" + escapeHtml(stage.total) + "<sub>10</sub></strong></div>" +
        "</div>"
      );
    }

    if (stage.type === "grouping") {
      const groups = stage.groups;
      const shouldTruncate = !state.showAllSteps && groups.length > 40;
      const visibleGroups = shouldTruncate
        ? groups.slice(0, 18).concat([null], groups.slice(-18))
        : groups;

      const tilesHtml = visibleGroups.map((g) => {
        if (g === null) {
          return '<div class="group-tile" style="display:grid;place-items:center;"><button type="button" class="btn btn-secondary btn-sm" id="toggleAllStepsBtn">Show All (' + groups.length + ")</button></div>";
        }
        if (stage.direction === "bin-to-radix") {
          const padPart = g.paddedCount > 0 ? '<span class="pad-zero">' + g.fromBits.slice(0, g.paddedCount) + "</span>" : "";
          const realPart = g.fromBits.slice(g.paddedCount);
          return (
            '<div class="group-tile">' +
            '<div class="group-from">' + padPart + escapeHtml(realPart) + "</div>" +
            '<div class="group-arrow">&darr;</div>' +
            '<div class="group-to">' + escapeHtml(g.toChar) + "</div>" +
            (g.note ? '<div class="group-note">' + escapeHtml(g.note) + "</div>" : "") +
            "</div>"
          );
        }
        return (
          '<div class="group-tile">' +
          '<div class="group-from">' + escapeHtml(g.fromChar) + "</div>" +
          '<div class="group-arrow">&darr;</div>' +
          '<div class="group-to">' + escapeHtml(g.toBits) + "</div>" +
          (g.note ? '<div class="group-note">' + escapeHtml(g.note) + "</div>" : "") +
          "</div>"
        );
      }).join("");

      const targetBaseLabel = stage.direction === "radix-to-bin" ? 2 : conversion.targetBase;
      return (
        "<div>" +
        '<div class="step-stage-title">' + escapeHtml(stage.title) + "</div>" +
        '<div class="grouping-grid">' + tilesHtml + "</div>" +
        '<div class="step-note" style="margin-top:10px;">' + escapeHtml(stage.note) + "</div>" +
        '<div class="total-banner" style="margin-top:10px;">Result: <strong>' + escapeHtml(stage.result) + "<sub>" + targetBaseLabel + "</sub></strong></div>" +
        "</div>"
      );
    }

    return "";
  }

  /* --------------------------------------------------------------------------
   * Load Preset Into Simulator
   * -------------------------------------------------------------------------- */
  function loadPreset(sourceBase, targetBase, value) {
    $("sourceBase").value = String(sourceBase);
    $("targetBase").value = String(targetBase);
    $("numberInput").value = String(value);
    updateInputHints();
    navigateTo("simulator");
    runConversion({ save: true });
  }

  /* --------------------------------------------------------------------------
   * Learning Center Widgets
   * -------------------------------------------------------------------------- */
  function buildDigitReferenceTable() {
    const tbody = document.querySelector("#digitRefTable tbody");
    let rows = "";
    for (let i = 0; i <= 15; i++) {
      const bin = i.toString(2).padStart(4, "0");
      const oct = i.toString(8);
      const hex = i.toString(16).toUpperCase();
      rows +=
        '<tr data-ref-dec="' + i + '" title="Click to convert ' + i + ' in the simulator">' +
        "<td>" + i + "</td>" +
        "<td>" + bin + "</td>" +
        "<td>" + oct + "</td>" +
        "<td>" + hex + "</td>" +
        "</tr>";
    }
    tbody.innerHTML = rows;
  }

  function updateRgbDemo() {
    const r = Number($("rgbR").value);
    const g = Number($("rgbG").value);
    const b = Number($("rgbB").value);
    const rh = r.toString(16).toUpperCase().padStart(2, "0");
    const gh = g.toString(16).toUpperCase().padStart(2, "0");
    const bh = b.toString(16).toUpperCase().padStart(2, "0");
    const hex = "#" + rh + gh + bh;

    $("rgbRVal").textContent = r + " (" + rh + "₁₆)";
    $("rgbGVal").textContent = g + " (" + gh + "₁₆)";
    $("rgbBVal").textContent = b + " (" + bh + "₁₆)";
    $("colorPreviewBox").style.backgroundColor = hex;
    $("colorPreviewCode").textContent = hex;
  }

  /* --------------------------------------------------------------------------
   * Interactive Quiz UI
   * -------------------------------------------------------------------------- */
  function showQuizScreen(screen) {
    $("quizSetup").hidden = screen !== "setup";
    $("quizActive").hidden = screen !== "active";
    $("quizSummary").hidden = screen !== "summary";
  }

  function startQuiz() {
    state.quizSession = QM.createSession(state.quizDifficulty, state.quizCount);
    showQuizScreen("active");
    renderCurrentQuestion();
  }

  function renderCurrentQuestion() {
    const s = state.quizSession;
    const q = s.questions[s.currentIndex];
    const srcMeta = NC.getBaseMeta(q.sourceBase);
    const dstMeta = NC.getBaseMeta(q.targetBase);
    const pct = Math.round(((s.currentIndex) / s.questions.length) * 100);

    $("quizProgressLabel").textContent = "Question " + (s.currentIndex + 1) + " of " + s.questions.length;
    $("quizDiffBadge").textContent = s.difficultyLabel;
    $("quizLiveScore").textContent = String(s.score);
    $("quizStreak").textContent = String(s.streak);
    $("quizProgressFill").style.width = pct + "%";

    $("quizRoute").innerHTML = badgeHtml(q.sourceBase) + arrowSvg() + badgeHtml(q.targetBase);
    $("quizPrompt").innerHTML = "Convert <code>" + escapeHtml(q.inputStr) + "</code> from <strong>" + srcMeta.name + "</strong> to <strong>" + dstMeta.name + "</strong>";

    $("quizOptions").innerHTML = q.options.map((opt, idx) =>
      '<button type="button" class="quiz-opt" data-option="' + escapeHtml(opt) + '">' +
      '<span class="opt-key">' + (idx + 1) + "</span>" +
      "<span>" + escapeHtml(opt) + "</span>" +
      "</button>"
    ).join("");

    $("quizFeedback").hidden = true;
    $("quizFeedback").className = "quiz-feedback-box";
    $("nextQuestionBtn").hidden = true;
  }

  function submitQuizOption(chosenValue) {
    const s = state.quizSession;
    if (!s) return;
    const q = QM.answerCurrent(s, chosenValue);
    if (!q) return;

    document.querySelectorAll(".quiz-opt").forEach((btn) => {
      const val = btn.dataset.option;
      btn.disabled = true;
      if (val === q.correctAnswer) {
        btn.classList.add("correct");
      } else if (val === chosenValue && !q.isCorrect) {
        btn.classList.add("wrong");
      }
    });

    $("quizLiveScore").textContent = String(s.score);
    $("quizStreak").textContent = String(s.streak);
    $("quizProgressFill").style.width = Math.round(((s.currentIndex + 1) / s.questions.length) * 100) + "%";

    const fb = $("quizFeedback");
    fb.hidden = false;
    fb.classList.add(q.isCorrect ? "is-correct" : "is-wrong");
    $("quizFeedbackHeadline").textContent = q.isCorrect
      ? "Correct! " + q.inputStr + " (" + NC.getBaseMeta(q.sourceBase).short + ") = " + q.correctAnswer + " (" + NC.getBaseMeta(q.targetBase).short + ")"
      : "Not quite — the correct answer is " + q.correctAnswer + " (" + NC.getBaseMeta(q.targetBase).short + ").";
    $("quizFeedbackExplanation").textContent = q.explanation;

    const nextBtn = $("nextQuestionBtn");
    nextBtn.hidden = false;
    nextBtn.querySelector("span").textContent = s.currentIndex + 1 === s.questions.length ? "View Results" : "Next Question";
  }

  function renderQuizSummary() {
    const s = state.quizSession;
    const sum = QM.summarize(s);
    showQuizScreen("summary");

    $("summaryPercent").textContent = sum.percent + "%";
    $("summaryFraction").textContent = sum.score + " / " + sum.total;
    $("summaryBadge").textContent = sum.badge;
    $("summaryTitle").textContent = sum.title;
    $("summaryMessage").textContent = sum.message + " Best streak: " + sum.bestStreak + ".";

    const ring = $("summaryScoreRing");
    if (sum.percent >= 80) {
      ring.style.borderColor = "var(--success)";
      ring.style.background = "var(--success-bg)";
    } else if (sum.percent >= 50) {
      ring.style.borderColor = "var(--accent)";
      ring.style.background = "var(--accent-glow)";
    } else {
      ring.style.borderColor = "var(--warning)";
      ring.style.background = "var(--warning-bg)";
    }

    $("quizReviewList").innerHTML = s.questions.map((q) => {
      const srcShort = NC.getBaseMeta(q.sourceBase).short;
      const dstShort = NC.getBaseMeta(q.targetBase).short;
      return (
        '<div class="review-item ' + (q.isCorrect ? "ok" : "no") + '">' +
        "<span>Q" + q.index + ": <code>" + escapeHtml(q.inputStr) + "</code> " + srcShort + " &rarr; " + dstShort + "</span>" +
        "<span>" +
        (q.isCorrect
          ? "Your answer: <code>" + escapeHtml(q.selectedAnswer) + "</code>"
          : "You chose <code>" + escapeHtml(q.selectedAnswer) + "</code> &bull; Answer: <code>" + escapeHtml(q.correctAnswer) + "</code>") +
        "</span>" +
        "</div>"
      );
    }).join("");
  }

  /* --------------------------------------------------------------------------
   * Conversion History UI
   * -------------------------------------------------------------------------- */
  function updateHistoryCounters() {
    const total = HM.count();
    $("historyCountBadge").textContent = String(total);
    $("homeHistoryStat").textContent = String(total);
    $("clearHistoryBtn").disabled = total === 0;
  }

  function renderHistory() {
    updateHistoryCounters();
    const total = HM.count();
    const query = $("historySearch").value;
    const baseFilter = $("historyBaseFilter").value;
    const filtered = HM.filter(query, baseFilter);

    $("historyStats").textContent = filtered.length === total
      ? total + (total === 1 ? " record" : " records")
      : filtered.length + " of " + total + " shown";

    const tableWrap = $("historyTableWrap");
    const emptyState = $("historyEmptyState");
    const tbody = $("historyTableBody");

    if (filtered.length === 0) {
      tableWrap.hidden = true;
      emptyState.hidden = false;
      emptyState.querySelector("h4").textContent = total === 0 ? "No conversion history yet" : "No matching records";
      emptyState.querySelector("p").textContent = total === 0
        ? "Successful conversions you run in the simulator will appear here automatically."
        : "Try clearing the search query or changing the base filter.";
      return;
    }

    tableWrap.hidden = false;
    emptyState.hidden = true;

    tbody.innerHTML = filtered.map((item) => {
      return (
        "<tr>" +
        '<td><span class="history-val" title="' + escapeHtml(item.normalizedInput) + '">' + escapeHtml(item.normalizedInput) + "</span></td>" +
        '<td><span class="history-route">' + badgeHtml(item.sourceBase) + arrowSvg() + badgeHtml(item.targetBase) + "</span></td>" +
        '<td><span class="history-val" title="' + escapeHtml(item.result) + '">' + escapeHtml(item.result) + "</span></td>" +
        '<td class="history-time">' + escapeHtml(HM.formatTimestamp(item.timestamp)) + "</td>" +
        '<td class="col-actions">' +
        '<div class="row-actions">' +
        '<button type="button" class="action-icon-btn" data-hist-action="load" data-hist-id="' + escapeHtml(item.id) + '" title="Load into Simulator" aria-label="Load into Simulator">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>' +
        "</button>" +
        '<button type="button" class="action-icon-btn" data-hist-action="copy" data-hist-id="' + escapeHtml(item.id) + '" title="Copy result" aria-label="Copy result">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>' +
        "</button>" +
        '<button type="button" class="action-icon-btn del" data-hist-action="delete" data-hist-id="' + escapeHtml(item.id) + '" title="Delete record" aria-label="Delete record">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>' +
        "</button>" +
        "</div>" +
        "</td>" +
        "</tr>"
      );
    }).join("");
  }

  /* --------------------------------------------------------------------------
   * Event Listeners Wiring
   * -------------------------------------------------------------------------- */
  function bindEvents() {
    // Sidebar & navigation links
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => navigateTo(btn.dataset.section));
    });

    document.querySelectorAll("[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => navigateTo(btn.dataset.goto));
    });

    $("menuToggleBtn").addEventListener("click", () => setSidebarOpen(true));
    $("sidebarCloseBtn").addEventListener("click", () => setSidebarOpen(false));
    $("sidebarBackdrop").addEventListener("click", () => setSidebarOpen(false));

    // Theme toggle
    $("themeToggleBtn").addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });

    // Preset cards (Dashboard & Learning Center)
    document.querySelectorAll("[data-preset-source]").forEach((el) => {
      const activate = () => loadPreset(el.dataset.presetSource, el.dataset.presetTarget, el.dataset.presetValue);
      el.addEventListener("click", activate);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate();
        }
      });
    });

    // Quick example pills inside Simulator
    document.querySelectorAll("[data-ex-val]").forEach((btn) => {
      btn.addEventListener("click", () => {
        loadPreset(btn.dataset.exSrc, btn.dataset.exDst, btn.dataset.exVal);
      });
    });

    // Simulator form
    $("converterForm").addEventListener("submit", (e) => {
      e.preventDefault();
      runConversion({ save: true });
    });

    // Live error clearing when typing
    $("numberInput").addEventListener("input", () => {
      const raw = $("numberInput").value;
      const src = Number($("sourceBase").value);
      if (raw.trim() === "") {
        clearInputMessages();
        return;
      }
      const check = NC.validateInput(raw, src);
      if (check.valid) {
        clearInputMessages();
      } else {
        showInputError(check.error);
      }
    });

    // Changing source or target base re-validates & re-converts smoothly
    $("sourceBase").addEventListener("change", () => {
      updateInputHints();
      if ($("numberInput").value.trim() !== "") {
        runConversion({ save: false });
      }
    });

    $("targetBase").addEventListener("change", () => {
      if ($("numberInput").value.trim() !== "") {
        runConversion({ save: true });
      }
    });

    // Swap systems button (carries valid result over as new input!)
    $("swapBasesBtn").addEventListener("click", () => {
      const btn = $("swapBasesBtn");
      btn.classList.toggle("rotated");

      const oldSrc = $("sourceBase").value;
      const oldDst = $("targetBase").value;
      $("sourceBase").value = oldDst;
      $("targetBase").value = oldSrc;
      updateInputHints();

      if (state.lastConversion && state.lastConversion.ok && state.lastConversion.sourceBase === Number(oldSrc) && NC.validateInput($("numberInput").value, Number(oldSrc)).valid) {
        $("numberInput").value = state.lastConversion.result;
        runConversion({ save: true });
      } else if ($("numberInput").value.trim() !== "") {
        runConversion({ save: false });
      } else {
        renderEmptyResult();
      }
    });

    // Clear button
    $("clearInputBtn").addEventListener("click", () => {
      $("numberInput").value = "";
      state.lastConversion = null;
      clearInputMessages();
      renderEmptyResult();
      $("numberInput").focus();
    });

    // Copy buttons
    $("copyResultBtn").addEventListener("click", () => {
      if (state.lastConversion) copyText(state.lastConversion.result, "result");
    });
    $("copyGroupedBtn").addEventListener("click", () => {
      if (state.lastConversion) copyText(state.lastConversion.groupedResult, "grouped result");
    });

    document.querySelectorAll("[data-copy-base]").forEach((card) => {
      card.addEventListener("click", () => {
        if (!state.lastConversion) return;
        const b = Number(card.dataset.copyBase);
        const val = state.lastConversion.allBases[b];
        copyText(val, NC.getBaseMeta(b).name + " value");
      });
    });

    // Interactive bit toggles (delegated)
    $("bitStrip").addEventListener("click", (e) => {
      const cell = e.target.closest(".bit-cell");
      if (!cell || !state.lastConversion) return;
      const bitIndex = BigInt(cell.dataset.bitIndex);
      const nextVal = state.lastConversion.decimalValue ^ (1n << bitIndex);
      applyBigIntToSimulator(nextVal);
    });

    $("bitResetBtn").addEventListener("click", () => applyBigIntToSimulator(0n));

    $("bitInvertBtn").addEventListener("click", () => {
      if (!state.lastConversion) return;
      const mask = (1n << BigInt(state.bitWidth)) - 1n;
      const inverted = state.lastConversion.decimalValue ^ mask;
      applyBigIntToSimulator(inverted);
    });

    // Step-by-step method tabs & truncate toggle
    $("methodTabs").addEventListener("click", (e) => {
      const tab = e.target.closest(".method-tab");
      if (!tab || !state.lastConversion) return;
      state.activeMethodIndex = Number(tab.dataset.methodIndex);
      state.showAllSteps = false;
      renderExplanation(state.lastConversion);
    });

    $("stepsContent").addEventListener("click", (e) => {
      if (e.target.closest("#toggleAllStepsBtn") && state.lastConversion) {
        state.showAllSteps = true;
        renderExplanation(state.lastConversion);
      }
    });

    // Learning Center reference table row click
    document.querySelector("#digitRefTable tbody").addEventListener("click", (e) => {
      const row = e.target.closest("tr[data-ref-dec]");
      if (!row) return;
      loadPreset(10, 2, row.dataset.refDec);
    });

    // Learning Center RGB sliders
    ["rgbR", "rgbG", "rgbB"].forEach((id) => {
      $(id).addEventListener("input", updateRgbDemo);
    });

    // Quiz setup controls
    document.querySelectorAll(".diff-card").forEach((card) => {
      card.addEventListener("click", () => {
        state.quizDifficulty = card.dataset.difficulty;
        document.querySelectorAll(".diff-card").forEach((c) => c.classList.toggle("active", c === card));
      });
    });

    document.querySelectorAll(".count-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        state.quizCount = Number(pill.dataset.qcount);
        document.querySelectorAll(".count-pill").forEach((p) => p.classList.toggle("active", p === pill));
      });
    });

    $("startQuizBtn").addEventListener("click", startQuiz);

    $("quizOptions").addEventListener("click", (e) => {
      const btn = e.target.closest(".quiz-opt");
      if (!btn || btn.disabled) return;
      submitQuizOption(btn.dataset.option);
    });

    $("nextQuestionBtn").addEventListener("click", () => {
      if (!state.quizSession) return;
      const next = QM.nextQuestion(state.quizSession);
      if (next) {
        renderCurrentQuestion();
      } else {
        renderQuizSummary();
      }
    });

    $("quitQuizBtn").addEventListener("click", () => showQuizScreen("setup"));
    $("restartQuizBtn").addEventListener("click", startQuiz);
    $("changeDiffBtn").addEventListener("click", () => showQuizScreen("setup"));

    // History search, filter & actions
    $("historySearch").addEventListener("input", renderHistory);
    $("historyBaseFilter").addEventListener("change", renderHistory);

    $("clearHistoryBtn").addEventListener("click", () => {
      $("clearHistoryConfirm").hidden = false;
    });
    $("cancelClearHistoryBtn").addEventListener("click", () => {
      $("clearHistoryConfirm").hidden = true;
    });
    $("confirmClearHistoryBtn").addEventListener("click", () => {
      HM.clear();
      $("clearHistoryConfirm").hidden = true;
      renderHistory();
      showToast("All conversion history cleared", "success");
    });

    $("historyTableBody").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-hist-action]");
      if (!btn) return;
      const id = btn.dataset.histId;
      const action = btn.dataset.histAction;
      const record = HM.loadAll().find((item) => item.id === id);

      if (action === "delete") {
        HM.remove(id);
        renderHistory();
        showToast("Record deleted", "success");
      } else if (action === "copy" && record) {
        copyText(record.result, "result");
      } else if (action === "load" && record) {
        loadPreset(record.sourceBase, record.targetBase, record.normalizedInput);
      }
    });

    // Global keyboard shortcuts (Escape closes mobile drawer, 1-4 / Enter in quiz)
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        setSidebarOpen(false);
        return;
      }

      if (state.activeSection === "quiz" && !$("quizActive").hidden && state.quizSession) {
        const currentQ = state.quizSession.questions[state.quizSession.currentIndex];
        if (currentQ && currentQ.selectedAnswer === null && ["1", "2", "3", "4"].includes(e.key)) {
          const idx = Number(e.key) - 1;
          const opt = currentQ.options[idx];
          if (opt !== undefined) {
            submitQuizOption(opt);
          }
        } else if (e.key === "Enter" && !$("nextQuestionBtn").hidden) {
          e.preventDefault();
          $("nextQuestionBtn").click();
        }
      }
    });
  }

  /* --------------------------------------------------------------------------
   * Initialization
   * -------------------------------------------------------------------------- */
  function init() {
    initTheme();
    updateInputHints();
    buildDigitReferenceTable();
    updateRgbDemo();
    updateHistoryCounters();
    bindEvents();

    // Run initial demonstration conversion (25 Dec -> Bin) without polluting empty history
    runConversion({ save: false });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
