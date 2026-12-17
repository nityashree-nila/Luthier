/**
 * game.js
 * Main controller for Luthier Archimedes (Cryogenic Vault Edition).
 * Connects Play, Level Selection, Instructions, Sound buttons, and canvas preview.
 */

const Game = (() => {
  // Screens
  const titleScreen = document.getElementById("title-screen");
  const gameScreen = document.getElementById("game-screen");

  // Main menu buttons
  const playBtn = document.getElementById("play-btn");
  const levelSelectBtn = document.getElementById("level-select-btn");
  const instructionsBtn = document.getElementById("instructions-btn");
  const audioToggleBtn = document.getElementById("audio-toggle-btn");
  const audioLabel = document.getElementById("audio-label");
  const audioIcon = audioToggleBtn.querySelector(".audio-icon");

  const selectedChamberName = document.getElementById("selected-chamber-name");

  // HUD elements
  const backToMenuBtn = document.getElementById("back-to-menu-btn");
  const hudAudioBtn = document.getElementById("hud-audio-btn");
  const hudAudioLabel = document.getElementById("hud-audio-label");
  const hudAudioIcon = hudAudioBtn.querySelector(".hud-audio-icon");
  const levelBadge = document.getElementById("level-badge");
  const levelTitle = document.getElementById("level-title");
  const stageHint = document.getElementById("stage-hint");

  // Instructions modal
  const instructionsModal = document.getElementById("instructions-modal");
  const closeInstructionsBtn = document.getElementById("close-instructions-btn");
  const modalPlayBtn = document.getElementById("modal-play-btn");

  // Level selection modal
  const levelSelectModal = document.getElementById("level-select-modal");
  const closeLevelSelectBtn = document.getElementById("close-level-select-btn");
  const levelGrid = document.getElementById("level-grid");
  const levelSelectFeedback = document.getElementById("level-select-feedback");
  const launchSelectedBtn = document.getElementById("launch-selected-btn");

  // Canvas
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  let isPlaying = false;
  let animationFrameId = null;
  let stringStates = [];
  let lastTriggerBtn = null;

  /**
   * Initializes UI event listeners and renders initial chamber state.
   */
  function init() {
    playBtn.addEventListener("click", startGame);
    levelSelectBtn.addEventListener("click", openLevelSelect);
    instructionsBtn.addEventListener("click", openInstructions);
    audioToggleBtn.addEventListener("click", handleAudioToggle);

    backToMenuBtn.addEventListener("click", returnToMenu);
    hudAudioBtn.addEventListener("click", handleAudioToggle);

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

    // Backdrop click closes open modals
    [instructionsModal, levelSelectModal].forEach((modal) => {
      modal.addEventListener("click", (event) => {
        if (event.target === modal) {
          closeModal(modal);
        }
      });
    });

    // Escape key closes whichever modal is open
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (!instructionsModal.hidden) closeModal(instructionsModal);
      if (!levelSelectModal.hidden) closeModal(levelSelectModal);
    });

    canvas.addEventListener("click", handleCanvasClick);

    updateSelectedChamberBanner();
    syncAudioButtons(AudioManager.getMuted());
  }

  /**
   * Updates the selected chamber indicator on the main menu.
   */
  function updateSelectedChamberBanner() {
    const level = LevelManager.getCurrentLevel();
    selectedChamberName.textContent = `${level.badge} — ${level.title}`;
  }

  /**
   * Populates the Level Selection grid from LevelManager.
   */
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
        levelSelectFeedback.textContent = `${level.badge}: ${level.title} ready for calibration.`;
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

  /**
   * Launches the selected cryogenic chamber workspace.
   */
  function startGame() {
    AudioManager.playStartChord();
    const level = LevelManager.getCurrentLevel();

    levelBadge.textContent = level.badge;
    levelTitle.textContent = level.title;
    stageHint.textContent = level.hint;

    stringStates = level.strings.map((str, idx) => ({
      ...str,
      y: 175 + idx * 58,
      vibration: 0,
      phase: 0,
    }));

    titleScreen.hidden = true;
    titleScreen.classList.remove("active");

    gameScreen.hidden = false;
    gameScreen.classList.add("active");

    isPlaying = true;
    startRenderLoop();
  }

  /**
   * Returns to the Main Menu screen.
   */
  function returnToMenu() {
    AudioManager.playClick();
    isPlaying = false;

    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }

    gameScreen.hidden = true;
    gameScreen.classList.remove("active");

    titleScreen.hidden = false;
    titleScreen.classList.add("active");
    playBtn.focus();
  }

  function handleCanvasClick(event) {
    if (!isPlaying) return;

    const rect = canvas.getBoundingClientRect();
    const scaleY = canvas.height / rect.height;
    const clickY = (event.clientY - rect.top) * scaleY;

    stringStates.forEach((str) => {
      if (Math.abs(clickY - str.y) <= 22) {
        str.vibration = 14;
        str.phase = 0;
        AudioManager.playPluck(str.frequency, 1.0);
      }
    });
  }

  function startRenderLoop() {
    function frame() {
      if (!isPlaying) return;
      drawCryoVaultCanvas();
      animationFrameId = requestAnimationFrame(frame);
    }
    frame();
  }

  /**
   * Renders the glowing blue ice resonance deck for the active chamber preview.
   */
  function drawCryoVaultCanvas() {
    const w = canvas.width;
    const h = canvas.height;

    // Deep cryogenic chamber backdrop
    const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 480);
    bgGrad.addColorStop(0, "#0b2747");
    bgGrad.addColorStop(0.6, "#06162b");
    bgGrad.addColorStop(1, "#020a14");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle holographic cryo circles
    ctx.save();
    ctx.strokeStyle = "rgba(125, 211, 252, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 185, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 118, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Frosted glass acoustic deck
    const deckX = 110;
    const deckY = 120;
    const deckW = w - 220;
    const deckH = 290;

    ctx.save();
    ctx.shadowColor = "rgba(56, 189, 248, 0.35)";
    ctx.shadowBlur = 24;
    ctx.fillStyle = "rgba(10, 34, 62, 0.78)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(deckX, deckY, deckW, deckH, 24);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Central cryo-core aperture
    ctx.save();
    ctx.shadowColor = "rgba(125, 211, 252, 0.55)";
    ctx.shadowBlur = 20;
    ctx.fillStyle = "#031121";
    ctx.strokeStyle = "#bae6fd";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, deckY + deckH / 2, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Left and right cryo-titanium bridges
    const leftX = deckX + 44;
    const rightX = deckX + deckW - 44;

    ctx.fillStyle = "#bae6fd";
    ctx.fillRect(leftX - 5, deckY + 28, 10, deckH - 56);
    ctx.fillRect(rightX - 5, deckY + 28, 10, deckH - 56);

    // Draw glowing blue ice strings
    stringStates.forEach((str) => {
      if (str.vibration > 0.1) {
        str.phase += 0.58;
        str.vibration *= 0.93;
      } else {
        str.vibration = 0;
      }

      const offset = Math.sin(str.phase) * str.vibration;

      ctx.save();
      ctx.shadowColor = str.color;
      ctx.shadowBlur = str.vibration > 0.5 ? 18 : 10;
      ctx.strokeStyle = str.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(leftX, str.y);
      ctx.quadraticCurveTo(w / 2, str.y + offset, rightX, str.y);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#e0f7ff";
      ctx.font = "bold 14px 'Segoe UI', sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(str.label, leftX - 16, str.y);
    });

    ctx.fillStyle = "rgba(186, 230, 253, 0.88)";
    ctx.font = "16px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Cryo-Vault Calibration Deck — Pluck the glowing ice strings!", w / 2, 66);
  }

  return { init };
})();

document.addEventListener("DOMContentLoaded", Game.init);
