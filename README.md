# FocusQuest

A mobile-ready, Dark & Light mode **Smart Focus, Top 3 To-Do & Brain Games** web app built with plain HTML, CSS, and JavaScript. FocusQuest pairs a calm **"Today's Top 3"** priority workflow and **Focus Sprint Studio** with gamified XP, daily streaks, General Knowledge quizzes, and voice-enabled communication training.

**Live Demo:** [https://demo-theta-one-99.vercel.app](https://demo-theta-one-99.vercel.app)

## Features

- **Responsive Bento Dashboard & Theme Toggle:** Full-screen Bento Grid layout for desktop (sidebar navigation) and mobile (bottom navigation bar) with persistent **Dark & Light mode** (`focusquest_theme`) and keyboard shortcuts (`1`–`5` views, `/` quick-add).
- **Today's Top 3 + Backlog + Smart Brain Dump:**
  - Pin up to 3 must-do priorities (`+25 XP` each) with time estimates (`15m`–`60m`) while keeping extra tasks in a searchable, filterable Backlog (`+10 XP` each).
  - **Smart Brain Dump:** Paste messy multi-line or comma-separated notes to auto-organize urgent items into Top 3 and the rest into Backlog.
  - **Subtasks & Morning Check-In:** Add checklist steps inside tasks and triage unfinished Top 3 items from earlier days.
  - **Task-to-Prompt Coach:** Tasks mentioning *viva*, *pitch*, *email*, or *quiz* display a shortcut chip into the matching Brain Game.
- **Focus Sprint Studio & Earned 2× Brain Break:**
  - Pomodoro timer (`15m`, `25m`, `45m`, and `5m Break`) with task linking and synthesized offline Web Audio soundscapes (*Warm Brown Noise* and *Soft Rain*).
  - Finishing a work sprint awards `+30 XP` and unlocks a **2× XP Brain Break Token** for your next Brain Game.
- **Brain Games & Viva Simulator:**
  - **GK Quiz:** 5-question rounds across *Science*, *Geography*, *Tech*, and *World & History* (`20` built-in questions) with repeat-safe XP scoring.
  - **Say It Better:** Real-world team, study, and mentor communication scenarios (`+15 XP`).
  - **60s Prompt & Viva Coach:** `01:00` timer, text-to-speech prompt reader (`🔊 Listen`), live browser speech dictation (`🎙 Voice Mic`), and instant pacing/filler-word feedback (`+20 XP`).
- **Daily Quests, Analytics & Portability:**
  - Complete 3 daily quests for `+50 XP` and a **Streak Freeze**.
  - **30-Day Activity Heatmap**, Skill Breakdown bars, 6 unlockable badges, **Shareable Focus Card (PNG)** generator, and **JSON Export/Import**.
- **Offline PWA Ready:** Includes `manifest.webmanifest`, `icon.svg`, and `sw.js` Service Worker caching.

## Project Structure

```text
.
├── index.html             # Responsive Bento shell, views, and edit modal
├── styles.css             # Dark & Light Bento Dashboard styles
├── data.js                # GK questions, communication scenarios, and prompts
├── app.js                 # Pure state/analytics helpers + UI controller
├── sw.js                  # Offline PWA Service Worker
├── icon.svg               # Vector PWA icon
├── manifest.webmanifest   # Standalone PWA metadata
├── tests/
│   └── app.test.js        # Unit tests using Node's built-in assert module
├── package.json           # Project metadata and test script
├── LICENSE                # MIT License
└── README.md
```

## Getting Started

No build step or external dependencies are required.

```bash
npx serve .
```
Or with Python:
```bash
python -m http.server 8080
```
Then visit `http://localhost:8080` in Chrome or Edge.

## Running Tests

Requires Node.js (tested on Node 24+):

```bash
npm test
```

## Deploying to Vercel

```bash
npx vercel --prod
```

## License

This project is licensed under the [MIT License](LICENSE).
