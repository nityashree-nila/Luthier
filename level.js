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
      title: "The Hidden Mechanism",
      description:
        "Split cryo-water through T-junctions, an overpass bridge, and coupled rotating gears.",
      objective:
        "Turn the Master Gear and T-junctions to route water through all 4 musical nodes into the Destination Cistern.",
      hint: "T-junctions split flow into 2 paths, and turning the Master Gear rotates the coupled Driven Gear below it!",
      unlocked: true,
      cols: 6,
      rows: 4,
      victoryMelody: [293.66, 349.23, 440.0, 523.25, 587.33], // D4, F4, A4, C5, D5
      tiles: [
        // Architectural cryo-pillars framing the mechanism
        { col: 0, row: 0, type: "blocker", shape: "blocker", basePorts: [], rotation: 0, rotatable: false },
        { col: 1, row: 0, type: "blocker", shape: "blocker", basePorts: [], rotation: 0, rotatable: false },
        { col: 0, row: 2, type: "blocker", shape: "blocker", basePorts: [], rotation: 0, rotatable: false },
        { col: 0, row: 3, type: "blocker", shape: "blocker", basePorts: [], rotation: 0, rotatable: false },
        { col: 1, row: 3, type: "blocker", shape: "blocker", basePorts: [], rotation: 0, rotatable: false },
        { col: 4, row: 3, type: "blocker", shape: "blocker", basePorts: [], rotation: 0, rotatable: false },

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
        // Entry Straight Pipe (solved rot 1: E-W)
        {
          col: 1,
          row: 1,
          type: "pipe",
          shape: "straight",
          basePorts: [0, 2],
          rotation: 0,
          rotatable: true,
        },
        // Splitter T-Junction (solved rot 3: W-N-S)
        {
          col: 2,
          row: 1,
          type: "pipe",
          shape: "tee",
          basePorts: [0, 1, 3],
          rotation: 1,
          rotatable: true,
        },

        // --- Upper Branch ---
        // Musical Node 1: D4 (solved rot 1: E-S)
        {
          col: 2,
          row: 0,
          type: "musical",
          shape: "corner",
          basePorts: [0, 1],
          rotation: 3,
          rotatable: true,
          note: "D4",
          frequency: 293.66,
          instrument: "Harmonic Bell",
        },
        // Upper Elbow (solved rot 2: S-W)
        {
          col: 3,
          row: 0,
          type: "pipe",
          shape: "corner",
          basePorts: [0, 1],
          rotation: 0,
          rotatable: true,
        },
        // Master Control Gear (solved rot 0: N-E) — rotates Driven Gear at (3,2) CCW
        {
          col: 3,
          row: 1,
          type: "gear",
          shape: "corner",
          basePorts: [0, 1],
          rotation: 2,
          rotatable: true,
          isGear: true,
          linkedGear: { col: 3, row: 2, dir: -1 },
        },

        // --- Lower Branch ---
        // Musical Node 3: A4 (solved rot 0: N-S)
        {
          col: 2,
          row: 2,
          type: "musical",
          shape: "straight",
          basePorts: [0, 2],
          rotation: 1,
          rotatable: true,
          note: "A4",
          frequency: 440.0,
          instrument: "Resonance Pipe",
        },
        // Lower Left Elbow (solved rot 0: N-E)
        {
          col: 2,
          row: 3,
          type: "pipe",
          shape: "corner",
          basePorts: [0, 1],
          rotation: 3,
          rotatable: true,
        },
        // Lower Center Elbow (solved rot 3: W-N)
        {
          col: 3,
          row: 3,
          type: "pipe",
          shape: "corner",
          basePorts: [0, 1],
          rotation: 2,
          rotatable: true,
        },
        // Driven Gear Conduit (solved rot 1: E-S) — controlled by Master Gear at (3,1)
        {
          col: 3,
          row: 2,
          type: "gear",
          shape: "corner",
          basePorts: [0, 1],
          rotation: 3,
          rotatable: false,
          isGear: true,
          gearDriven: true,
          coupledWith: { col: 3, row: 1 },
        },
        // Lower Right Elbow (solved rot 3: W-N)
        {
          col: 4,
          row: 2,
          type: "pipe",
          shape: "corner",
          basePorts: [0, 1],
          rotation: 1,
          rotatable: true,
        },

        // --- Overpass Bridge & Convergence ---
        // Overpass Bridge: N-S and E-W pass independently without mixing
        {
          col: 4,
          row: 1,
          type: "pipe",
          shape: "bridge",
          basePorts: [0, 1, 2, 3],
          rotation: 0,
          rotatable: false,
        },
        // Musical Node 2: F4 (solved rot 1: E-S)
        {
          col: 4,
          row: 0,
          type: "musical",
          shape: "corner",
          basePorts: [0, 1],
          rotation: 3,
          rotatable: true,
          note: "F4",
          frequency: 349.23,
          instrument: "Cryo-Viola",
        },
        // Musical Node 4: C5 (solved rot 2: S-W)
        {
          col: 5,
          row: 0,
          type: "musical",
          shape: "corner",
          basePorts: [0, 1],
          rotation: 1,
          rotatable: true,
          note: "C5",
          frequency: 523.25,
          instrument: "Crystal Harp",
        },
        // Convergence T-Junction (solved rot 3: W-N-S)
        {
          col: 5,
          row: 1,
          type: "pipe",
          shape: "tee",
          basePorts: [0, 1, 3],
          rotation: 2,
          rotatable: true,
        },
        // Final Descent Straight Pipe (solved rot 0: N-S)
        {
          col: 5,
          row: 2,
          type: "pipe",
          shape: "straight",
          basePorts: [0, 2],
          rotation: 1,
          rotatable: true,
        },
        // Destination Cistern at (5, 3) receiving from North
        {
          col: 5,
          row: 3,
          type: "cistern",
          shape: "cistern",
          basePorts: [0],
          rotation: 0,
          rotatable: false,
          note: "D5",
          frequency: 587.33,
          label: "CISTERN",
        },
      ],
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

  function hasNextUnlockedLevel() {
    const next = LEVELS[selectedIndex + 1];
    return Boolean(next && next.unlocked);
  }

  function selectNextLevel() {
    return selectLevel(selectedIndex + 1);
  }

  return {
    getAllLevels,
    getCurrentLevel,
    getSelectedIndex,
    selectLevel,
    hasNextUnlockedLevel,
    selectNextLevel,
  };
})();
