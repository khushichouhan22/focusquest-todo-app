# FocusQuest

A mobile-ready, dark-mode **To-Do & Brain Games** web app built with plain HTML, CSS, and JavaScript. FocusQuest pairs a calm **"Today's Top 3"** priority workflow with gamified XP, daily streaks, General Knowledge quizzes, and short communication mini-games.

**Live Demo:** [https://demo-theta-one-99.vercel.app](https://demo-theta-one-99.vercel.app)

## Features

- **Curved Arc Wheel Hub:** Mobile-first dark obsidian & pastel lavender UI with an interactive arc selector supporting touch swipe, mouse wheel, click, and keyboard (`ArrowUp` / `ArrowDown` / `Enter`) navigation.
- **Today's Top 3 + Backlog:** Pin up to 3 must-do priorities (`+25 XP` each) while keeping extra tasks in a filterable Backlog (`+10 XP` each), with automatic overflow fallback and `localStorage` persistence.
- **Gamification:** Earn XP across tasks and mini-games, level up every `100 XP` (*Starter → Focused → Achiever → Builder → Master → Legend*), and maintain a local-date daily streak.
- **General Knowledge (GK) Quiz:** 5-question rounds across *Science*, *Geography*, *Tech*, and *World & History* (`20` built-in questions) with instant feedback and explanations (`+10 XP` per correct answer).
- **Short Communication Games:**
  - **Say It Better:** Pick the clearest, kindest response for everyday team and study scenarios (`+15 XP`).
  - **60-Second Prompt:** Quick speaking/writing challenges with a `01:00` countdown timer, scratchpad notes, and a 3-point self-check (`+20 XP`).
- **Mobile & PWA Ready:** Uses `100dvh`, `safe-area-inset` padding, `16px` mobile inputs, and `manifest.webmanifest` so you can add it to your phone's Home Screen.

## Project Structure

```text
.
├── index.html             # App shell, arc wheel hub, and feature screens
├── styles.css             # Dark obsidian + pastel lavender mobile-first styles
├── data.js                # GK questions, communication scenarios, and prompts
├── app.js                 # Pure state/gamification helpers + UI controller
├── manifest.webmanifest   # Standalone PWA metadata for mobile home screen
├── tests/
│   └── app.test.js        # Unit tests using Node's built-in assert module
├── package.json           # Project metadata and test script
├── LICENSE                # MIT License
└── README.md
```

## Getting Started

No build step or external dependencies are required.

### Option 1: Open Directly
Open `index.html` in any modern browser.

### Option 2: Run a Local Server (Great for Mobile Testing)
```bash
npx serve .
```
Or with Python:
```bash
python -m http.server 8080
```
Then visit `http://localhost:8080` on your PC, or `http://<your-pc-local-ip>:8080` on your phone over the same Wi-Fi.

## Running Tests

Requires Node.js (tested on Node 24+):

```bash
npm test
```

## Deploying to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import `khushichouhan22/focusquest-todo-app`, **or**
2. Run from the terminal:
   ```bash
   npx vercel login
   npx vercel --prod
   ```

## License

This project is licensed under the [MIT License](LICENSE).
