/**
 * level.js
 * Holds vault chamber metadata and active selection state.
 * Note: Full level puzzles are not built yet; Chamber 01 is unlocked as a playable
 * resonance preview, while deeper chambers remain cryo-sealed for future updates.
 */

const LevelManager = (() => {
  const LEVELS = [
    {
      id: 1,
      badge: "Chamber 01",
      title: "Cryo-Resonance Gate",
      description: "Calibrate the entry harmonic strings inside the outer ice vault.",
      unlocked: true,
      hint: "Click any glowing ice string below to test sub-zero resonance!",
      strings: [
        { label: "C4", frequency: 261.63, color: "#38bdf8" },
        { label: "G4", frequency: 392.0, color: "#7dd3fc" },
        { label: "B4", frequency: 493.88, color: "#bae6fd" },
        { label: "E5", frequency: 659.25, color: "#e0f7ff" },
      ],
    },
    {
      id: 2,
      badge: "Chamber 02",
      title: "Sub-Zero Harmonics",
      description: "Balance dual cryo-bridges across frozen tension nodes.",
      unlocked: false,
      hint: "",
      strings: [],
    },
    {
      id: 3,
      badge: "Chamber 03",
      title: "Glacial Spiral Core",
      description: "Align Archimedes' golden ratio arcs in zero-drag ice.",
      unlocked: false,
      hint: "",
      strings: [],
    },
    {
      id: 4,
      badge: "Chamber 04",
      title: "Absolute Zero Vault",
      description: "Restore the master cryo-lute at the heart of the sanctuary.",
      unlocked: false,
      hint: "",
      strings: [],
    },
  ];

  let selectedIndex = 0;

  function getAllLevels() {
    return LEVELS;
  }

  function getCurrentLevel() {
    return LEVELS[selectedIndex];
  }

  function getSelectedIndex() {
    return selectedIndex;
  }

  /**
   * Selects an unlocked level by array index.
   * @param {number} index
   * @returns {boolean} True if selected, false if locked or invalid.
   */
  function selectLevel(index) {
    const level = LEVELS[index];
    if (!level || !level.unlocked) {
      return false;
    }
    selectedIndex = index;
    return true;
  }

  return {
    getAllLevels,
    getCurrentLevel,
    getSelectedIndex,
    selectLevel,
  };
})();
