/**
 * level.js
 * Holds level definitions and selection state.
 * Ports follow clockwise order: 0 = North, 1 = East, 2 = South, 3 = West.
 */

const LevelManager = (() => {
  const LEVELS = [
    {
      id: 1,
      badge: "Level 1",
      title: "The First Melody",
      description: "Route cryo-water from the source through 3 musical components to the cistern.",
      objective:
        "Connect the Water Source through all 3 musical components to fill the Destination Cistern.",
      hint: "Click any pipe or circular musical component to rotate it 90° clockwise.",
      unlocked: true,
      cols: 5,
      rows: 4,
      victoryMelody: [261.63, 329.63, 392.0, 523.25], // C4, E4, G4, C5
      tiles: [
        // Water Source at (0, 1) pointing East
        {
          col: 0,
          row: 1,
          type: "source",
          shape: "source",
          basePorts: [1],
          rotation: 0,
          rotatable: false,
          label: "SOURCE",
        },
        // Connecting Pipe 1 (Straight) — solved horizontal (rot 1)
        {
          col: 1,
          row: 1,
          type: "pipe",
          shape: "straight",
          basePorts: [0, 2],
          rotation: 0,
          rotatable: true,
        },
        // Musical Component 1 (Corner C4) — solved S-W (rot 2)
        {
          col: 2,
          row: 1,
          type: "musical",
          shape: "corner",
          basePorts: [0, 1],
          rotation: 0,
          rotatable: true,
          note: "C4",
          frequency: 261.63,
          instrument: "Tuning Fork",
        },
        // Connecting Pipe 2 (Straight) — solved vertical (rot 0)
        {
          col: 2,
          row: 2,
          type: "pipe",
          shape: "straight",
          basePorts: [0, 2],
          rotation: 1,
          rotatable: true,
        },
        // Connecting Pipe 3 (Elbow) — solved N-E (rot 0)
        {
          col: 2,
          row: 3,
          type: "pipe",
          shape: "corner",
          basePorts: [0, 1],
          rotation: 2,
          rotatable: true,
        },
        // Musical Component 2 (Corner E4) — solved W-N (rot 3)
        {
          col: 3,
          row: 3,
          type: "musical",
          shape: "corner",
          basePorts: [0, 1],
          rotation: 1,
          rotatable: true,
          note: "E4",
          frequency: 329.63,
          instrument: "Cryo-Chime",
        },
        // Musical Component 3 (Corner G4) — solved E-S (rot 1)
        {
          col: 3,
          row: 2,
          type: "musical",
          shape: "corner",
          basePorts: [0, 1],
          rotation: 3,
          rotatable: true,
          note: "G4",
          frequency: 392.0,
          instrument: "Lyre Valve",
        },
        // Destination Cistern at (4, 2) receiving from West
        {
          col: 4,
          row: 2,
          type: "cistern",
          shape: "cistern",
          basePorts: [3],
          rotation: 0,
          rotatable: false,
          note: "C5",
          frequency: 523.25,
          label: "CISTERN",
        },
      ],
    },
    {
      id: 2,
      badge: "Level 2",
      title: "Sub-Zero Harmonics",
      description: "Balance dual cryo-bridges across frozen tension nodes.",
      objective: "",
      hint: "",
      unlocked: false,
      cols: 5,
      rows: 4,
      tiles: [],
    },
    {
      id: 3,
      badge: "Level 3",
      title: "Glacial Spiral Core",
      description: "Align Archimedes' golden ratio arcs in zero-drag ice.",
      objective: "",
      hint: "",
      unlocked: false,
      cols: 5,
      rows: 4,
      tiles: [],
    },
    {
      id: 4,
      badge: "Level 4",
      title: "Absolute Zero Vault",
      description: "Restore the master cryo-lute at the heart of the sanctuary.",
      objective: "",
      hint: "",
      unlocked: false,
      cols: 5,
      rows: 4,
      tiles: [],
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
