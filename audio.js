/**
 * audio.js
 * Manages sound effects and synthesized string tones using the Web Audio API.
 * No external audio files are needed, making it simple to extend and run offline.
 */

const AudioManager = (() => {
  let audioCtx = null;
  let isMuted = false;

  /**
   * Lazily initializes or resumes the AudioContext after a user interaction
   * (required by modern browsers before playing audio).
   */
  function ensureContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        return null;
      }
      audioCtx = new AudioContextClass();
    }

    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    return audioCtx;
  }

  /**
   * Plays a warm, plucked string sound at the given frequency (in Hz).
   * @param {number} frequency - Note frequency in Hertz (e.g., 261.63 for C4).
   * @param {number} duration - Length of the note in seconds.
   */
  function playPluck(frequency = 329.63, duration = 0.9) {
    if (isMuted) return;
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Two oscillators give a richer, lute-like harmonic tone
    const fundamental = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gainNode = ctx.createGain();

    fundamental.type = "triangle";
    fundamental.frequency.setValueAtTime(frequency, now);

    overtone.type = "sine";
    overtone.frequency.setValueAtTime(frequency * 2, now);

    // Gentle low-pass filter that softens the pluck over time
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + duration);

    // Quick attack, smooth natural decay
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(0.22, now + 0.015);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

    fundamental.connect(filter);
    overtone.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    fundamental.start(now);
    overtone.start(now);
    fundamental.stop(now + duration);
    overtone.stop(now + duration);
  }

  /**
   * Plays a soft UI chime when buttons are pressed.
   */
  function playClick() {
    playPluck(523.25, 0.25); // C5
  }

  /**
   * Plays an uplifting three-note arpeggio when entering the workshop.
   */
  function playStartChord() {
    if (isMuted) return;
    const notes = [261.63, 329.63, 392.0]; // C4, E4, G4
    notes.forEach((freq, index) => {
      setTimeout(() => playPluck(freq, 0.75), index * 90);
    });
  }

  /**
   * Toggles mute state and returns the new muted boolean.
   * @returns {boolean}
   */
  function toggleMute() {
    isMuted = !isMuted;
    if (!isMuted) {
      playClick();
    }
    return isMuted;
  }

  function getMuted() {
    return isMuted;
  }

  return {
    playPluck,
    playClick,
    playStartChord,
    toggleMute,
    getMuted,
  };
})();
