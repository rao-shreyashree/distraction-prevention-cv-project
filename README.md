# FocusGuard — AI Distraction Detection System

> **Stay Focused. Let AI Handle the Distractions.**

FocusGuard is a real-time, browser-native distraction detection platform built with React, MediaPipe, TensorFlow.js, and the Web Audio API. Three independent AI pipelines run simultaneously in your browser — no backend, no server uploads, no account required. Every byte of video and audio stays on your device.

---

## ✨ Features

| Feature | Technology | What it does |
|---|---|---|
| **Eye & Gaze Tracking** | MediaPipe Face Mesh | Detects eye closure (EAR algorithm), gaze deviation, face absence |
| **Phone Detection** | TensorFlow COCO-SSD | Identifies a mobile phone in the camera frame within ~1.5 s |
| **Noise Detection** | Web Audio API | Computes RMS volume, smooths it, flags disruptive ambient noise |
| **Focus Score** | Reflex Engine | 0–100 score that decays on distraction and recovers over time |
| **Alert System** | React state | Centre overlay + corner toast notifications + subtle beep |
| **Analytics** | Chart.js | Live focus score timeline, per-type breakdown, session efficiency |
| **Achievements** | localStorage | 6 unlockable milestones persisted across sessions |
| **Session History** | localStorage | Rolling 50-session log with streak tracking |
| **Sensitivity Control** | Preset system | Low / Medium / High — adjusts all thresholds live |
| **Debug Overlay** | Canvas API | Attention heatmap trail, live EAR / gaze / noise readouts |

---

## 🔒 Privacy

FocusGuard is **fully client-side**. It uses:

- `getUserMedia` — camera and microphone access via WebRTC
- `MediaPipe FaceMesh` — WASM running locally in the browser
- `TensorFlow.js` — model weights downloaded once, cached by browser
- `Web Audio API` — microphone stream tapped locally, never transmitted
- `localStorage` — session history stored on your device only

**Zero video frames, audio samples, or behavioral data are ever sent to any server.**

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** ≥ 18.0  
- **npm** ≥ 9.0  
- A browser with camera and microphone access (Chrome or Edge recommended for best MediaPipe support)

### 1. Clone & Install

```bash
git clone https://github.com/rao-shreyashree/focusguard.git
cd focusguard
npm install
```

### 2. Start Development Server

```bash
npm run dev
```

Opens at **http://localhost:3000** automatically.

> **Important:** The app requires HTTPS or localhost to access the camera. `npm run dev` uses localhost so it works out of the box.

---

## 🧪 Testing the App

### Manual test flow (5 minutes)

Once the app is running at `localhost:3000`:

```
1. Landing page loads  →  Click "START FOCUS SESSION"
2. Browser asks for camera + mic permission  →  Allow both
3. Dashboard loads with your webcam feed
4. Wait ~3s for MediaPipe to initialise (scan line will appear on feed)
5. Test each detector:
```

| Test | How to trigger |
|---|---|
| **Eye detection** | Close your eyes and hold for ~2 seconds |
| **Face absent** | Move out of frame or cover the camera for ~2 seconds |
| **Phone detection** | Hold a phone in view of the camera for ~3 seconds |
| **Noise detection** | Clap loudly or play loud audio near the mic for ~2 seconds |

Each trigger should:
- Flash the **alert overlay** in the centre of the screen
- Show a **toast notification** in the top-right corner
- Cause the **webcam border to flash red** and shake
- Drop the **focus score** in the right panel
- Add an entry to the **distraction log**

### Sensitivity testing

Change sensitivity in the right panel:
- **LOW** — requires longer, more sustained distractions to fire
- **HIGH** — fires faster; useful for testing quickly

### Analytics tab

Click **ANALYTICS** in the top nav after causing a few distractions. You should see:
- Focus score line chart with your session data
- Per-type distraction bars
- Achievement cards (Iron Focus and Phone-Free may unlock early)

### History tab

Click **END SESSION** → **Save & Exit**, then start a new session. Check **HISTORY** — your previous session should appear with score, duration, and distraction count.

### Debug overlay

In the SESSION tab, click the **🔬 DEBUG** button below the webcam. This enables:
- Amber attention heatmap trail following your nose position
- Live EAR / gaze deviation / noise level / phone readouts in the corner

---

## 📁 Project Structure

```
focusguard/
│
├── public/
│   └── favicon.svg             SVG favicon (gradient hexagon)
│
├── src/
│   │
│   ├── index.js                Entry point — imports CSS, mounts React root
│   ├── App.jsx                 Root component — page router (landing ↔ session)
│   │
│   ├── pages/
│   │   ├── LandingPage.jsx     Hero page: features, how-it-works, privacy, CTA
│   │   └── FocusSession.jsx    Full dashboard: session / analytics / history tabs
│   │
│   ├── components/
│   │   │
│   │   ├── alerts/
│   │   │   ├── AlertToast.jsx        Slide-in corner toast with progress bar
│   │   │   ├── AlertOverlay.jsx      Full-screen centre pop-up with backdrop blur
│   │   │   └── AlertSystem.jsx       Composes both; manages toast queue (max 4)
│   │   │
│   │   ├── camera/
│   │   │   ├── CameraFeed.jsx        Webcam panel: video + canvas + scan line + pills
│   │   │   ├── StatusIndicator.jsx   Floating chip: FOCUSED / DISTRACTED / LOOKING AWAY
│   │   │   └── DetectionOverlay.jsx  Debug: attention heatmap + live metric readouts
│   │   │
│   │   ├── dashboard/
│   │   │   ├── FocusScoreRing.jsx    Animated SVG arc gauge (green → amber → rose)
│   │   │   ├── StatCard.jsx          StatCard + DistBar + StatRow reusable components
│   │   │   ├── AnalyticsDashboard.jsx Chart.js timeline + breakdown + achievements
│   │   │   └── SessionSummaryModal.jsx End-of-session modal with full stats
│   │   │
│   │   └── layout/
│   │       ├── Navbar.jsx            Sticky top bar: logo + timer + tabs + controls
│   │       ├── SessionTimer.jsx      Live MM:SS timer with pulsing red dot
│   │       └── MainLayout.jsx        Page shell with CSS blob background (no canvas)
│   │
│   ├── hooks/
│   │   ├── useFocusTimer.js          Session elapsed time — pause / resume / reset
│   │   ├── useDistractionCounter.js  Count map, log, breakdown %, efficiency score
│   │   ├── useFocusScore.js          Score state, history sampling, alert visibility
│   │   └── useDetection.js           Master hook — wires engines to all sibling hooks
│   │
│   ├── features/
│   │   ├── detection/
│   │   │   ├── DetectionEngine.js    Orchestrator: owns MediaStream + RAF loop
│   │   │   ├── faceTracking.js       MediaPipe Face Mesh → EAR, gaze, iris, nose
│   │   │   ├── phoneDetection.js     TF COCO-SSD, throttled every 45 frames (~1.5s)
│   │   │   └── noiseDetection.js     Web Audio RMS + smoothing + wave band export
│   │   │
│   │   └── reflex/
│   │       └── ReflexEngine.js       Stateful brain: thresholds, cooldowns, score,
│   │                                 achievements, session summary
│   │
│   ├── services/
│   │   ├── soundManager.js           Web Audio synthesis — no audio files needed
│   │   └── detectionStateManager.js  localStorage: 50-session history, streaks, prefs
│   │
│   ├── utils/
│   │   ├── timeUtils.js              formatTime, formatDurationMs, todayISO, …
│   │   └── scoreUtils.js             scoreColor, scoreLabel, gaugeOffset, DISTRACTION_META
│   │
│   └── styles/
│       ├── global.css                CSS variables, resets, fonts, utility classes
│       ├── animations.css            All @keyframes in one file — named + utility classes
│       ├── dashboard.css             Session grid, log entries, sensitivity buttons
│       └── overlays.css             Alert overlay, toasts, modal, backdrop styles
│
├── index.html                       HTML shell — loads CDN scripts for TF.js + MediaPipe
├── package.json
├── vite.config.js                    COOP/COEP headers for MediaPipe WASM
├── .gitignore
└── README.md
```

---

## 🧠 Architecture & Data Flow

```
  Browser Tab
  ─────────────────────────────────────────────────────────
  getUserMedia() ──► MediaStream (video + audio)
        │
        ├──► faceTracking.js      MediaPipe Face Mesh
        │      └── EAR, gaze, iris, nose tip
        │
        ├──► phoneDetection.js    TF.js COCO-SSD (every ~1.5s)
        │      └── bounding boxes, confidence scores
        │
        └──► noiseDetection.js    Web Audio AnalyserNode
               └── smoothed RMS, voice probability, wave bands
                         │
                         ▼
              DetectionEngine.js   (requestAnimationFrame loop)
              emits DetectionSignal every frame
                         │
                         ▼
              ReflexEngine.js      (stateful brain)
              ├── duration thresholds  (e.g. eyes closed 1.8s)
              ├── per-type cooldowns   (e.g. no face alert for 5s)
              ├── focus score model    (decay + 0.4pt/s recovery)
              └── achievement checker
                    │
          ┌─────────┴──────────┐
          ▼                    ▼
    onDistraction()      onFocusUpdate()
          │                    │
          ▼                    ▼
    useDetection.js  (React bridge hook)
    ├── useFocusTimer
    ├── useDistractionCounter
    ├── useFocusScore
    └── exposes all state to FocusSession.jsx
```

---

## ⚙️ Sensitivity Presets

All thresholds are centralised in `DetectionEngine.js`:

| Threshold | Low | Medium | High |
|---|---|---|---|
| EAR (eye close) | 0.15 | 0.20 | 0.26 |
| Face absent (ms) | 3500 | 2000 | 1200 |
| Gaze deviation | 0.42 | 0.30 | 0.20 |
| Noise level | 0.48 | 0.30 | 0.18 |
| Noise duration (ms) | 2500 | 2000 | 1400 |
| Phone confidence | 0.70 | 0.50 | 0.38 |
| Phone duration (ms) | 4500 | 2500 | 1400 |
| Eye closed (ms) | 2500 | 1800 | 1200 |

---

## 🏆 Achievements

| Icon | Name | Condition |
|---|---|---|
| 🎯 | First Watch | Complete your first session |
| 🧘 | Zen State | 5 minutes without any distraction |
| 🔥 | Iron Focus | Finish a session with score ≥ 90 |
| 📵 | Phone-Free | No phone detected, session > 60s |
| 🌅 | Early Bird | Start a session before 9 AM |
| 🏃 | Marathon | Complete a 30-minute session |

Achievements are stored in `localStorage` and persist across sessions. The `ReflexEngine` checks them on every distraction event and at session end.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| UI Framework | React 18 (functional components + hooks) |
| Build Tool | Vite 5 |
| Styling | Inline styles + CSS custom properties + CSS modules |
| Charts | Chart.js 4 |
| Face Tracking | MediaPipe Face Mesh 0.4 |
| Object Detection | TensorFlow.js 4 + COCO-SSD 2.2 |
| Audio Analysis | Web Audio API (AnalyserNode) |
| Camera Input | WebRTC `getUserMedia` |
| Persistence | `localStorage` (no backend) |
| Fonts | Fraunces (serif display) + Space Mono + DM Sans |

---

## 🌐 Browser Support

| Browser | Support | Notes |
|---|---|---|
| Chrome 112+ | ✅ Full | Recommended — best MediaPipe performance |
| Edge 112+ | ✅ Full | Chromium-based, identical to Chrome |
| Firefox 118+ | ⚠️ Partial | MediaPipe WASM works; some COOP header quirks |
| Safari 17+ | ⚠️ Partial | AudioContext may need user gesture to unlock |
| Mobile Chrome | ✅ Full | Front-facing camera works; performance varies |

> MediaPipe Face Mesh requires a browser with **WebAssembly SIMD** support (all modern browsers since 2022).

---

## 🔧 Troubleshooting

**Camera / mic permission denied**  
→ Click the lock icon in the browser address bar → reset camera/mic permissions → refresh.

**"MediaPipe FaceMesh is not loaded" error**  
→ Check your internet connection. The MediaPipe CDN scripts must load before React mounts. If on a restricted network, the CDN may be blocked.

**Face not detected / detection seems slow**  
→ Ensure good lighting on your face. Switch sensitivity to HIGH. Make sure nothing is obstructing the lens. MediaPipe works best when the face is 30–80 cm from the camera.

**Phone not detected**  
→ Hold the phone steady in frame for 2–3 seconds. Set sensitivity to HIGH. Ensure the phone is clearly visible (not partially behind something). COCO-SSD runs every ~45 frames to save CPU.

**Noise detection too sensitive / not sensitive enough**  
→ Adjust sensitivity preset. At MEDIUM, noise level must exceed 30% for 2 seconds before triggering. Your microphone gain level in OS settings also affects this — lower system mic gain for fewer false positives.

**Alert sounds not playing**  
→ FocusGuard uses Web Audio synthesis. Click "Start Focus Session" first (sounds require a user gesture to unlock AudioContext). Check that your OS volume is not muted.

---

## 📜 License

MIT — free to use, modify, and build upon.

---

## 🙌 Acknowledgements

- [MediaPipe](https://mediapipe.dev/) — face landmark detection
- [TensorFlow.js](https://www.tensorflow.org/js) — COCO-SSD object detection
- [Chart.js](https://www.chartjs.org/) — focus score timeline chart
- [Fraunces](https://fonts.google.com/specimen/Fraunces) — display typeface
- [Space Mono](https://fonts.google.com/specimen/Space+Mono) — monospace UI labels
