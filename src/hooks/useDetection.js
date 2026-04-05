/**
 * useDetection.js  (v2 — fixed)
 *
 * Fixes vs v1:
 *  • Exposes `modelReady` boolean so FocusSession can show loading state
 *  • `onSignal` callback updates `modelReady` from signal.warmedUp
 *  • `stop()` calls reflex.stop() BEFORE getting summary so the frozen
 *    snapshot is correct
 *  • camState derived value respects warmup (stays 'idle' until warmed up)
 */

import { useState, useEffect, useRef, useCallback } from 'react';

import DetectionEngine           from '../features/detection/DetectionEngine.js';
import ReflexEngine              from '../features/reflex/ReflexEngine.js';
import useFocusTimer             from './useFocusTimer.js';
import useDistractionCounter     from './useDistractionCounter.js';
import useFocusScore             from './useFocusScore.js';
import { soundManager }          from '../services/soundManager.js';
import { detectionStateManager } from '../services/detectionStateManager.js';

export default function useDetection({
  sensitivity  = 'medium',
  onSessionEnd,
  muteAlerts   = false,
} = {}) {

  const videoRef  = useRef(null);
  const canvasRef = useRef(null);

  const detectionEngineRef = useRef(null);
  const reflexEngineRef    = useRef(null);

  const timer      = useFocusTimer({ autoStart: false });
  const counter    = useDistractionCounter();
  const focusScore = useFocusScore();

  const [status,       setStatus]      = useState('idle');
  const [camError,     setCamError]    = useState(null);
  const [sensitivity_, setSens]        = useState(sensitivity);
  const [modelReady,   setModelReady]  = useState(false);

  // Live signal fields
  const [hasFace,     setHasFace]     = useState(false);
  const [eyesClosed,  setEyesClosed]  = useState(false);
  const [phoneActive, setPhoneActive] = useState(false);
  const [noiseLevel,  setNoiseLevel]  = useState(0);
  const [attentionPt, setAttentionPt] = useState({ x: 0.5, y: 0.5 });

  // Sync sensitivity to engine
  useEffect(() => {
    detectionEngineRef.current?.setSensitivity(sensitivity_);
  }, [sensitivity_]);

  // ── Start ─────────────────────────────────────────────────
  const start = useCallback(async () => {
    setStatus('requesting');
    setCamError(null);
    setModelReady(false);

    const reflex = new ReflexEngine({
      muteAlerts,
      onFocusUpdate: score => focusScore.setScore(score),
      onDistraction: event => {
        counter.addEvent(event);
        focusScore.triggerAlert(event);
        soundManager.playAlert();
        detectionStateManager.recordDistraction(event);
      },
      onAchievement: ach => {
        detectionStateManager.recordAchievement(ach);
        soundManager.playAchievement();
      },
    });
    reflexEngineRef.current = reflex;

    const engine = new DetectionEngine({
      sensitivity: sensitivity_,
      onError: err => {
        setCamError(err.message);
        setStatus('error');
      },
      onSignal: signal => {
        reflex.ingest(signal);

        // Update UI state from signal
        setHasFace(signal.hasFace);
        setEyesClosed(signal.eyesClosed);
        setPhoneActive(signal.phoneDetected);
        setNoiseLevel(signal.noiseLevel);
        setModelReady(signal.warmedUp ?? false);

        if (signal.hasFace && signal.noseTip) {
          setAttentionPt(signal.noseTip);
        }
      },
    });
    detectionEngineRef.current = engine;

    await engine.start(videoRef.current, canvasRef.current);

    // Only proceed if camera started successfully (camError would have been set)
    reflex.start();
    timer.resume();
    setStatus('active');
    detectionStateManager.startSession();

  }, [sensitivity_, muteAlerts]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Stop ──────────────────────────────────────────────────
  const stop = useCallback(() => {
    timer.pause();

    // Stop reflex FIRST so it freezes its summary snapshot
    reflexEngineRef.current?.stop();
    detectionEngineRef.current?.stop();

    const summary = reflexEngineRef.current?.getSummary() ?? null;
    detectionStateManager.endSession(summary);
    setStatus('ended');
    setModelReady(false);

    if (onSessionEnd) onSessionEnd(summary);
  }, [onSessionEnd, timer]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      detectionEngineRef.current?.stop();
      reflexEngineRef.current?.stop();
    };
  }, []);

  const changeSensitivity = useCallback(level => setSens(level), []);

  const getWaveBands = useCallback(
    (n = 16) => detectionEngineRef.current?.getWaveBands(n) ?? new Float32Array(n),
    []
  );

  // Camera border state — 'idle' during warmup so no false "absent" UI
  const camState = (() => {
    if (status !== 'active' || !modelReady) return 'idle';
    if (!hasFace)             return 'absent';
    if (focusScore.showAlert) return 'distracted';
    return 'focused';
  })();

  return {
    videoRef,
    canvasRef,

    start,
    stop,
    status,
    camError,

    sensitivity: sensitivity_,
    changeSensitivity,

    // Expose modelReady so FocusSession can show loading badge
    modelReady,

    timer,
    focusScore,
    counter,

    hasFace,
    eyesClosed,
    phoneActive,
    noiseLevel,
    attentionPt,

    camState,
    getWaveBands,

    // Engine accessors
    getSummary:            () => reflexEngineRef.current?.getSummary()            ?? null,
    getEvents:             () => reflexEngineRef.current?.getEvents()             ?? [],
    getFocusHistory:       () => reflexEngineRef.current?.getFocusHistory()       ?? [],
    getEarnedAchievements: () => reflexEngineRef.current?.getEarnedAchievements() ?? [],
  };
}
