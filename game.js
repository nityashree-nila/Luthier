/**
 * game.js
 * Main controller and puzzle engine for Luthier Archimedes.
 * Handles menus, modals, HUD (level, moves, objective), pipe rotation,
 * live cryo-water flow tracing, and glowing canvas rendering.
 */

const Game = (() => {
  // Screens
  const titleScreen = document.getElementById("title-screen");
  const gameScreen = document.getElementById("game-screen");

  // Main menu controls
  const playBtn = document.getElementById("play-btn");
  const levelSelectBtn = document.getElementById("level-select-btn");
  const instructionsBtn = document.getElementById("instructions-btn");
  const audioToggleBtn = document.getElementById("audio-toggle-btn");
  const audioLabel = document.getElementById("audio-label");
  const audioIcon = audioToggleBtn.querySelector(".audio-icon");
  const selectedChamberName = document.getElementById("selected-chamber-name");

  // HUD controls & stats
  const backToMenuBtn = document.getElementById("back-to-menu-btn");
  const resetLevelBtn = document.getElementById("reset-level-btn");
  const hudAudioBtn = document.getElementById("hud-audio-btn");
  const hudAudioLabel = document.getElementById("hud-audio-label");
  const hudAudioIcon = hudAudioBtn.querySelector(".hud-audio-icon");
  const levelBadge = document.getElementById("level-badge");
  const levelTitle = document.getElementById("level-title");
  const movesCounter = document.getElementById("moves-counter");
  const levelObjective = document.getElementById("level-objective");
  const stageHint = document.getElementById("stage-hint");

  // Victory overlay
  const victoryOverlay = document.getElementById("victory-overlay");
  const victoryTitle = document.getElementById("victory-title");
  const victorySummary = document.getElementById("victory-summary");
  const replayBtn = document.getElementById("replay-btn");
  const nextLevelBtn = document.getElementById("next-level-btn");
  const victoryMenuBtn = document.getElementById("victory-menu-btn");

  // Modals
  const instructionsModal = document.getElementById("instructions-modal");
  const closeInstructionsBtn = document.getElementById("close-instructions-btn");
  const modalPlayBtn = document.getElementById("modal-play-btn");

  const levelSelectModal = document.getElementById("level-select-modal");
  const closeLevelSelectBtn = document.getElementById("close-level-select-btn");
  const levelGrid = document.getElementById("level-grid");
  const levelSelectFeedback = document.getElementById("level-select-feedback");
  const launchSelectedBtn = document.getElementById("launch-selected-btn");

  // Canvas
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  // Neighbor offsets indexed by direction: 0=N, 1=E, 2=S, 3=W
  const DIR_DELTAS = [
    { dc: 0, dr: -1, opposite: 2 },
    { dc: 1, dr: 0, opposite: 3 },
    { dc: 0, dr: 1, opposite: 0 },
    { dc: -1, dr: 0, opposite: 1 },
  ];

  // Active puzzle state
  let isPlaying = false;
  let animationFrameId = null;
  let lastTriggerBtn = null;

  let activeLevel = null;
  let grid = [];
  let tileList = [];
  let moves = 0;
  let isSolved = false;
  let cisternFill = 0;
  let hoveredCell = null;
  let flowPhase = 0;
  let victoryTimerId = null;

  // Layout metrics computed per level
  const TILE_SIZE = 104;
  const TILE_GAP = 10;
  let gridOriginX = 0;
  let gridOriginY = 0;

  function init() {
    playBtn.addEventListener("click", startGame);
    levelSelectBtn.addEventListener("click", openLevelSelect);
    instructionsBtn.addEventListener("click", openInstructions);
    audioToggleBtn.addEventListener("click", handleAudioToggle);

    backToMenuBtn.addEventListener("click", returnToMenu);
    resetLevelBtn.addEventListener("click", () => {
      AudioManager.playClick();
      loadLevelState();
    });
    hudAudioBtn.addEventListener("click", handleAudioToggle);

    replayBtn.addEventListener("click", () => {
      AudioManager.playClick();
      loadLevelState();
    });
    nextLevelBtn.addEventListener("click", () => {
      if (LevelManager.selectNextLevel()) {
        AudioManager.playStartChord();
        updateSelectedChamberBanner();
        loadLevelState();
      }
    });
    victoryMenuBtn.addEventListener("click", returnToMenu);

    closeInstructionsBtn.addEventListener("click", () => closeModal(instructionsModal));
    modalPlayBtn.addEventListener("click", () => {
      closeModal(instructionsModal, false);
      startGame();
    });

    closeLevelSelectBtn.addEventListener("click", () => closeModal(levelSelectModal));
    launchSelectedBtn.addEventListener("click", () => {
      closeModal(levelSelectModal, false);
      startGame();
    });

    [instructionsModal, levelSelectModal].forEach((modal) => {
      modal.addEventListener("click", (event) => {
        if (event.target === modal) closeModal(modal);
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (!instructionsModal.hidden) closeModal(instructionsModal);
      if (!levelSelectModal.hidden) closeModal(levelSelectModal);
    });

    canvas.addEventListener("mousemove", handleCanvasMove);
    canvas.addEventListener("mouseleave", () => {
      hoveredCell = null;
      canvas.style.cursor = "default";
    });
    canvas.addEventListener("click", handleCanvasClick);

    updateSelectedChamberBanner();
    syncAudioButtons(AudioManager.getMuted());
  }

  function updateSelectedChamberBanner() {
    const level = LevelManager.getCurrentLevel();
    selectedChamberName.textContent = `${level.badge} — ${level.title}`;
  }

  function renderLevelGrid() {
    const levels = LevelManager.getAllLevels();
    const activeIndex = LevelManager.getSelectedIndex();
    levelGrid.innerHTML = "";
    levelSelectFeedback.textContent = "";

    levels.forEach((level, index) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "level-card";
      if (!level.unlocked) card.classList.add("locked");
      if (index === activeIndex) card.classList.add("selected");
      card.setAttribute("role", "listitem");

      const statusText = !level.unlocked
        ? "Cryo-Sealed"
        : index === activeIndex
          ? "Selected"
          : "Unlocked";

      card.innerHTML = `
        <div class="level-card-top">
          <span>${level.badge}</span>
          <span class="level-status">${statusText}</span>
        </div>
        <div class="level-card-title">${level.title}</div>
        <p class="level-card-desc">${level.description}</p>
      `;

      card.addEventListener("click", () => {
        if (!level.unlocked) {
          AudioManager.playLocked();
          levelSelectFeedback.textContent = `${level.badge} is currently cryo-sealed (coming in future updates).`;
          return;
        }

        AudioManager.playClick();
        LevelManager.selectLevel(index);
        updateSelectedChamberBanner();
        renderLevelGrid();
        levelSelectFeedback.textContent = `${level.badge}: ${level.title} selected.`;
      });

      levelGrid.appendChild(card);
    });
  }

  function openInstructions() {
    AudioManager.playClick();
    lastTriggerBtn = instructionsBtn;
    instructionsModal.hidden = false;
    closeInstructionsBtn.focus();
  }

  function openLevelSelect() {
    AudioManager.playClick();
    lastTriggerBtn = levelSelectBtn;
    renderLevelGrid();
    levelSelectModal.hidden = false;
    closeLevelSelectBtn.focus();
  }

  function closeModal(modal, playSound = true) {
    if (playSound) AudioManager.playClick();
    modal.hidden = true;
    if (lastTriggerBtn) {
      lastTriggerBtn.focus();
      lastTriggerBtn = null;
    }
  }

  function handleAudioToggle() {
    const muted = AudioManager.toggleMute();
    syncAudioButtons(muted);
  }

  function syncAudioButtons(muted) {
    const icon = muted ? "🔇" : "🔊";
    const label = muted ? "Sound: Off" : "Sound: On";
    const pressed = String(!muted);

    audioToggleBtn.setAttribute("aria-pressed", pressed);
    audioIcon.textContent = icon;
    audioLabel.textContent = label;

    hudAudioBtn.setAttribute("aria-pressed", pressed);
    hudAudioIcon.textContent = icon;
    hudAudioLabel.textContent = label;
  }

  function startGame() {
    AudioManager.playStartChord();
    loadLevelState();

    titleScreen.hidden = true;
    titleScreen.classList.remove("active");

    gameScreen.hidden = false;
    gameScreen.classList.add("active");

    isPlaying = true;
    startRenderLoop();
  }

  function returnToMenu() {
    AudioManager.playClick();
    isPlaying = false;
    clearTimeout(victoryTimerId);

    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }

    victoryOverlay.hidden = true;
    gameScreen.hidden = true;
    gameScreen.classList.remove("active");

    titleScreen.hidden = false;
    titleScreen.classList.add("active");
    playBtn.focus();
  }

  /**
   * Resets and builds the grid state for the currently selected level.
   */
  function loadLevelState() {
    clearTimeout(victoryTimerId);
    activeLevel = LevelManager.getCurrentLevel();
    moves = 0;
    isSolved = false;
    cisternFill = 0;
    hoveredCell = null;

    levelBadge.textContent = activeLevel.badge;
    levelTitle.textContent = activeLevel.title;
    levelObjective.textContent = activeLevel.objective;
    stageHint.textContent = activeLevel.hint;
    movesCounter.textContent = "0";
    victoryOverlay.hidden = true;

    const totalW = activeLevel.cols * TILE_SIZE + (activeLevel.cols - 1) * TILE_GAP;
    const totalH = activeLevel.rows * TILE_SIZE + (activeLevel.rows - 1) * TILE_GAP;
    gridOriginX = Math.round((canvas.width - totalW) / 2);
    gridOriginY = Math.round((canvas.height - totalH) / 2);

    // Initialize empty grid
    grid = Array.from({ length: activeLevel.rows }, (_, r) =>
      Array.from({ length: activeLevel.cols }, (_, c) => ({
        col: c,
        row: r,
        type: "empty",
        shape: "empty",
        basePorts: [],
        rotation: 0,
        totalRotations: 0,
        visualAngle: 0,
        rotatable: false,
        powered: false,
        flowOrder: -1,
        entryDir: null,
        fillProgress: 0,
        pulse: 0,
      }))
    );

    // Place level tiles onto the grid
    activeLevel.tiles.forEach((def) => {
      grid[def.row][def.col] = {
        ...def,
        totalRotations: def.rotation,
        visualAngle: (def.rotation * Math.PI) / 2,
        powered: false,
        bridgeChannels: def.shape === "bridge" ? { ns: false, ew: false } : null,
        flowOrder: -1,
        entryDir: null,
        fillProgress: def.type === "source" ? 1 : 0,
        pulse: 0,
      };
    });

    tileList = grid.flat();
    evaluateWaterFlow(false);
  }

  /**
   * Computes current open ports [0..3] for a tile based on its integer rotation.
   */
  function getTilePorts(tile) {
    return tile.basePorts.map((port) => (port + tile.rotation) % 4);
  }

  /**
   * Traces cryo-water from the Water Source through matching connected ports.
   * @param {boolean} playNotes - Whether to play musical notes on newly powered components.
   */
  function evaluateWaterFlow(playNotes = true) {
    const previouslyPowered = new Set(
      tileList.filter((t) => t.powered).map((t) => `${t.col},${t.row}`)
    );

    tileList.forEach((t) => {
      t.powered = false;
      t.flowOrder = -1;
      t.entryDir = null;
      if (t.bridgeChannels) {
        t.bridgeChannels.ns = false;
        t.bridgeChannels.ew = false;
      }
      if (t.type !== "source") {
        t.fillProgress = 0;
      }
    });

    const source = tileList.find((t) => t.type === "source");
    if (!source) return;

    const queue = [{ tile: source, ports: getTilePorts(source) }];
    source.powered = true;
    source.flowOrder = 0;
    source.fillProgress = 1;

    while (queue.length > 0) {
      const { tile: current, ports } = queue.shift();

      ports.forEach((dir) => {
        const delta = DIR_DELTAS[dir];
        const nc = current.col + delta.dc;
        const nr = current.row + delta.dr;

        if (nr < 0 || nr >= activeLevel.rows || nc < 0 || nc >= activeLevel.cols) {
          return;
        }

        const neighbor = grid[nr][nc];
        if (neighbor.type === "empty" || neighbor.type === "blocker") return;

        // Overpass bridge keeps N-S and E-W channels isolated
        if (neighbor.shape === "bridge") {
          const channel = delta.opposite === 0 || delta.opposite === 2 ? "ns" : "ew";
          if (neighbor.bridgeChannels[channel]) return;

          neighbor.bridgeChannels[channel] = true;
          neighbor.powered = true;
          neighbor.flowOrder = current.flowOrder + 1;
          neighbor.fillProgress = 1;
          queue.push({
            tile: neighbor,
            ports: channel === "ns" ? [0, 2] : [1, 3],
          });
          return;
        }

        if (neighbor.powered) return;

        const neighborPorts = getTilePorts(neighbor);
        if (neighborPorts.includes(delta.opposite)) {
          neighbor.powered = true;
          neighbor.flowOrder = current.flowOrder + 1;
          neighbor.entryDir = delta.opposite;
          queue.push({ tile: neighbor, ports: neighborPorts });

          const key = `${neighbor.col},${neighbor.row}`;
          if (previouslyPowered.has(key)) {
            neighbor.fillProgress = 1;
          } else {
            neighbor.pulse = 1;
            if (playNotes && neighbor.type === "musical" && neighbor.frequency) {
              AudioManager.playPluck(neighbor.frequency, 0.9);
            }
          }
        }
      });
    }

    checkWinCondition();
  }

  function checkWinCondition() {
    const musicalTiles = tileList.filter((t) => t.type === "musical");
    const poweredMusical = musicalTiles.filter((t) => t.powered);
    const cistern = tileList.find((t) => t.type === "cistern");

    if (!cistern) return;

    if (cistern.powered && poweredMusical.length < musicalTiles.length) {
      const missing = musicalTiles.length - poweredMusical.length;
      stageHint.textContent = `Water reached the cistern, but ${missing} musical component(s) still need connection!`;
      return;
    }

    if (cistern.powered && poweredMusical.length === musicalTiles.length && !isSolved) {
      isSolved = true;
      stageHint.textContent = "All harmonic nodes energized — melody complete!";
      AudioManager.playVictoryMelody(activeLevel.victoryMelody);

      victoryTimerId = setTimeout(() => {
        victoryTitle.textContent = `${activeLevel.title} Awakened!`;
        victorySummary.textContent = `Cryo-water energized all ${musicalTiles.length} musical components and filled the cistern in ${moves} move${moves === 1 ? "" : "s"}.`;
        nextLevelBtn.hidden = !LevelManager.hasNextUnlockedLevel();
        victoryOverlay.hidden = false;
      }, 850);
    } else if (!isSolved) {
      stageHint.textContent = `${poweredMusical.length} of ${musicalTiles.length} musical components energized.`;
    }
  }

  /**
   * Maps a mouse event to a grid cell { col, row } or null if outside.
   */
  function getCellFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;

    const step = TILE_SIZE + TILE_GAP;
    const relX = x - gridOriginX;
    const relY = y - gridOriginY;

    if (relX < 0 || relY < 0) return null;

    const col = Math.floor(relX / step);
    const row = Math.floor(relY / step);

    if (col < 0 || col >= activeLevel.cols || row < 0 || row >= activeLevel.rows) {
      return null;
    }

    // Ignore clicks in the gap between tiles
    if (relX % step > TILE_SIZE || relY % step > TILE_SIZE) {
      return null;
    }

    return { col, row };
  }

  function handleCanvasMove(event) {
    if (!isPlaying || isSolved) {
      canvas.style.cursor = "default";
      hoveredCell = null;
      return;
    }

    const cell = getCellFromEvent(event);
    if (cell && grid[cell.row][cell.col].rotatable) {
      hoveredCell = cell;
      canvas.style.cursor = "pointer";
    } else {
      hoveredCell = null;
      canvas.style.cursor = "default";
    }
  }

  function handleCanvasClick(event) {
    if (!isPlaying || isSolved) return;

    const cell = getCellFromEvent(event);
    if (!cell) return;

    const tile = grid[cell.row][cell.col];
    if (tile.gearDriven) {
      AudioManager.playLocked();
      stageHint.textContent =
        "This Driven Gear is linked — click the Master Gear above it to turn both!";
      return;
    }
    if (!tile.rotatable) return;

    tile.rotation = (tile.rotation + 1) % 4;
    tile.totalRotations += 1;

    // Rotate any mechanically coupled gear in sync
    if (tile.linkedGear) {
      const target = grid[tile.linkedGear.row]?.[tile.linkedGear.col];
      if (target) {
        const dir = tile.linkedGear.dir;
        target.rotation = (target.rotation + dir + 4) % 4;
        target.totalRotations += dir;
      }
      AudioManager.playGearTurn();
    } else {
      AudioManager.playRotate();
    }

    moves += 1;
    movesCounter.textContent = String(moves);

    evaluateWaterFlow(true);
  }

  function startRenderLoop() {
    function frame() {
      if (!isPlaying) return;
      updateAnimations();
      drawPuzzleScene();
      animationFrameId = requestAnimationFrame(frame);
    }
    frame();
  }

  function updateAnimations() {
    flowPhase += 0.06;

    tileList.forEach((tile) => {
      const targetAngle = (tile.totalRotations * Math.PI) / 2;
      tile.visualAngle += (targetAngle - tile.visualAngle) * 0.25;

      // Progressive water wave fill along connected BFS order
      if (tile.powered && tile.fillProgress < 1) {
        tile.fillProgress = Math.min(1, tile.fillProgress + 0.08);
      }

      if (tile.pulse > 0.01) {
        tile.pulse *= 0.92;
      } else {
        tile.pulse = 0;
      }
    });

    if (isSolved && cisternFill < 1) {
      cisternFill = Math.min(1, cisternFill + 0.025);
    }
  }

  function drawPuzzleScene() {
    const w = canvas.width;
    const h = canvas.height;

    // Cryogenic chamber floor background
    const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 500);
    bgGrad.addColorStop(0, "#0b2544");
    bgGrad.addColorStop(0.65, "#051428");
    bgGrad.addColorStop(1, "#020a14");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle blueprint grid behind tiles
    ctx.save();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.07)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();

    // Draw every tile
    tileList.forEach((tile) => {
      const x = gridOriginX + tile.col * (TILE_SIZE + TILE_GAP);
      const y = gridOriginY + tile.row * (TILE_SIZE + TILE_GAP);
      const isHovered =
        hoveredCell && hoveredCell.col === tile.col && hoveredCell.row === tile.row;

      drawTileBackground(tile, x, y, isHovered);

      if (tile.type !== "empty") {
        drawTileContents(tile, x, y, isHovered);
      }
    });

    // Draw mechanical linkage indicators between coupled gears
    drawGearLinkages();
  }

  function drawTileBackground(tile, x, y, isHovered) {
    ctx.save();

    if (tile.type === "empty") {
      ctx.fillStyle = "rgba(6, 20, 38, 0.55)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
      ctx.lineWidth = 1;
    } else if (tile.type === "blocker") {
      ctx.fillStyle = "rgba(15, 36, 62, 0.72)";
      ctx.strokeStyle = "rgba(100, 116, 139, 0.35)";
      ctx.lineWidth = 1.5;
    } else {
      ctx.fillStyle = tile.powered
        ? "rgba(12, 42, 74, 0.9)"
        : "rgba(8, 28, 52, 0.85)";
      ctx.strokeStyle = isHovered
        ? "#e0f7ff"
        : tile.powered
          ? "#38bdf8"
          : tile.isGear
            ? "rgba(165, 243, 252, 0.5)"
            : "rgba(125, 211, 252, 0.35)";
      ctx.lineWidth = isHovered ? 2.5 : 1.5;

      if (isHovered || tile.powered) {
        ctx.shadowColor = isHovered ? "rgba(186, 230, 253, 0.65)" : "rgba(56, 189, 248, 0.35)";
        ctx.shadowBlur = isHovered ? 16 : 12;
      }
    }

    ctx.beginPath();
    ctx.roundRect(x, y, TILE_SIZE, TILE_SIZE, 14);
    ctx.fill();
    ctx.stroke();

    // Subtle corner rivets on interactive/functional tiles
    if (tile.type !== "empty" && tile.type !== "blocker") {
      ctx.fillStyle = tile.rotatable ? "rgba(125, 211, 252, 0.55)" : "rgba(148, 163, 184, 0.4)";
      const inset = 10;
      [
        [x + inset, y + inset],
        [x + TILE_SIZE - inset, y + inset],
        [x + inset, y + TILE_SIZE - inset],
        [x + TILE_SIZE - inset, y + TILE_SIZE - inset],
      ].forEach(([rx, ry]) => {
        ctx.beginPath();
        ctx.arc(rx, ry, 2, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.restore();
  }

  function drawTileContents(tile, x, y, isHovered) {
    const cx = x + TILE_SIZE / 2;
    const cy = y + TILE_SIZE / 2;
    const half = TILE_SIZE / 2;

    if (tile.type === "blocker") {
      drawBlockerFixture(cx, cy);
      return;
    }

    // Draw rotating gear teeth beneath the pipe channel
    if (tile.isGear) {
      drawGearWheel(cx, cy, tile);
    }

    // Determine downstream flow direction sign relative to the tile's base path
    const baseEntryPort =
      tile.entryDir === null ? null : (tile.entryDir - tile.rotation + 4) % 4;
    const flowSign =
      baseEntryPort !== null && baseEntryPort === tile.basePorts[1] ? 1 : -1;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tile.visualAngle);

    // Draw pipe channels according to base shape (in rotation=0 orientation)
    if (tile.shape === "straight") {
      strokePipePath(
        () => {
          ctx.beginPath();
          ctx.moveTo(0, -half);
          ctx.lineTo(0, half);
        },
        tile.powered,
        tile.fillProgress,
        flowSign
      );
    } else if (tile.shape === "corner") {
      strokePipePath(
        () => {
          ctx.beginPath();
          ctx.moveTo(0, -half);
          ctx.lineTo(0, 0);
          ctx.lineTo(half, 0);
        },
        tile.powered,
        tile.fillProgress,
        flowSign
      );
    } else if (tile.shape === "tee") {
      strokePipePath(
        () => {
          ctx.beginPath();
          ctx.moveTo(-half, 0);
          ctx.lineTo(half, 0);
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -half);
        },
        tile.powered,
        tile.fillProgress,
        flowSign
      );
    } else if (tile.shape === "bridge") {
      // Lower East-West channel
      strokePipePath(
        () => {
          ctx.beginPath();
          ctx.moveTo(-half, 0);
          ctx.lineTo(half, 0);
        },
        tile.bridgeChannels.ew,
        1,
        -1
      );
      // Dark insulating collar under the overpass arch
      ctx.strokeStyle = "#04101e";
      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, 18);
      ctx.stroke();
      // Upper North-South overpass channel
      strokePipePath(
        () => {
          ctx.beginPath();
          ctx.moveTo(0, -half);
          ctx.lineTo(0, half);
        },
        tile.bridgeChannels.ns,
        1,
        1
      );
    } else if (tile.shape === "source") {
      strokePipePath(
        () => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(half, 0);
        },
        true,
        1,
        -1
      );
    } else if (tile.shape === "cistern") {
      const inlet = tile.basePorts[0];
      const [ix, iy] =
        inlet === 0 ? [0, -half] : inlet === 1 ? [half, 0] : inlet === 2 ? [0, half] : [-half, 0];
      strokePipePath(
        () => {
          ctx.beginPath();
          ctx.moveTo(ix, iy);
          ctx.lineTo(0, 0);
        },
        tile.powered,
        tile.fillProgress,
        -1
      );
    }

    ctx.restore();

    // Draw upright center fixtures (so labels remain readable when rotating)
    if (tile.type === "source") {
      drawWaterSourceFixture(cx, cy);
    } else if (tile.type === "musical") {
      drawMusicalComponentFixture(cx, cy, tile);
    } else if (tile.type === "cistern") {
      drawCisternFixture(cx, cy, tile);
    } else if (tile.isGear) {
      drawGearBadge(x, y, tile);
    }

    // Subtle rotation hint badge on hovered rotatable tiles
    if (isHovered && tile.rotatable) {
      ctx.save();
      ctx.fillStyle = "rgba(186, 230, 253, 0.9)";
      ctx.font = "bold 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
      ctx.fillText("↻", x + TILE_SIZE - 8, y + 6);
      ctx.restore();
    }
  }

  function drawBlockerFixture(cx, cy) {
    ctx.save();
    ctx.strokeStyle = "rgba(125, 211, 252, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy - 22);
    ctx.lineTo(cx + 22, cy + 22);
    ctx.moveTo(cx + 22, cy - 22);
    ctx.lineTo(cx - 22, cy + 22);
    ctx.stroke();

    ctx.fillStyle = "rgba(15, 36, 62, 0.95)";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.4)";
    ctx.beginPath();
    ctx.roundRect(cx - 16, cy - 16, 32, 32, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawGearWheel(cx, cy, tile) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tile.visualAngle);

    const teeth = 12;
    const outerR = 44;
    const innerR = 35;

    ctx.fillStyle = tile.gearDriven
      ? "rgba(56, 189, 248, 0.16)"
      : "rgba(125, 211, 252, 0.22)";
    ctx.strokeStyle = tile.powered
      ? "#bae6fd"
      : tile.gearDriven
        ? "#38bdf8"
        : "#7dd3fc";
    ctx.lineWidth = 1.6;

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.35) / teeth) * Math.PI * 2;
      const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
      const a3 = ((i + 0.85) / teeth) * Math.PI * 2;
      if (i === 0) {
        ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      } else {
        ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      }
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawGearBadge(x, y, tile) {
    ctx.save();
    ctx.fillStyle = tile.gearDriven ? "#93c5fd" : "#e0f7ff";
    ctx.font = "bold 9px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText(tile.gearDriven ? "DRIVEN" : "MASTER", x + 8, y + TILE_SIZE - 6);
    ctx.restore();
  }

  function drawGearLinkages() {
    tileList.forEach((tile) => {
      if (!tile.linkedGear) return;
      const x1 = gridOriginX + tile.col * (TILE_SIZE + TILE_GAP) + TILE_SIZE / 2;
      const y1 = gridOriginY + tile.row * (TILE_SIZE + TILE_GAP) + TILE_SIZE;
      const target = grid[tile.linkedGear.row]?.[tile.linkedGear.col];
      if (!target) return;
      const x2 = gridOriginX + target.col * (TILE_SIZE + TILE_GAP) + TILE_SIZE / 2;
      const y2 = gridOriginY + target.row * (TILE_SIZE + TILE_GAP);

      ctx.save();
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 10;
      ctx.strokeStyle = "#bae6fd";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x1 - 10, y1 - 3);
      ctx.lineTo(x1 - 10, y2 + 3);
      ctx.moveTo(x1 + 10, y1 - 3);
      ctx.lineTo(x1 + 10, y2 + 3);
      ctx.stroke();
      ctx.restore();
    });
  }

  /**
   * Shared helper to render metallic cryo-conduit and animated flowing water.
   */
  function strokePipePath(tracePath, powered, fillProgress, flowSign) {
    ctx.lineJoin = "round";
    ctx.lineCap = "butt";

    // Outer metallic conduit
    ctx.strokeStyle = "#1e3a5f";
    ctx.lineWidth = 22;
    tracePath();
    ctx.stroke();

    // Inner rim highlight
    ctx.strokeStyle = powered ? "#38bdf8" : "#335c81";
    ctx.lineWidth = 14;
    tracePath();
    ctx.stroke();

    // Water channel core
    if (powered) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.25, fillProgress);
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 14;
      ctx.strokeStyle = "#bae6fd";
      ctx.lineWidth = 8;
      tracePath();
      ctx.stroke();

      // Animated water pulse dashes flowing downstream
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 12]);
      ctx.lineDashOffset = flowSign * flowPhase * 14;
      tracePath();
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = "#081c33";
      ctx.lineWidth = 8;
      tracePath();
      ctx.stroke();
    }
  }

  function drawWaterSourceFixture(cx, cy) {
    ctx.save();
    ctx.shadowColor = "rgba(56, 189, 248, 0.7)";
    ctx.shadowBlur = 16;

    // Glowing source tank
    ctx.fillStyle = "#0369a1";
    ctx.strokeStyle = "#bae6fd";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner ice-water droplet core
    ctx.fillStyle = "#7dd3fc";
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#021324";
    ctx.font = "bold 10px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SRC", cx, cy);
    ctx.restore();
  }

  function drawMusicalComponentFixture(cx, cy, tile) {
    ctx.save();

    // Expanding resonance ripple when newly powered
    if (tile.pulse > 0.02) {
      ctx.strokeStyle = `rgba(186, 230, 253, ${tile.pulse * 0.85})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 26 + (1 - tile.pulse) * 24, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (tile.powered) {
      ctx.shadowColor = "rgba(125, 211, 252, 0.85)";
      ctx.shadowBlur = 18;
    }

    // Harmonic chamber ring
    ctx.fillStyle = tile.powered ? "#0c4a6e" : "#0b223d";
    ctx.strokeStyle = tile.powered ? "#e0f7ff" : "#7dd3fc";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner brass-ice ring accent
    ctx.strokeStyle = tile.powered ? "#7dd3fc" : "rgba(125, 211, 252, 0.4)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 19, 0, Math.PI * 2);
    ctx.stroke();

    // Musical note symbol & pitch label
    ctx.fillStyle = tile.powered ? "#ffffff" : "#bae6fd";
    ctx.font = "bold 14px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`♪ ${tile.note}`, cx, cy);

    ctx.restore();
  }

  function drawCisternFixture(cx, cy, tile) {
    const tankW = 54;
    const tankH = 58;
    const left = cx - tankW / 2;
    const top = cy - tankH / 2;

    ctx.save();
    if (tile.powered) {
      ctx.shadowColor = "rgba(56, 189, 248, 0.75)";
      ctx.shadowBlur = 20;
    }

    // Tank shell
    ctx.fillStyle = "#06182c";
    ctx.strokeStyle = tile.powered ? "#e0f7ff" : "#7dd3fc";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(left, top, tankW, tankH, 10);
    ctx.fill();
    ctx.stroke();

    // Animated water fill level inside cistern
    const fillRatio = tile.powered ? Math.max(0.25, cisternFill) : 0;
    if (fillRatio > 0) {
      const fillH = (tankH - 6) * fillRatio;
      const fillTop = top + tankH - 3 - fillH;
      const waterGrad = ctx.createLinearGradient(0, fillTop, 0, top + tankH);
      waterGrad.addColorStop(0, "#bae6fd");
      waterGrad.addColorStop(1, "#0284c7");

      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.roundRect(left + 3, fillTop, tankW - 6, fillH, 7);
      ctx.fill();
    }

    ctx.fillStyle = tile.powered && cisternFill > 0.5 ? "#031526" : "#e0f7ff";
    ctx.font = "bold 10px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CISTERN", cx, cy - 6);
    ctx.font = "bold 12px 'Segoe UI', sans-serif";
    ctx.fillText(`♪ ${tile.note}`, cx, cy + 10);

    ctx.restore();
  }

  return { init };
})();

document.addEventListener("DOMContentLoaded", Game.init);
