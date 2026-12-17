/**
 * audio.js
 * Synthesizes crystalline cryogenic-vault chimes and string tones via Web Audio API.
 */

const AudioManager = (() => {
  let audioCtx = null;
  let isMuted = false;

  /**
   * Lazily creates or resumes the browser AudioContext after user interaction.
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
   * Plays a shimmering crystalline string pluck at the given frequency (Hz).
   * @param {number} frequency
   * @param {number} duration
   */
  function playPluck(frequency = 440, duration = 0.95) {
    if (isMuted) return;
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const fundamental = ctx.createOscillator();
    const shimmer = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gainNode = ctx.createGain();

    fundamental.type = "sine";
    fundamental.frequency.setValueAtTime(frequency, now);

    // Subtle fifth/octave harmonic for icy crystalline resonance
    shimmer.type = "triangle";
    shimmer.frequency.setValueAtTime(frequency * 2, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(3400, now);
    filter.frequency.exponentialRampToValueAtTime(750, now + duration);

    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(0.2, now + 0.012);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

    fundamental.connect(filter);
    shimmer.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    fundamental.start(now);
    shimmer.start(now);
    fundamental.stop(now + duration);
    shimmer.stop(now + duration);
  }

  /**
   * Crisp icy UI click chime.
   */
  function playClick() {
    playPluck(659.25, 0.22); // E5
  }

  /**
   * Subtle low cryo-lock tone when clicking a sealed chamber.
   */
  function playLocked() {
    if (isMuted) return;
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.18);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /**
   * Ascending cryogenic vault activation chord.
   */
  function playStartChord() {
    if (isMuted) return;
    const notes = [329.63, 493.88, 659.25, 783.99]; // E4, B4, E5, G5
    notes.forEach((freq, idx) => {
      setTimeout(() => playPluck(freq, 0.8), idx * 75);
    });
  }

  /**
   * Toggles mute state and returns the new boolean.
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
    playLocked,
    playStartChord,
    toggleMute,
    getMuted,
  };
})();
