(function (global) {
  'use strict';

  const BEST_SCORE_KEY = 'potion_panic_best_score';
  const { INGREDIENTS, CHARACTER_TYPES, matchIngredients, drawIngredientIcon, drawPotionBottle, drawBackground, drawCustomer, drawCauldron } = global.PotionArt;

  const RECIPE_NAMES = {
    '0,1': 'Twilight Fizz',
    '0,2': 'Lunar Radiance',
    '0,3': 'Midnight Veil',
    '0,4': 'Mistborn Tonic',
    '1,2': 'Sunfire Draught',
    '1,3': 'Phoenix Ash',
    '1,4': 'Cinder Sprout',
    '2,3': 'Astral Dream',
    '2,4': 'Dewdrop Nectar',
    '3,4': 'Venombloom',
    '0,1,2': 'Eclipse Elixir',
    '0,1,3': 'Bloodmoon Brew',
    '0,1,4': 'Steamheart Tonic',
    '0,2,3': 'Nebula Essence',
    '0,2,4': 'Fairy Tide',
    '0,3,4': 'Bogwitch Draft',
    '1,2,3': 'Comet Spark',
    '1,2,4': 'Hearthglow Tea',
    '1,3,4': 'Bramble Flare',
    '2,3,4': 'Mystic Canopy'
  };

  const TWO_ING_KEYS = Object.keys(RECIPE_NAMES).filter((k) => k.split(',').length === 2);
  const THREE_ING_KEYS = Object.keys(RECIPE_NAMES).filter((k) => k.split(',').length === 3);

  function sortKey(arr) {
    return [...arr].sort((a, b) => a - b).join(',');
  }

  function getRecipeName(ingredients) {
    if (!ingredients.length) return 'Empty';
    const key = sortKey(ingredients);
    if (RECIPE_NAMES[key]) return RECIPE_NAMES[key];
    if (ingredients.length === 1) return `Simmering ${INGREDIENTS[ingredients[0]].short}`;
    return 'Unstable Brew';
  }

  class PotionPanicGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.audio = new global.SoundEngine();

      // DOM elements
      this.dom = {
        hudScore: document.getElementById('hud-score'),
        hudBest: document.getElementById('hud-best'),
        hudCombo: document.getElementById('hud-combo'),
        hudComboText: document.getElementById('hud-combo-text'),
        hudLevel: document.getElementById('hud-level'),
        hudHearts: Array.from(document.querySelectorAll('#hud-hearts .heart')),
        btnMute: document.getElementById('btn-mute'),
        iconSoundOn: document.getElementById('icon-sound-on'),
        iconSoundOff: document.getElementById('icon-sound-off'),
        btnPause: document.getElementById('btn-pause'),
        cauldronSlots: Array.from(document.querySelectorAll('#cauldron-slots .slot-dot')),
        cauldronName: document.getElementById('cauldron-recipe-name'),
        btnDump: document.getElementById('btn-dump'),
        btnServe: document.getElementById('btn-serve'),
        ingButtons: Array.from(document.querySelectorAll('.ing-btn')),
        overlayStart: document.getElementById('overlay-start'),
        overlayPause: document.getElementById('overlay-pause'),
        overlayGameOver: document.getElementById('overlay-gameover'),
        startBest: document.getElementById('start-best'),
        btnStart: document.getElementById('btn-start'),
        btnResume: document.getElementById('btn-resume'),
        btnPauseRestart: document.getElementById('btn-pause-restart'),
        btnPauseMute: document.getElementById('btn-pause-mute'),
        goScore: document.getElementById('go-score'),
        goBest: document.getElementById('go-best'),
        goServed: document.getElementById('go-served'),
        goCombo: document.getElementById('go-combo'),
        newRecordBadge: document.getElementById('new-record-badge'),
        btnRestart: document.getElementById('btn-restart'),
        btnHome: document.getElementById('btn-home'),
        announcer: document.getElementById('sr-announcer')
      };

      // Viewport metrics
      this.width = 400;
      this.height = 400;
      this.dpr = 1;

      // Persistent best score
      this.bestScore = this._loadBestScore();

      // Game state
      this.state = 'start'; // 'start' | 'playing' | 'paused' | 'gameover'
      this.time = 0;
      this.lastFrame = 0;
      this.score = 0;
      this.hearts = 3;
      this.level = 1;
      this.servedCount = 0;
      this.combo = 1;
      this.bestCombo = 1;
      this._recordBeatenThisRun = false;

      // Counter entities
      this.slots = [null, null, null];
      this.slotHitBoxes = [null, null, null];
      this.targetSlot = 1;
      this.spawnTimer = 0;
      this.cauldron = [];
      this.cauldronPulse = 0;
      this.cauldronShake = 0;
      this.screenShake = 0;

      // Visual FX
      this.projectiles = [];
      this.particles = [];
      this.popups = [];
      this.ambientSteamTimer = 0;

      this._bindEvents();
      this._resize();
      this._syncMuteUI();
      this._syncBestUI();
      this._syncCauldronUI();

      requestAnimationFrame((ts) => this._loop(ts));
    }

    _loadBestScore() {
      try {
        const val = parseInt(localStorage.getItem(BEST_SCORE_KEY) || '0', 10);
        return Number.isFinite(val) && val > 0 ? val : 0;
      } catch (_) {
        return 0;
      }
    }

    _saveBestScore(val) {
      try {
        localStorage.setItem(BEST_SCORE_KEY, String(val));
      } catch (_) {
        // Ignore storage errors
      }
    }

    _announce(text) {
      if (this.dom.announcer) {
        this.dom.announcer.textContent = text;
      }
    }

    _bindEvents() {
      window.addEventListener('resize', () => this._resize());

      // Auto-pause when switching tabs during active play
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.state === 'playing') {
          this.pauseGame();
        }
      });

      // Buttons
      this.dom.btnStart.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        this.startNewGame();
      });

      this.dom.btnPause.addEventListener('click', () => {
        this.audio.playClick();
        if (this.state === 'playing') this.pauseGame();
        else if (this.state === 'paused') this.resumeGame();
      });

      this.dom.btnResume.addEventListener('click', () => {
        this.audio.playClick();
        this.resumeGame();
      });

      this.dom.btnPauseRestart.addEventListener('click', () => {
        this.audio.playClick();
        this.startNewGame();
      });

      this.dom.btnRestart.addEventListener('click', () => {
        this.audio.playClick();
        this.startNewGame();
      });

      this.dom.btnHome.addEventListener('click', () => {
        this.audio.playClick();
        this.showStartScreen();
      });

      const handleMute = () => {
        this.audio.toggleMute();
        this._syncMuteUI();
      };
      this.dom.btnMute.addEventListener('click', handleMute);
      this.dom.btnPauseMute.addEventListener('click', handleMute);

      this.dom.btnDump.addEventListener('click', () => this.dumpCauldron());
      this.dom.btnServe.addEventListener('click', () => this.serveAction());

      // Ingredient buttons (pointerdown feels instantaneous on mobile & desktop)
      this.dom.ingButtons.forEach((btn) => {
        const ingId = parseInt(btn.dataset.ing, 10);
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.addIngredient(ingId);
        });
      });

      // Canvas tap-to-serve or target customer
      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.state !== 'playing') return;
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;

        // Check customer hit boxes
        for (let i = 0; i < 3; i++) {
          const box = this.slotHitBoxes[i];
          if (box && this.slots[i]) {
            if (px >= box.x && px <= box.x + box.w && py >= box.y && py <= box.y + box.h) {
              this.targetSlot = i;
              if (this.cauldron.length > 0) {
                this.serveCustomer(i);
              } else {
                this.audio.playClick();
              }
              return;
            }
          }
        }
      });

      // Keyboard controls
      window.addEventListener('keydown', (e) => {
        if (e.repeat) return;
        const key = e.key.toLowerCase();

        if (key === 'm') {
          this.audio.toggleMute();
          this._syncMuteUI();
          return;
        }

        if (key === 'p' || key === 'escape') {
          if (this.state === 'playing') this.pauseGame();
          else if (this.state === 'paused') this.resumeGame();
          return;
        }

        if (this.state === 'start' && (key === 'enter' || key === ' ')) {
          e.preventDefault();
          this.audio.unlock();
          this.audio.playClick();
          this.startNewGame();
          return;
        }

        if ((this.state === 'gameover' || this.state === 'paused') && key === 'r') {
          this.audio.playClick();
          this.startNewGame();
          return;
        }

        if (this.state !== 'playing') return;

        if (key >= '1' && key <= '5') {
          const idx = parseInt(key, 10) - 1;
          this.flashIngredientButton(idx);
          this.addIngredient(idx);
        } else if (key === ' ' || key === 'enter') {
          e.preventDefault();
          this.serveAction();
        } else if (key === 'x' || key === 'backspace' || key === 'delete') {
          e.preventDefault();
          this.dumpCauldron();
        } else if (key === 'arrowleft' || key === 'a') {
          this._cycleTarget(-1);
        } else if (key === 'arrowright' || key === 'd') {
          this._cycleTarget(1);
        }
      });
    }

    _cycleTarget(dir) {
      for (let step = 1; step <= 3; step++) {
        const candidate = (this.targetSlot + dir * step + 3) % 3;
        if (this.slots[candidate]) {
          this.targetSlot = candidate;
          this.audio.playClick();
          return;
        }
      }
    }

    flashIngredientButton(idx) {
      const btn = this.dom.ingButtons[idx];
      if (!btn) return;
      btn.classList.add('pressed');
      setTimeout(() => btn.classList.remove('pressed'), 110);
    }

    _resize() {
      const wrap = this.canvas.parentElement;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      this.width = Math.max(280, rect.width);
      this.height = Math.max(220, rect.height);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    _syncMuteUI() {
      const muted = this.audio.isMuted();
      this.dom.iconSoundOn.classList.toggle('hidden', muted);
      this.dom.iconSoundOff.classList.toggle('hidden', !muted);
      this.dom.btnMute.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
      this.dom.btnPauseMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
    }

    _syncBestUI() {
      this.dom.hudBest.textContent = String(this.bestScore);
      this.dom.startBest.textContent = String(this.bestScore);
    }

    _syncHudUI() {
      this.dom.hudScore.textContent = String(this.score);
      this.dom.hudBest.textContent = String(this.bestScore);
      this.dom.hudLevel.textContent = `LVL ${this.level}`;

      if (this.combo > 1) {
        this.dom.hudCombo.classList.remove('hidden');
        this.dom.hudComboText.textContent = `x${this.combo}`;
      } else {
        this.dom.hudCombo.classList.add('hidden');
      }

      this.dom.hudHearts.forEach((el, idx) => {
        el.classList.toggle('active', idx < this.hearts);
      });
    }

    _syncCauldronUI() {
      this.dom.cauldronSlots.forEach((dot, idx) => {
        const ingId = this.cauldron[idx];
        if (ingId !== undefined) {
          const ing = INGREDIENTS[ingId];
          dot.classList.add('filled');
          dot.style.backgroundColor = ing.color;
          dot.style.color = ing.glow;
        } else {
          dot.classList.remove('filled');
          dot.style.backgroundColor = '';
          dot.style.color = '';
        }
      });

      const name = getRecipeName(this.cauldron);
      this.dom.cauldronName.textContent = name;
      this.dom.cauldronName.classList.toggle('empty', this.cauldron.length === 0);

      const hasMatch = this._findMatchingSlot() !== -1;
      this.dom.cauldronName.classList.toggle('match', hasMatch);
      this.dom.btnServe.classList.toggle('ready', hasMatch);
    }

    showStartScreen() {
      this.state = 'start';
      this.dom.overlayStart.classList.remove('hidden');
      this.dom.overlayPause.classList.add('hidden');
      this.dom.overlayGameOver.classList.add('hidden');
      this.dom.btnPause.classList.add('hidden');
      this._syncBestUI();
    }

    startNewGame() {
      this.state = 'playing';
      this.score = 0;
      this.hearts = 3;
      this.level = 1;
      this.servedCount = 0;
      this.combo = 1;
      this.bestCombo = 1;
      this._recordBeatenThisRun = false;
      this.slots = [null, null, null];
      this.slotHitBoxes = [null, null, null];
      this.targetSlot = 1;
      this.spawnTimer = 0.25;
      this.cauldron = [];
      this.cauldronPulse = 0;
      this.cauldronShake = 0;
      this.screenShake = 0;
      this.projectiles = [];
      this.particles = [];
      this.popups = [];

      this.dom.overlayStart.classList.add('hidden');
      this.dom.overlayPause.classList.add('hidden');
      this.dom.overlayGameOver.classList.add('hidden');
      this.dom.btnPause.classList.remove('hidden');

      this._syncHudUI();
      this._syncCauldronUI();
      this._announce('Shop opened! Customers are arriving.');
    }

    pauseGame() {
      if (this.state !== 'playing') return;
      this.state = 'paused';
      this.dom.overlayPause.classList.remove('hidden');
      this._syncMuteUI();
    }

    resumeGame() {
      if (this.state !== 'paused') return;
      this.state = 'playing';
      this.lastFrame = performance.now();
      this.dom.overlayPause.classList.add('hidden');
    }

    triggerGameOver() {
      this.state = 'gameover';
      this.audio.playGameOver();
      this.dom.btnPause.classList.add('hidden');

      const isRecord = this.score > 0 && this.score >= this.bestScore && this._recordBeatenThisRun;
      this.dom.goScore.textContent = String(this.score);
      this.dom.goBest.textContent = String(this.bestScore);
      this.dom.goServed.textContent = String(this.servedCount);
      this.dom.goCombo.textContent = `x${this.bestCombo}`;
      this.dom.newRecordBadge.classList.toggle('hidden', !isRecord);

      this.dom.overlayGameOver.classList.remove('hidden');
      this._announce(`Game over. Final score ${this.score}.`);
    }

    _getDifficultyConfig() {
      const lvl = this.level;
      const maxCustomers = lvl === 1 ? 2 : 3;
      const threeIngChance = lvl === 1 ? 0 : Math.min(0.75, 0.22 + (lvl - 2) * 0.14);
      const basePatience = Math.max(10.5, 19.5 - (lvl - 1) * 1.35);
      const spawnInterval = Math.max(1.35, 3.2 - (lvl - 1) * 0.28);
      return { maxCustomers, threeIngChance, basePatience, spawnInterval };
    }

    _spawnCustomer() {
      const cfg = this._getDifficultyConfig();
      const activeCount = this.slots.filter(Boolean).length;
      if (activeCount >= cfg.maxCustomers) return;

      const openIndices = [];
      for (let i = 0; i < 3; i++) {
        if (!this.slots[i]) openIndices.push(i);
      }
      if (!openIndices.length) return;

      const slotIdx = openIndices[Math.floor(Math.random() * openIndices.length)];
      const useThree = Math.random() < cfg.threeIngChance;
      const pool = useThree ? THREE_ING_KEYS : TWO_ING_KEYS;
      const key = pool[Math.floor(Math.random() * pool.length)];
      const ingredients = key.split(',').map(Number);

      // Slight extra patience for 3-ingredient brews
      const maxPatience = cfg.basePatience + (useThree ? 2.5 : 0);
      const type = CHARACTER_TYPES[Math.floor(Math.random() * CHARACTER_TYPES.length)];

      this.slots[slotIdx] = {
        slotIdx,
        type,
        recipe: {
          name: RECIPE_NAMES[key],
          ingredients
        },
        patience: maxPatience,
        maxPatience,
        spawnAnim: 0,
        seed: Math.random() * 10
      };

      // Auto-focus newly arrived customer if current target is empty
      if (!this.slots[this.targetSlot]) {
        this.targetSlot = slotIdx;
      }

      this.audio.playCustomerArrive();
    }

    _getCauldronPos() {
      return {
        x: this.width * 0.5,
        y: this.height * 0.77
      };
    }

    _getCustomerPos(slotIdx) {
      const xs = [this.width * 0.2, this.width * 0.5, this.width * 0.8];
      const scale = Math.max(0.65, Math.min(1.12, this.width / 430, this.height / 340));
      return {
        x: xs[slotIdx],
        y: this.height * 0.52,
        scale
      };
    }

    addIngredient(ingId) {
      if (this.state !== 'playing') return;
      if (ingId < 0 || ingId >= INGREDIENTS.length) return;

      const cauldronPos = this._getCauldronPos();
      if (this.cauldron.length >= 3) {
        this.cauldronShake = 1;
        this.audio.playWrong();
        this._spawnPopup(cauldronPos.x, cauldronPos.y - 54, 'Cauldron Full!', '#ffd43b');
        return;
      }

      this.cauldron.push(ingId);
      this.cauldronPulse = 1;
      this.audio.playToss(ingId, this.cauldron.length);
      this._syncCauldronUI();

      // Launch flying ingredient orb from bottom tray into cauldron
      const startX = this.width * ((ingId + 0.5) / 5);
      const startY = this.height + 16;
      this.projectiles.push({
        kind: 'ingredient',
        ingId,
        startX,
        startY,
        endX: cauldronPos.x,
        endY: cauldronPos.y - 14,
        progress: 0,
        duration: 0.22
      });
    }

    dumpCauldron() {
      if (this.state !== 'playing') return;
      const cauldronPos = this._getCauldronPos();
      if (this.cauldron.length === 0) {
        this.cauldronShake = 0.5;
        return;
      }

      this.cauldron = [];
      this.combo = 1;
      this.cauldronPulse = 0.6;
      this.audio.playDump();
      this._syncCauldronUI();
      this._syncHudUI();

      this._spawnBurst(cauldronPos.x, cauldronPos.y - 16, '#b9add6', 12);
      this._spawnPopup(cauldronPos.x, cauldronPos.y - 52, 'Dumped!', '#b9add6');
    }

    _findMatchingSlot() {
      // Prefer targeted slot if it matches
      if (this.slots[this.targetSlot]) {
        const res = matchIngredients(this.slots[this.targetSlot].recipe.ingredients, this.cauldron);
        if (res.fullMatch) return this.targetSlot;
      }

      // Otherwise choose lowest-patience matching customer
      let bestIdx = -1;
      let lowestRatio = Infinity;
      for (let i = 0; i < 3; i++) {
        const c = this.slots[i];
        if (!c) continue;
        const res = matchIngredients(c.recipe.ingredients, this.cauldron);
        if (res.fullMatch) {
          const ratio = c.patience / c.maxPatience;
          if (ratio < lowestRatio) {
            lowestRatio = ratio;
            bestIdx = i;
          }
        }
      }
      return bestIdx;
    }

    serveAction() {
      if (this.state !== 'playing') return;
      const cauldronPos = this._getCauldronPos();

      if (this.cauldron.length === 0) {
        this.cauldronShake = 0.6;
        this._spawnPopup(cauldronPos.x, cauldronPos.y - 54, 'Toss Ingredients!', '#ffe066');
        return;
      }

      const matchIdx = this._findMatchingSlot();
      if (matchIdx !== -1) {
        this.serveCustomer(matchIdx);
        return;
      }

      // Serve to targeted (or first active) customer to give clear mistake feedback
      const fallbackIdx = this.slots[this.targetSlot]
        ? this.targetSlot
        : this.slots.findIndex(Boolean);

      if (fallbackIdx !== -1) {
        this.serveCustomer(fallbackIdx);
      } else {
        this.cauldronShake = 0.7;
        this.audio.playWrong();
        this._spawnPopup(cauldronPos.x, cauldronPos.y - 54, 'No Customers!', '#ffd43b');
      }
    }

    serveCustomer(slotIdx) {
      const customer = this.slots[slotIdx];
      if (!customer) return;

      const cauldronPos = this._getCauldronPos();
      const custPos = this._getCustomerPos(slotIdx);

      if (this.cauldron.length === 0) {
        this._spawnPopup(cauldronPos.x, cauldronPos.y - 54, 'Cauldron Empty!', '#ffe066');
        return;
      }

      const { fullMatch } = matchIngredients(customer.recipe.ingredients, this.cauldron);

      if (fullMatch) {
        // Success!
        const ratio = customer.patience / customer.maxPatience;
        const basePoints = customer.recipe.ingredients.length === 3 ? 150 : 100;
        const speedBonus = ratio > 0.6 ? 40 : 0;
        const earned = (basePoints + speedBonus) * this.combo;

        this.score += earned;
        if (this.score > this.bestScore) {
          this.bestScore = this.score;
          this._recordBeatenThisRun = true;
          this._saveBestScore(this.bestScore);
        }

        this.servedCount += 1;
        this.combo = Math.min(5, this.combo + 1);
        this.bestCombo = Math.max(this.bestCombo, this.combo);

        const newLevel = Math.floor(this.servedCount / 5) + 1;
        if (newLevel > this.level) {
          this.level = newLevel;
          this.audio.playLevelUp();
          this._spawnPopup(this.width * 0.5, this.height * 0.25, `LEVEL ${this.level}!`, '#ffe066');
        } else {
          this.audio.playServeSuccess(this.combo);
        }

        // Launch flying potion bottle to customer
        const bottleColor = global.PotionArt.blendColors(
          this.cauldron.map((id) => INGREDIENTS[id].color)
        );
        this.projectiles.push({
          kind: 'potion',
          color: bottleColor,
          startX: cauldronPos.x,
          startY: cauldronPos.y - 20,
          endX: custPos.x,
          endY: custPos.y,
          progress: 0,
          duration: 0.22
        });

        this._spawnBurst(custPos.x, custPos.y - 10, '#4be39a', 16);
        const label = speedBonus > 0 ? `+${earned} FAST!` : `+${earned}`;
        this._spawnPopup(custPos.x, custPos.y - 42, label, '#7ef7be');

        // Clear customer & cauldron
        this.slots[slotIdx] = null;
        this.slotHitBoxes[slotIdx] = null;
        this.cauldron = [];
        this.cauldronPulse = 1;

        // Move target to another active customer
        const nextActive = this.slots.findIndex(Boolean);
        if (nextActive !== -1) this.targetSlot = nextActive;

        // If shop is empty, hurry the next arrival
        if (this.slots.every((s) => s === null)) {
          this.spawnTimer = Math.min(this.spawnTimer, 0.45);
        }

        this._syncHudUI();
        this._syncCauldronUI();
      } else {
        // Wrong recipe! Keep cauldron so player can adjust or dump, deduct patience & reset combo
        this.combo = 1;
        this.cauldronShake = 1;
        this.screenShake = 0.35;
        customer.patience = Math.max(0.4, customer.patience - customer.maxPatience * 0.22);
        this.audio.playWrong();
        this._spawnBurst(custPos.x, custPos.y - 8, '#ff5c77', 10);
        this._spawnPopup(custPos.x, custPos.y - 40, 'Wrong Brew!', '#ff5c77');
        this._syncHudUI();
      }
    }

    _loseHeart(slotIdx) {
      const custPos = this._getCustomerPos(slotIdx);
      this.slots[slotIdx] = null;
      this.slotHitBoxes[slotIdx] = null;

      this.hearts = Math.max(0, this.hearts - 1);
      this.combo = 1;
      this.screenShake = 0.7;
      this.audio.playCustomerLeave();

      this._spawnBurst(custPos.x, custPos.y - 10, '#ff4d6d', 14);
      this._spawnPopup(custPos.x, custPos.y - 36, 'Lost Heart!', '#ff5c77');

      const heartEl = this.dom.hudHearts[this.hearts];
      if (heartEl) {
        heartEl.classList.add('lost');
        setTimeout(() => heartEl.classList.remove('lost'), 450);
      }

      const nextActive = this.slots.findIndex(Boolean);
      if (nextActive !== -1) this.targetSlot = nextActive;

      this._syncHudUI();

      if (this.hearts <= 0) {
        this.triggerGameOver();
      }
    }

    _spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 45 + Math.random() * 110;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          size: 2.5 + Math.random() * 3.5,
          color,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35
        });
      }
    }

    _spawnPopup(x, y, text, color) {
      this.popups.push({
        x: Math.max(55, Math.min(this.width - 55, x)),
        y,
        text,
        color,
        life: 0,
        maxLife: 0.95
      });
    }

    _update(dt) {
      this.time += dt;

      // Ambient cauldron steam even on start screen
      this.ambientSteamTimer -= dt;
      if (this.ambientSteamTimer <= 0) {
        this.ambientSteamTimer = 0.24;
        const cp = this._getCauldronPos();
        this.particles.push({
          x: cp.x + (Math.random() - 0.5) * 42,
          y: cp.y - 22,
          vx: (Math.random() - 0.5) * 14,
          vy: -28 - Math.random() * 24,
          size: 3 + Math.random() * 4,
          color: this.cauldron.length
            ? INGREDIENTS[this.cauldron[this.cauldron.length - 1]].glow
            : 'rgba(205, 180, 255, 0.7)',
          life: 0,
          maxLife: 0.9 + Math.random() * 0.5
        });
      }

      // Decay FX timers
      this.cauldronPulse = Math.max(0, this.cauldronPulse - dt * 4.5);
      this.cauldronShake = Math.max(0, this.cauldronShake - dt * 3.5);
      this.screenShake = Math.max(0, this.screenShake - dt * 2.8);

      // Update particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 40 * dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        }
      }

      // Update floating popups
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.life += dt;
        pop.y -= 36 * dt;
        if (pop.life >= pop.maxLife) {
          this.popups.splice(i, 1);
        }
      }

      // Update projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.progress += dt / pr.duration;
        if (pr.progress >= 1) {
          if (pr.kind === 'ingredient') {
            this._spawnBurst(pr.endX, pr.endY, INGREDIENTS[pr.ingId].glow, 9);
          } else {
            this._spawnBurst(pr.endX, pr.endY, '#ffe066', 10);
          }
          this.projectiles.splice(i, 1);
        }
      }

      if (this.state !== 'playing') return;

      // Spawn timer
      const cfg = this._getDifficultyConfig();
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnCustomer();
        this.spawnTimer = cfg.spawnInterval;
      }

      // Update customers
      for (let i = 0; i < 3; i++) {
        const c = this.slots[i];
        if (!c) continue;
        c.spawnAnim = Math.min(1, c.spawnAnim + dt * 4.5);
        c.patience -= dt;
        if (c.patience <= 0) {
          this._loseHeart(i);
          if (this.state !== 'playing') return;
        }
      }
    }

    _draw() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;

      ctx.save();
      if (this.screenShake > 0) {
        const mag = 5 * this.screenShake;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Shop backdrop & counter
      drawBackground(ctx, w, h, this.time);

      // Customers behind the counter
      for (let i = 0; i < 3; i++) {
        const c = this.slots[i];
        if (!c) {
          this.slotHitBoxes[i] = null;
          continue;
        }
        const pos = this._getCustomerPos(i);
        c.x = pos.x;
        c.y = pos.y;
        c.scale = pos.scale;
        this.slotHitBoxes[i] = drawCustomer(
          ctx,
          c,
          w,
          this.time,
          i === this.targetSlot,
          this.cauldron
        );
      }

      // Cauldron in foreground center
      const cp = this._getCauldronPos();
      const cauldronScale = Math.max(0.68, Math.min(1.15, w / 420, h / 340));
      drawCauldron(
        ctx,
        cp.x,
        cp.y,
        cauldronScale,
        this.time,
        this.cauldron,
        this.cauldronPulse,
        this.cauldronShake
      );

      // Flying projectiles (parabolic arcs)
      for (const pr of this.projectiles) {
        const t = Math.min(1, pr.progress);
        const x = pr.startX + (pr.endX - pr.startX) * t;
        const arc = Math.sin(t * Math.PI) * 58;
        const y = pr.startY + (pr.endY - pr.startY) * t - arc;
        if (pr.kind === 'ingredient') {
          drawIngredientIcon(ctx, pr.ingId, x, y, 13);
        } else {
          drawPotionBottle(ctx, x, y, 18, pr.color, '#ffe066');
        }
      }

      // Particles
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating score/feedback popups
      for (const pop of this.popups) {
        const alpha = Math.max(0, 1 - Math.pow(pop.life / pop.maxLife, 1.8));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '900 15px "Trebuchet MS", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(12, 6, 26, 0.88)';
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      ctx.restore();
    }

    _loop(timestamp) {
      if (!this.lastFrame) this.lastFrame = timestamp;
      const dt = Math.min(0.05, Math.max(0, (timestamp - this.lastFrame) / 1000));
      this.lastFrame = timestamp;

      this._update(dt);
      this._draw();

      requestAnimationFrame((ts) => this._loop(ts));
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    global.potionPanicGame = new PotionPanicGame();
  });
})(window);
