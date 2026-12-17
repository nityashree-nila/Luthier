/**
 * game.js
 * Main controller for Luthier Archimedes.
 * Handles screen transitions, modal controls, audio toggle, and the canvas stage.
 */

const Game = (() => {
  // DOM Elements
  const titleScreen = document.getElementById("title-screen");
  const gameScreen = document.getElementById("game-screen");

  const startBtn = document.getElementById("start-btn");
  const instructionsBtn = document.getElementById("instructions-btn");
  const backToMenuBtn = document.getElementById("back-to-menu-btn");

  const instructionsModal = document.getElementById("instructions-modal");
  const closeInstructionsBtn = document.getElementById("close-instructions-btn");
  const modalStartBtn = document.getElementById("modal-start-btn");

  const audioToggleBtn = document.getElementById("audio-toggle-btn");
  const audioLabel = document.getElementById("audio-label");
  const audioIcon = audioToggleBtn.querySelector(".audio-icon");

  const levelBadge = document.getElementById("level-badge");
  const levelTitle = document.getElementById("level-title");
  const stageHint = document.getElementById("stage-hint");

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  // Game state
  let isPlaying = false;
  let animationFrameId = null;
  let stringStates = [];

  /**
   * Initializes event listeners when the page loads.
   */
  function init() {
    startBtn.addEventListener("click", startGame);
    instructionsBtn.addEventListener("click", openInstructions);
    closeInstructionsBtn.addEventListener("click", closeInstructions);
    modalStartBtn.addEventListener("click", () => {
      closeInstructions();
      startGame();
    });

    backToMenuBtn.addEventListener("click", returnToMenu);
    audioToggleBtn.addEventListener("click", handleAudioToggle);

    // Close instructions modal when clicking outside the card or pressing Escape
    instructionsModal.addEventListener("click", (event) => {
      if (event.target === instructionsModal) {
        closeInstructions();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !instructionsModal.hidden) {
        closeInstructions();
      }
    });

    // Interactive string plucking on the starter workbench canvas
    canvas.addEventListener("click", handleCanvasClick);
  }

  /**
   * Transitions from the Title Screen to the Game Workspace.
   */
  function startGame() {
    AudioManager.playStartChord();
    LevelManager.reset();

    const level = LevelManager.getCurrentLevel();
    levelBadge.textContent = level.badge;
    levelTitle.textContent = level.title;
    stageHint.textContent = level.hint;

    // Prepare string vibration amplitudes for the preview canvas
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
   * Returns from the Game Workspace back to the Title Screen.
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
  }

  function openInstructions() {
    AudioManager.playClick();
    instructionsModal.hidden = false;
    closeInstructionsBtn.focus();
  }

  function closeInstructions() {
    AudioManager.playClick();
    instructionsModal.hidden = true;
    instructionsBtn.focus();
  }

  function handleAudioToggle() {
    const muted = AudioManager.toggleMute();
    audioToggleBtn.setAttribute("aria-pressed", String(!muted));
    audioIcon.textContent = muted ? "🔇" : "🔊";
    audioLabel.textContent = muted ? "Sound: Off" : "Sound: On";
  }

  /**
   * Checks if the player clicked near one of the workbench strings and plucks it.
   */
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

  /**
   * Main animation loop for the starter workbench canvas.
   */
  function startRenderLoop() {
    function frame() {
      if (!isPlaying) return;
      drawWorkbench();
      animationFrameId = requestAnimationFrame(frame);
    }
    frame();
  }

  /**
   * Draws a warm luthier soundboard preview with interactive vibrating strings.
   */
  function drawWorkbench() {
    const w = canvas.width;
    const h = canvas.height;

    // Wooden workbench background
    const woodGrad = ctx.createLinearGradient(0, 0, 0, h);
    woodGrad.addColorStop(0, "#2f1b10");
    woodGrad.addColorStop(0.5, "#3d2315");
    woodGrad.addColorStop(1, "#24140c");
    ctx.fillStyle = woodGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle blueprint / geometry circles behind the soundboard
    ctx.save();
    ctx.strokeStyle = "rgba(212, 166, 86, 0.14)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 175, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 110, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Soundboard body
    const boardX = 110;
    const boardY = 120;
    const boardW = w - 220;
    const boardH = 290;

    ctx.fillStyle = "#6e3b1f";
    ctx.strokeStyle = "#d4a656";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(boardX, boardY, boardW, boardH, 24);
    ctx.fill();
    ctx.stroke();

    // Central rosette sound hole
    ctx.fillStyle = "#1b0e08";
    ctx.strokeStyle = "#f2cb7c";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(w / 2, boardY + boardH / 2, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Left nut and right bridge
    const leftX = boardX + 42;
    const rightX = boardX + boardW - 42;

    ctx.fillStyle = "#e8d2a6";
    ctx.fillRect(leftX - 5, boardY + 28, 10, boardH - 56);
    ctx.fillRect(rightX - 5, boardY + 28, 10, boardH - 56);

    // Draw each interactive string
    stringStates.forEach((str) => {
      if (str.vibration > 0.1) {
        str.phase += 0.55;
        str.vibration *= 0.93;
      } else {
        str.vibration = 0;
      }

      const offset = Math.sin(str.phase) * str.vibration;

      ctx.strokeStyle = str.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(leftX, str.y);
      ctx.quadraticCurveTo(w / 2, str.y + offset, rightX, str.y);
      ctx.stroke();

      // Note label beside the nut
      ctx.fillStyle = "#f8eedc";
      ctx.font = "bold 14px Georgia, serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(str.label, leftX - 16, str.y);
    });

    // Friendly header note inside the canvas
    ctx.fillStyle = "rgba(248, 238, 220, 0.85)";
    ctx.font = "16px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Levels coming soon — test the workshop strings below!", w / 2, 66);
  }

  return { init };
})();

document.addEventListener("DOMContentLoaded", Game.init);
