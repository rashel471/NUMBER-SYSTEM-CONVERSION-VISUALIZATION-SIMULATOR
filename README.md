# Number System Conversion & Visualization Simulator (RadixLab)

An interactive, browser-based educational web application demonstrating exact conversions between **Binary (Base 2)**, **Decimal (Base 10)**, **Octal (Base 8)**, and **Hexadecimal (Base 16)** with step-by-step explanations, live bit toggles, quizzes, and `localStorage` history.

---

## Easiest Ways to Run (Pick Any One)

All commands run directly inside `d:\Number System Conversion Simulator`:

1. **Double-click** [start.bat](start.bat) — starts `http://localhost:8000` and opens your browser automatically.
2. **Or run `npm run dev`** in PowerShell (zero dependencies, no `npm install` needed!):
   ```powershell
   npm run dev
   ```
   Then open **http://localhost:8000**.
3. **Or with Python:**
   ```powershell
   python -m http.server 8000
   ```
   Then open **http://localhost:8000**.
4. **Or double-click** [index.html](index.html) directly (works 100% offline with no server).

---

## Project Structure

```text
Number System Conversion Simulator/
├── index.html          # Main app (all 6 views)
├── css/
│   └── style.css       # Dark/Light theme & responsive styles
├── js/
│   ├── converter.js    # BigInt conversion engine & step builders
│   ├── history.js      # localStorage conversion history
│   ├── quiz.js         # Dynamic quiz generator & scoring
│   └── main.js         # UI controller & bit visualizer
├── server.js           # Tiny zero-dependency Node static server
├── package.json        # Enables `npm run dev` with zero packages
├── start.bat           # One-click Windows launcher
└── README.md           # Documentation
```

---

## Features

- All **12 directed conversions** across Binary, Decimal, Octal, and Hexadecimal using exact JavaScript `BigInt`.
- **Step-by-step explanations** (repeated division, positional expansion, 3-bit / 4-bit grouping, and *Via Decimal* / *Via Binary* toggle tabs).
- **Interactive 8 / 12 / 16-bit Register Visualizer** (click bits to toggle `0`/`1`, `All 0`, `Invert`).
- **Learning Center** with concept cards, `0–15` digit table, live **RGB Hex color demo**, and Unix `chmod` octal breakdown.
- **Practice Quiz** (Beginner, Intermediate, Advanced) with randomized questions, smart distractors, instant feedback, and keyboard shortcuts (`1–4`, `Enter`).
- **Persistent Conversion History** (`localStorage`) with search, filter, reload, copy, delete, and inline clear-all confirmation.
- **Dark / Light theme toggle**, responsive mobile drawer, and editable Developer Info section in `index.html`.
