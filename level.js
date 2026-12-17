/**
 * level.js
 * Holds level definitions and helpers for tracking the active level.
 * Note: Only a starter workbench placeholder is included for now;
 * full puzzle levels will be added here later.
 */

const LevelManager = (() => {
  // Starter level stub (future levels can be appended to this array)
  const LEVELS = [
    {
      id: 1,
      badge: "Workshop Preview",
      title: "The Master's Workbench",
      hint: "Click any string on the soundboard to pluck a harmonic note!",
      strings: [
        { label: "G3", frequency: 196.0, color: "#e6b86a" },
        { label: "D4", frequency: 293.66, color: "#f2cb7c" },
        { label: "A4", frequency: 440.0, color: "#f7deb0" },
        { label: "E5", frequency: 659.25, color: "#fff0cf" },
      ],
    },
  ];

  let currentIndex = 0;

  function getCurrentLevel() {
    return LEVELS[currentIndex];
  }

  function getTotalLevels() {
    return LEVELS.length;
  }

  function reset() {
    currentIndex = 0;
  }

  return {
    getCurrentLevel,
    getTotalLevels,
    reset,
  };
})();
