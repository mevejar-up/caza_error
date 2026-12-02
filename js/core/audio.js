(function (CazaApp) {
  "use strict";

  let audioCtx = null;

  function getContext() {
    if (audioCtx) {
      if (audioCtx.state === "suspended" && audioCtx.resume) {
        audioCtx.resume().catch(function () {});
      }
      return audioCtx;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
      return audioCtx;
    } catch (err) {
      return null;
    }
  }

  function playToneSequence(enabled, type, notes, gainPeak) {
    if (!enabled) return;
    const ctx = getContext();
    if (!ctx) return;

    const baseTime = ctx.currentTime + 0.01;
    let offset = 0;

    for (let i = 0; i < notes.length; i += 1) {
      const n = notes[i];
      const start = baseTime + offset;
      const end = start + n.dur;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(n.freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(gainPeak || 0.10, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(end + 0.02);

      offset += n.dur + (n.gap || 0.015);
    }
  }

  function playDrawSound(enabled) {
    playToneSequence(enabled, "triangle", [
      { freq: 523.25, dur: 0.12 },
      { freq: 659.25, dur: 0.12 },
      { freq: 783.99, dur: 0.16 }
    ], 0.10);
  }

  function playHitSound(enabled) {
    playToneSequence(enabled, "sine", [
      { freq: 659.25, dur: 0.11 },
      { freq: 880.0, dur: 0.15 }
    ], 0.11);
  }

  function playWaitSound(enabled) {
    playToneSequence(enabled, "sine", [
      { freq: 293.66, dur: 0.10 },
      { freq: 261.63, dur: 0.11 }
    ], 0.09);
  }

  function playTimeoutSound(enabled) {
    playToneSequence(enabled, "triangle", [
      { freq: 440.0, dur: 0.22, gap: 0.05 },
      { freq: 329.63, dur: 0.24 }
    ], 0.11);
  }

  CazaApp.audio = {
    playDrawSound: playDrawSound,
    playHitSound: playHitSound,
    playWaitSound: playWaitSound,
    playTimeoutSound: playTimeoutSound
  };
})(window.CazaApp = window.CazaApp || {});
