/**
 * audio.js
 * Synthesizes crystalline cryogenic-vault chimes, pipe clicks, and melodies via Web Audio API.
 */

const AudioManager = (() => {
  let audioCtx = null;
  let isMuted = false;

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
   * Plays a shimmering crystalline musical tone at the given frequency (Hz).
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
    playPluck(659.25, 0.2);
  }

  /**
   * Subtle mechanical cryo-valve sound when rotating a pipe or component.
   */
  function playRotate() {
    if (isMuted) return;
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.07);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /**
   * Dual interlocking gear ratchet tone when turning coupled gear mechanisms.
   */
  function playGearTurn() {
    if (isMuted) return;
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [220, 330].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now + i * 0.04);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + i * 0.04 + 0.06);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1100, now);

      gain.gain.setValueAtTime(0.07, now + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.075);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.04);
      osc.stop(now + i * 0.04 + 0.08);
    });
  }

  /**
   * Low cryo-lock tone for sealed levels.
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
    const notes = [329.63, 493.88, 659.25];
    notes.forEach((freq, idx) => {
      setTimeout(() => playPluck(freq, 0.7), idx * 70);
    });
  }

  /**
   * Plays a sequence of frequencies to celebrate completing a melody puzzle.
   * @param {number[]} frequencies
   */
  function playVictoryMelody(frequencies = [261.63, 329.63, 392.0, 523.25]) {
    if (isMuted) return;
    frequencies.forEach((freq, idx) => {
      setTimeout(() => playPluck(freq, 1.05), idx * 180);
    });
  }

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
    playRotate,
    playGearTurn,
    playLocked,
    playStartChord,
    playVictoryMelody,
    toggleMute,
    getMuted,
  };
})();
