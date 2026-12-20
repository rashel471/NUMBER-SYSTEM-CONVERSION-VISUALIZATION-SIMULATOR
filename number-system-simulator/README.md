# Number System Conversion & Visualization Simulator (RadixLab)

A modern, interactive, browser-based educational web application designed as a university-level software engineering project. **RadixLab** demonstrates exact conversions between **Binary (Base 2)**, **Decimal (Base 10)**, **Octal (Base 8)**, and **Hexadecimal (Base 16)** using step-by-step mathematical explanations, interactive bit visualization, self-assessment quizzes, and persistent conversion history.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Objectives](#objectives)
3. [Features](#features)
4. [Technologies Used](#technologies-used)
5. [System Requirements](#system-requirements)
6. [Installation Instructions](#installation-instructions)
7. [How to Run the Project](#how-to-run-the-project)
8. [Project Structure](#project-structure)
9. [Conversion Algorithms Explained](#conversion-algorithms-explained)
10. [Quality & Testing Checklist](#quality--testing-checklist)
11. [Future Improvements](#future-improvements)

---

## Project Overview

Standard base converters simply return a final answer without helping learners understand *how* the conversion works. **RadixLab** bridges that gap by pairing an arbitrary-precision (`BigInt`) conversion engine with transparent, interactive educational tools:

- Repeated division remainders read bottom-to-top
- Positional weight expansion (`digit × baseⁿ`)
- Direct 3-bit and 4-bit grouping shortcuts (plus optional *Via Decimal* comparison tabs)
- An interactive binary bit register where clicking any bit flips `0`/`1` in real time

The application runs **100% locally in the browser** with zero frameworks, no backend server, no database, and no external APIs required.

---

## Objectives

- Build an accurate, zero-dependency simulator covering all **12 directed conversions** across bases `2`, `8`, `10`, and `16`.
- Prevent IEEE-754 floating-point precision loss on large integers by performing all arithmetic with JavaScript `BigInt`.
- Provide beginner-friendly, mathematically rigorous step-by-step explanations.
- Reinforce learning through a structured **Learning Center** and a dynamically generated **Practice Quiz**.
- Maintain clean, modular, readable code suitable for university students to explain, maintain, and extend.
- Deliver a responsive, accessible UI supporting both **Dark** and **Light** themes.

---

## Features

- **Home Dashboard:** Welcoming overview with four clickable number system cards (Binary, Decimal, Octal, Hexadecimal), live stats, and quick-access navigation buttons.
- **Main Conversion Simulator:**
  - All 12 directed conversion pairs (plus same-base identity handling).
  - Source/Target dropdowns, **Swap Systems** button (carries the valid result directly into the input), **Clear**, **Copy Result**, and **Copy Grouped** buttons.
  - Instant multi-base snapshot showing the converted value in all four bases simultaneously.
  - Strict base-aware input validation (rejects invalid digits, spaces, signs, and fractional points with clear explanations).
  - Case-insensitive hexadecimal support (`a–f` and `A–F`), leading-zero normalization, and accurate zero handling.
  - Arbitrary-length integer conversion using `BigInt` (e.g., 64-bit max `18446744073709551615`).
  - Integer-only mode clearly indicated in the UI.
- **Interactive Bit Register Visualizer:** Toggleable 8-bit, 12-bit, or 16-bit strip showing powers of two (`2⁰`–`2¹⁵`), live active-weight summation, *All 0*, and *Invert* controls.
- **Step-by-Step Mathematical Explanations:**
  - Repeated division steps for Decimal → Binary/Octal/Hex.
  - Positional expansion steps for Binary/Octal/Hex → Decimal.
  - Method switcher tabs (`3-Bit Grouping` / `Via Decimal`, `4-Bit Grouping` / `Via Decimal`, `Via Binary (Bridge)` / `Via Decimal`).
  - Automatic truncation with a **Show All Steps** toggle for very large integers.
- **Learning Center:**
  - Core explanations: number system, base/radix, Binary, Decimal, Octal, Hexadecimal, and why computers use multiple bases.
  - Quick-reference conversion rules table.
  - Interactive `0–15` digit comparison table (click any row to load into the simulator).
  - Live interactive **Hex RGB Color** slider demo and Unix `chmod` octal breakdown.
- **Interactive Practice Quiz:**
  - 3 difficulty levels: **Beginner** (`0–31`), **Intermediate** (`16–255`, all 12 pairs), and **Advanced** (`256–4095`).
  - Configurable length (`5`, `10`, or `15` questions).
  - Dynamically generated questions and plausible, unique distractors (zero hardcoded questions).
  - Instant feedback, live score & streak counters, step-by-step explanations, keyboard shortcuts (`1–4` to answer, `Enter` for next), end-of-quiz review, and **Restart Quiz**.
- **Conversion History (`localStorage`):**
  - Automatically saves successful conversions with input, source/target bases, result, and formatted date/time.
  - Search and base filtering, click-to-reload into simulator, copy result, delete individual record, and **Clear All History** with an inline confirmation bar.
  - Persists across browser refreshes.
- **Theme Switching & Responsiveness:**
  - Dark Navy/Charcoal default and crisp Light mode toggle persisted in `localStorage`.
  - Mobile-friendly layout with collapsible navigation drawer and ARIA accessibility.
- **About & Developer Info:** Project summary and clearly marked editable placeholder fields for academic submission.

---

## Technologies Used

- **HTML5** — Semantic structure, accessible forms, ARIA live regions.
- **CSS3** — Custom properties (design tokens), Flexbox/Grid layouts, keyframe animations, responsive media queries, Dark/Light themes.
- **Vanilla JavaScript (ES2020)** — Modular architecture using classic scripts (works directly over `file://` without ES module CORS issues) and native `BigInt`.
- **Browser LocalStorage API** — Persistent conversion history and theme preference.

---

## System Requirements

- Any modern web browser supporting ES2020 `BigInt` and `localStorage`:
  - Google Chrome 67+
  - Microsoft Edge 79+
  - Mozilla Firefox 68+
  - Safari 14+
- Operating System: Windows, macOS, Linux, Android, or iOS.
- No Node.js, Python, build tools, or internet connection required.

---

## Installation Instructions

1. Download or clone the project folder to your computer:
   ```bash
   git clone https://github.com/username/number-system-simulator.git
   ```
   *(Replace the URL with your own repository if hosting on GitHub.)*
2. Verify that all files exist inside `number-system-simulator/` following the structure below.

---

## How to Run the Project

### Option 1: Direct Open (Recommended & Simplest)
1. Open the `number-system-simulator` folder.
2. Double-click **`index.html`** to launch it directly in your default web browser.

> Because the project uses classic `<script>` tags rather than ES modules or `fetch()`, every feature works offline over `file://` with zero CORS errors.

### Option 2: Local Static Server (Optional)
If you prefer serving over `localhost` (e.g., for VS Code Live Server):
- Open the folder in VS Code and click **Go Live**, **or**
- Run Python's built-in server from inside `number-system-simulator/`:
  ```bash
  python -m http.server 8000
  ```
  Then visit `http://localhost:8000`.

---

## Project Structure

```text
number-system-simulator/
│
├── index.html          # Semantic HTML5 layout for all 6 views
├── css/
│   └── style.css       # Design tokens, Dark/Light themes, responsive styles
├── js/
│   ├── converter.js    # BigInt conversion engine, validation & step builders
│   ├── history.js      # LocalStorage persistence, search & filter helpers
│   ├── quiz.js         # Dynamic question generator, distractors & scoring
│   └── main.js         # UI controller, event handling & visualization rendering
│
└── README.md           # Project documentation
```

---

## Conversion Algorithms Explained

| Direction | Algorithm | Core Idea |
| :--- | :--- | :--- |
| **Decimal → Binary / Octal / Hex** | Repeated Division | Repeatedly divide the integer by target base `b` using `BigInt` (`/` and `%`) until the quotient is `0`. Read remainders bottom-to-top. |
| **Binary / Octal / Hex → Decimal** | Positional Weight Expansion | Parse each digit `dᵢ` using `Value = Σ (dᵢ × bⁱ)` from right (`i = 0`) to left. |
| **Binary ↔ Octal** | Direct 3-Bit Grouping | Since `8 = 2³`, group bits in threes from right to left (or expand each octal digit into 3 bits). Optional *Via Decimal* tab included. |
| **Binary ↔ Hexadecimal** | Direct 4-Bit Grouping | Since `16 = 2⁴`, group bits in fours (nibbles) from right to left (or expand each hex digit into 4 bits). Optional *Via Decimal* tab included. |
| **Octal ↔ Hexadecimal** | Bridge via Binary (or Decimal) | Expand source digits to binary, then regroup into target bit width — or convert through base 10 via the toggle tab. |

### Why `BigInt`?
Standard JavaScript `Number` values lose integer precision above `2⁵³ − 1` (`9,007,199,254,740,991`). Using `BigInt` allows **exact** conversions for 64-bit, 128-bit, and arbitrarily large integers.

---

## Quality & Testing Checklist

Use the following manual test cases to verify the simulator:

- [x] **Decimal → Binary:** `25` → `11001` (5 division steps)
- [x] **Binary → Decimal:** `1101` → `13` (`8 + 4 + 0 + 1`)
- [x] **Decimal → Hexadecimal:** `255` → `FF`
- [x] **Octal → Binary:** `755` → `111101101`
- [x] **Hexadecimal → Octal:** `DEAD` → `157255` (via binary bridge & via decimal)
- [x] **Case-insensitive Hex:** `dead` → same result as `DEAD`
- [x] **Zero Handling:** `0` in every base converts to `0`
- [x] **Leading Zeros:** `00101` (Binary) → normalized to `101` → `5` (Decimal)
- [x] **Large Integer (64-bit Max):** `18446744073709551615` (Dec) → `FFFFFFFFFFFFFFFF` (Hex)
- [x] **Invalid Inputs Rejected:** `2` in Binary, `8` in Octal, `G` in Hex, `-5`, `10.5`, empty input
- [x] **History Persistence:** Convert values, refresh the browser, confirm records remain
- [x] **Quiz Functionality:** Test Beginner, Intermediate, and Advanced levels + restart
- [x] **Theme Switching:** Toggle Dark/Light mode and confirm persistence after refresh
- [x] **Mobile Responsiveness:** Resize below `860px` and `600px` to verify drawer & stacked grids

---

## Future Improvements

- Support for **fractional numbers** (fixed-point binary/octal/hex expansion with precision limit).
- Support for **signed representations** (Sign-Magnitude, 1's Complement, and 2's Complement).
- Export conversion history to **CSV** or **JSON** files.
- Animated step-by-step playback slider showing one division/grouping step at a time.
- Configurable quiz timer and custom base-pair selection.

---

## Customization for Submission

Open `index.html` and scroll to the **Developer Information** card inside the `#view-about` section to replace the bracketed placeholders (`[Your Full Name]`, `[ID-2026-0001]`, university, course, email, and repository link) with your details.
