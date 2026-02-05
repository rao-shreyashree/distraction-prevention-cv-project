# Distraction Detection System (Computer Vision–Based)

## Overview

This project is a **web-based distraction detection system** that uses **computer vision and client-side behavioral signals** to monitor user focus during work or study sessions. The system detects common distractions such as **mobile phone usage**, **loss of eye focus** and **environmental noise**. It responds with **real-time UI alerts**, **overlays**, and **session analytics** to improve productivity.

All core detection runs **locally in the browser**, ensuring **user privacy**, low latency and real-time feedback without requiring server-side video processing.

---

## Key Features

- Real-time distraction detection using webcam and microphone input  
- Mobile phone detection using object detection models  
- Eye and face tracking to infer attention loss  
- Noise level monitoring for auditory distractions  
- Context-aware overlay alerts and sound feedback  
- Distraction analytics dashboard for session insights  
- Fully client-side processing for privacy and speed  

---

## Tech Stack

### Frontend
- React.js  
- JavaScript (ES6+)  
- CSS  

### Computer Vision and Detection
- MediaPipe  
  - Face Mesh for eye and face landmark detection  
  - Face Detection for presence and orientation tracking  
- TensorFlow.js  
  - Object detection models (e.g., COCO-SSD) for mobile phone detection  
- Web APIs  
  - WebRTC (`getUserMedia`) for webcam access  
  - Web Audio API for noise level detection  

### Tooling
- Node.js  
- NPM  

---

## Project Structure

```text
src/
├── components/
│   ├── ReflexEngine.js # core logic to interpret detection signals
│   ├── Overlay.js # UI overlay alerts for distractions
│   ├── AnalyticsDashboard.js # displays distraction statistics and counts
│   └── CameraFeed.js # webcam feed and frame handling
│
├── services/
│   └── soundManager.js # alert sounds and feedback
│
├── styles/
│   └── overlays.css # styling for alerts and overlays
│
├── App.js
└── index.js
```
---

## How our project works

### Camera Input
The system accesses the user’s webcam using the browser’s WebRTC API. Video frames are processed in real time

### Face and Eye Tracking
MediaPipe Face Mesh detects facial landmarks, especially around the eyes. Prolonged eye closure, gaze deviation, or absence of face detection is treated as potential distraction

### Mobile Phone Detection
TensorFlow.js object detection models are used to identify mobile phones within the camera frame. Sustained detection triggers a distraction event

### Noise Monitoring
Microphone input is analyzed using the Web Audio API. Noise levels exceeding a defined threshold for a certain duration are flagged as distractions

### Reflex Engine
All detection signals are passed to the **ReflexEngine**, which:
- tracks distraction duration  
- applies thresholds and cooldowns  
- triggers overlays and alerts  
- logs events for analytics  

---

## Analytics Dashboard

The Analytics Dashboard provides:
- Count of distractions by type (phone, eyes, noise)  
- Session-level summaries  
- Visual indicators of focus consistency  

This helps users understand their behavior patterns over time

---

## Privacy Considerations

- no video, audio, or personal data is sent to a server  
- all processing is done locally in the browser  
- camera and microphone access are used only during active sessions  

---

## Installation and Setup

1. Clone the repository
```bash
git clone <repository-url>
```
2. Install dependencies  
```bash
npm install
```
3. Start the development server  
```bash
npm start
```
4. Allow camera and microphone access when prompted  

---

## Use Cases

- anyone who wants to improve focus by monitoring and analyzing distractions during work or study sessions
- online examinations or self-monitoring environments 
- productivity and focus research experiments  

---

## Future Enhancements

- Deployment on Vercel to enable easy access, scalability, and continuous deployment
- Distraction severity scoring  
- Session history export  
- Browser extension version  

--- 
## Project Contributors

This project was developed by:

- Shloka 
- Shreyashree 
