/**
 * GameScene — Core gameplay with larger blocks and better layout.
 */
class GameScene extends Phaser.Scene {
    constructor() { super({ key: 'Game' }); }

    static CELL = 65;
    static COLS = 6;
    static ROWS = 10;

    init() {
        const { width, height } = this.scale;
        this.isPortrait = height > width;
        this.COLS = GameScene.COLS;
        this.ROWS = GameScene.ROWS;
        this.blockScale = 1;

        if (this.isPortrait) {
            // Portrait: grid centered, top bar + power-up bar below
            const topHudH = 50;
            const botHudH = 65; // Only power-up bar now
            const margin = 8;
            const safeTopPad = 20; // Padding for phone status bar/notch
            const availW = width - margin * 2;
            const availH = height - topHudH - safeTopPad - botHudH - margin;
            this.CELL = Math.floor(Math.min(availW / this.COLS, availH / this.ROWS));
            this.CELL = Math.max(this.CELL, 40);
            this.gridOffsetX = Math.floor((width - this.COLS * this.CELL) / 2);
            this.gridOffsetY = topHudH + safeTopPad;
        } else {
            // Landscape: left panel (hint/power) + grid center + HUD right
            this.CELL = Math.min(GameScene.CELL, Math.floor((height - 60) / this.ROWS));
            this.CELL = Math.max(this.CELL, 40);
            const gridW = this.COLS * this.CELL;
            const leftPanelW = 80;
            const hudW = 220;
            const totalW = leftPanelW + 60 + gridW + 40 + hudW + 30;
            this.gridOffsetX = Math.floor((width - totalW) / 2 + leftPanelW + 60);
            if (this.gridOffsetX < 140) this.gridOffsetX = 140;
            this.gridOffsetY = Math.floor((height - this.ROWS * this.CELL) / 2);
            if (this.gridOffsetY < 10) this.gridOffsetY = 10;
        }
        this.blockScale = this.CELL / 65;

        this.gridMgr = new GridManager(this.COLS, this.ROWS, this.CELL, this.gridOffsetX, this.gridOffsetY);
        this.levelMgr = new LevelManager();
        this.levelMgr.reset();

        this.activeBlock = null;
        this.nextFraction = null;
        this.lockedBlocks = [];
        this.isGameOver = false;
        this.isPaused = false;
        this.fallTimer = 0;
        this.moveRepeatTimer = 0;
        this.blockTextures = [
            'block_red','block_blue','block_green','block_orange',
            'block_purple','block_cyan','block_pink','block_yellow'
        ];
        this.ghostBlock = null;
        this.hintsRemaining = 3;
        this.hintArrow = null;
        this.hintTimer = null;

        // Combo system (active from level 4+)
        this.comboCount = 0;
        this.comboTimer = null;
        this.comboWindow = 3000; // 3 seconds to chain clears
        this.comboText = null;
        this.comboMinLevel = 4; // Combo system activates at level 4

        // Power-up system
        this.powerUps = { hammer: 0, freeze: 0, shuffle: 0, sniper: 0 };
        this.isFrozen = false;
        this.freezeTimer = null;
        this.freezeOverlay = null;
        this.powerUpText = null;

        // Wildcard block system (level 3+)
        this.wildcardChance = 0.08; // 8% chance per block

        // Bonus multiplier event
        this.bonusEventActive = false;
        this.bonusEventTimer = null;
        this.bonusEventText = null;
        this.bonusEventInterval = null;
        this.nextBonusEventTime = 35000; // First event after 35 seconds

        // Column lock system (level 9+)
        this.lockedColumn = -1;
        this.lockedColumnTimer = null;
        this.lockedColumnOverlay = null;
        this.lockedColumnBlocksLeft = 0;

        // Achievement system
        this.achievements = this.loadAchievements();
        this.achievementQueue = [];
        this.clearsThisGame = 0;
        this.combosThisGame = 0;
        this.maxComboThisGame = 0;
    }

    create() {
        const { width, height } = this.scale;
        this.cameras.main.setBackgroundColor('#0a0a1a');
        this.cameras.main.fadeIn(400);
        this.drawBackground(width, height);
        this.drawGrid();
        if (this.isPortrait) {
            this.createHUDPortrait(width, height);
        } else {
            this.createHUDLandscape(width, height);
        }
        this.setupInput();
        this.nextFraction = this.generateSmartFraction();

        this.stackOutlines = this.add.graphics().setDepth(4);
        this.stackProgressBars = this.add.graphics().setDepth(3);
        this.sumLabels = [];
        const sumFont = Math.max(10, Math.floor(this.CELL * 0.30));
        for (let c = 0; c < this.COLS; c++) {
            const lbl = this.add.text(0, 0, '', {
                fontFamily: '"Outfit", sans-serif', fontSize: sumFont + 'px', color: '#ffcc00', fontStyle: 'bold', stroke: '#000', strokeThickness: Math.max(2, Math.floor(sumFont * 0.25))
            }).setOrigin(0.5).setDepth(15).setVisible(false);
            this.sumLabels.push(lbl);
        }

        this.spawnBlock();

        // Start bonus event cycle
        this.scheduleBonusEvent();
    }

    drawBackground(w, h) {
        const bg = this.add.graphics();
        bg.fillGradientStyle(0x0a0a2e, 0x0a0a2e, 0x12082e, 0x12082e, 1);
        bg.fillRect(0, 0, w, h);
    }

    drawGrid() {
        const g = this.add.graphics().setDepth(0);
        const ox = this.gridOffsetX, oy = this.gridOffsetY;
        const gw = this.COLS * this.CELL, gh = this.ROWS * this.CELL;

        g.fillStyle(0x0e0e28, 0.8);
        g.fillRect(ox - 2, oy - 2, gw + 4, gh + 4);

        g.lineStyle(1, 0x222244, 0.25);
        for (let c = 0; c <= this.COLS; c++) {
            g.moveTo(ox + c * this.CELL, oy);
            g.lineTo(ox + c * this.CELL, oy + gh);
        }
        for (let r = 0; r <= this.ROWS; r++) {
            g.moveTo(ox, oy + r * this.CELL);
            g.lineTo(ox + gw, oy + r * this.CELL);
        }
        g.strokePath();
        g.lineStyle(2, 0xff6600, 0.35);
        g.strokeRect(ox - 2, oy - 2, gw + 4, gh + 4);
    }

    // ───────── HUD ─────────
    createHUDLandscape(w, h) {
        const panelX = this.gridOffsetX + this.COLS * this.CELL + 40;
        const panelW = Math.min(260, Math.max(160, w - panelX - 40));
        const label = { fontFamily: '"Outfit", sans-serif', fontSize: '14px', color: '#666688', letterSpacing: 2 };
        const val = { fontFamily: '"Outfit", sans-serif', fontSize: '32px', color: '#ffffff', fontStyle: 'bold' };

        const gridTop = this.gridOffsetY;
        const gridBot = this.gridOffsetY + this.ROWS * this.CELL;
        const gridH = this.ROWS * this.CELL;

        // ── LEFT PANEL: Hint + Power-ups (vertically centered, left of grid) ──
        const leftPanelW = 64;
        const leftX = this.gridOffsetX - 40 - leftPanelW / 2;
        const spacing = 80;
        const itemCount = 5; // hint + 4 power-ups
        const leftContentH = spacing * (itemCount - 1) + 40; // total height of items
        const leftTop = gridTop + Math.floor((gridH - leftContentH) / 2);

        // Left panel background
        const lpg = this.add.graphics().setDepth(0);
        lpg.fillStyle(0x0e0e28, 0.5);
        lpg.fillRoundedRect(leftX - leftPanelW / 2 - 20, gridTop - 8, leftPanelW + 40, gridH + 16, 12);
        lpg.lineStyle(1, 0x222244, 0.3);
        lpg.strokeRoundedRect(leftX - leftPanelW / 2 - 20, gridTop - 8, leftPanelW + 40, gridH + 16, 12);

        // Hint button
        this.hintText = this.add.text(leftX, leftTop, '💡', {
            fontFamily: '"Outfit", sans-serif', fontSize: '28px', fontStyle: 'bold', color: '#ffcc00'
        }).setOrigin(0.5).setDepth(5).setInteractive({ useHandCursor: true });
        this.hintCountText = this.add.text(leftX, leftTop + 24, '3', {
            fontFamily: '"Outfit", sans-serif', fontSize: '14px', color: '#ffcc00', fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(5);
        this.hintText.on('pointerdown', () => this.useHint());
        this.hintText.on('pointerover', () => { if (this.hintsRemaining > 0) this.hintText.setColor('#ffee88'); });
        this.hintText.on('pointerout', () => { this.hintText.setColor(this.hintsRemaining > 0 ? '#ffcc00' : '#444466'); });

        // Power-up buttons (vertical below hint)
        const pwStyle = { fontFamily: '"Outfit", sans-serif', fontSize: '26px' };
        const pwCountStyle = { fontFamily: '"Outfit", sans-serif', fontSize: '13px', color: '#44ffaa', fontStyle: 'bold' };

        this.pwHammerBtn = this.add.text(leftX, leftTop + spacing, '🔨', pwStyle).setOrigin(0.5).setDepth(5).setInteractive({ useHandCursor: true });
        this.pwHammerCount = this.add.text(leftX, leftTop + spacing + 22, '0', pwCountStyle).setOrigin(0.5).setDepth(5);
        this.pwHammerBtn.on('pointerdown', () => this.useHammer());

        this.pwFreezeBtn = this.add.text(leftX, leftTop + spacing * 2, '⏸️', pwStyle).setOrigin(0.5).setDepth(5).setInteractive({ useHandCursor: true });
        this.pwFreezeCount = this.add.text(leftX, leftTop + spacing * 2 + 22, '0', pwCountStyle).setOrigin(0.5).setDepth(5);
        this.pwFreezeBtn.on('pointerdown', () => this.useFreeze());

        this.pwShuffleBtn = this.add.text(leftX, leftTop + spacing * 3, '🔄', pwStyle).setOrigin(0.5).setDepth(5).setInteractive({ useHandCursor: true });
        this.pwShuffleCount = this.add.text(leftX, leftTop + spacing * 3 + 22, '0', pwCountStyle).setOrigin(0.5).setDepth(5);
        this.pwShuffleBtn.on('pointerdown', () => this.useShuffle());

        this.pwSniperBtn = this.add.text(leftX, leftTop + spacing * 4, '🎯', pwStyle).setOrigin(0.5).setDepth(5).setInteractive({ useHandCursor: true });
        this.pwSniperCount = this.add.text(leftX, leftTop + spacing * 4 + 22, '0', pwCountStyle).setOrigin(0.5).setDepth(5);
        this.pwSniperBtn.on('pointerdown', () => this.useSniper());

        // Key labels under each power-up
        const keyStyle = { fontFamily: '"Outfit", sans-serif', fontSize: '10px', color: '#555577' };
        this.add.text(leftX, leftTop + spacing + 38, '[1]', keyStyle).setOrigin(0.5);
        this.add.text(leftX, leftTop + spacing * 2 + 38, '[2]', keyStyle).setOrigin(0.5);
        this.add.text(leftX, leftTop + spacing * 3 + 38, '[3]', keyStyle).setOrigin(0.5);
        this.add.text(leftX, leftTop + spacing * 4 + 38, '[4]', keyStyle).setOrigin(0.5);

        // ── RIGHT PANEL: Score, Level, Lines, Next, Speed ──
        const pg = this.add.graphics().setDepth(0);
        pg.fillStyle(0x0e0e28, 0.5);
        pg.fillRoundedRect(panelX - 20, gridTop - 8, panelW + 40, gridH + 16, 12);
        pg.lineStyle(1, 0x222244, 0.3);
        pg.strokeRoundedRect(panelX - 20, gridTop - 8, panelW + 40, gridH + 16, 12);

        const x = panelX;
        const previewSize = Math.min(65, this.CELL);
        const contentH = 380 + previewSize;
        const y0 = gridTop + Math.max(8, Math.floor((gridH - contentH) / 2));

        // Score
        this.add.text(x, y0, 'SCORE', label);
        this.scoreText = this.add.text(x, y0 + 24, '0', val);

        // Level
        this.add.text(x, y0 + 76, 'LEVEL', label);
        this.levelText = this.add.text(x, y0 + 100, '1', val);

        // Lines
        this.add.text(x, y0 + 152, 'LINES', label);
        this.linesText = this.add.text(x, y0 + 176, '0', val);

        // Next Lvl In
        this.add.text(x, y0 + 228, 'NEXT LVL IN', label);
        this.nextLvlText = this.add.text(x, y0 + 252, '6 clears', {
            fontFamily: '"Outfit", sans-serif', fontSize: '18px', color: '#ff6600'
        });

        // Next block preview
        this.add.text(x, y0 + 290, 'NEXT', label);
        const nbg = this.add.graphics();
        nbg.fillStyle(0x0e0e28, 0.8);
        nbg.lineStyle(1, 0xff6600, 0.3);
        nbg.fillRoundedRect(x, y0 + 314, previewSize, previewSize, 8);
        nbg.strokeRoundedRect(x, y0 + 314, previewSize, previewSize, 8);
        this.nextPreviewText = this.add.text(x + previewSize / 2, y0 + 314 + previewSize / 2, '', {
            fontFamily: '"Outfit", sans-serif', fontSize: '24px', color: '#ffffff', fontStyle: 'bold'
        }).setOrigin(0.5);

        // Speed
        this.add.text(x, y0 + 330 + previewSize, 'SPEED', label);
        this.speedText = this.add.text(x, y0 + 354 + previewSize, '160', { ...val, fontSize: '24px' });

        // Controls hint
        const hy = Math.min(gridBot - 32, y0 + 400 + previewSize);
        const hs = { fontFamily: '"Outfit", sans-serif', fontSize: '11px', color: '#555577' };
        this.add.text(x, hy, '← → Move  ↓ Drop  Q Menu  P Pause', hs);

        // Power-up display (legacy text, hidden in landscape since we have left panel)
        this.powerUpDisplay = this.add.text(0, 0, '', { fontSize: '1px' }).setVisible(false);
    }

    createHUDPortrait(w, h) {
        const safeTop = 20;
        const safeBot = 60;
        const topY = safeTop + 4;
        const labelS = { fontFamily: '"Outfit", sans-serif', fontSize: '11px', color: '#666688', letterSpacing: 1 };
        const valS = { fontFamily: '"Outfit", sans-serif', fontSize: '20px', color: '#ffffff', fontStyle: 'bold' };

        // Grid boundaries for alignment
        const gridLeft = this.gridOffsetX;
        const gridRight = this.gridOffsetX + this.COLS * this.CELL;
        const gridW = this.COLS * this.CELL;

        // ── Top bar (within grid width): Next | Score | Level | Hint ──
        const previewSize = 34;
        const col1 = gridLeft + previewSize / 2 + 4; // Next preview
        const col2 = gridLeft + gridW * 0.33;        // Score
        const col3 = gridLeft + gridW * 0.60;        // Level
        const col4 = gridRight - 28;                 // Hint

        // Next preview
        const nbg = this.add.graphics();
        nbg.fillStyle(0x0e0e28, 0.8);
        nbg.lineStyle(1, 0xff6600, 0.3);
        nbg.fillRoundedRect(col1 - previewSize / 2, topY + 2, previewSize, previewSize, 5);
        nbg.strokeRoundedRect(col1 - previewSize / 2, topY + 2, previewSize, previewSize, 5);
        this.nextPreviewText = this.add.text(col1, topY + 2 + previewSize / 2, '', {
            fontFamily: '"Outfit", sans-serif', fontSize: '15px', color: '#ffffff', fontStyle: 'bold'
        }).setOrigin(0.5);

        // Score
        this.add.text(col2, topY, 'SCORE', labelS).setOrigin(0.5, 0);
        this.scoreText = this.add.text(col2, topY + 14, '0', valS).setOrigin(0.5, 0);

        // Level
        this.add.text(col3, topY, 'LEVEL', labelS).setOrigin(0.5, 0);
        this.levelText = this.add.text(col3, topY + 14, '1', valS).setOrigin(0.5, 0);

        // Hint (tappable)
        const hintHit = this.add.rectangle(col4, topY + 18, 50, 40, 0x000000, 0).setDepth(4).setInteractive({ useHandCursor: true });
        hintHit.on('pointerdown', () => this.useHint());
        this.hintText = this.add.text(col4, topY + 6, '💡3', {
            fontFamily: '"Outfit", sans-serif', fontSize: '18px', fontStyle: 'bold', color: '#ffcc00'
        }).setOrigin(0.5, 0).setDepth(5);
        hintHit.on('pointerover', () => { if (this.hintsRemaining > 0) this.hintText.setColor('#ffee88'); });
        hintHit.on('pointerout', () => { this.hintText.setColor(this.hintsRemaining > 0 ? '#ffcc00' : '#444466'); });

        // Hidden elements (not shown in portrait)
        this.linesText = this.add.text(0, 0, '0', { fontSize: '1px' }).setVisible(false);
        this.speedText = this.add.text(0, 0, '160', { fontSize: '1px' }).setVisible(false);
        this.nextLvlText = this.add.text(0, 0, '6', { fontSize: '1px' }).setVisible(false);

        // ── Bottom: Power-up bar only ──
        const row2Y = this.gridOffsetY + this.ROWS * this.CELL + 20;
        const pwIconStyle = { fontFamily: '"Outfit", sans-serif', fontSize: '28px' };
        const pwCntStyle = { fontFamily: '"Outfit", sans-serif', fontSize: '12px', color: '#ffffff', fontStyle: 'bold' };

        // Evenly space 4 icons across grid width with padding
        const pwPadding = 24;
        const pwAreaW = gridW - pwPadding * 2;
        const pwGap = pwAreaW / 3; // 3 gaps between 4 items
        const pwX1 = gridLeft + pwPadding;
        const pwX2 = pwX1 + pwGap;
        const pwX3 = pwX2 + pwGap;
        const pwX4 = pwX3 + pwGap;

        // Background bar (aligned with grid)
        const pwBg = this.add.graphics().setDepth(0);
        pwBg.fillStyle(0x0e0e28, 0.5);
        pwBg.fillRoundedRect(gridLeft - 4, row2Y - 14, gridW + 8, 58, 10);
        pwBg.lineStyle(1, 0x222244, 0.3);
        pwBg.strokeRoundedRect(gridLeft - 4, row2Y - 14, gridW + 8, 58, 10);

        // Count above, icon below — for each power-up
        this.pwHammerCount = this.add.text(pwX1, row2Y - 4, '0', pwCntStyle).setOrigin(0.5, 0).setDepth(5);
        this.pwHammerBtn = this.add.text(pwX1, row2Y + 18, '🔨', pwIconStyle).setOrigin(0.5, 0).setDepth(5).setInteractive({ useHandCursor: true });
        this.pwHammerBtn.on('pointerdown', () => this.useHammer());

        this.pwFreezeCount = this.add.text(pwX2, row2Y - 4, '0', pwCntStyle).setOrigin(0.5, 0).setDepth(5);
        this.pwFreezeBtn = this.add.text(pwX2, row2Y + 18, '⏸️', pwIconStyle).setOrigin(0.5, 0).setDepth(5).setInteractive({ useHandCursor: true });
        this.pwFreezeBtn.on('pointerdown', () => this.useFreeze());

        this.pwShuffleCount = this.add.text(pwX3, row2Y - 4, '0', pwCntStyle).setOrigin(0.5, 0).setDepth(5);
        this.pwShuffleBtn = this.add.text(pwX3, row2Y + 18, '🔄', pwIconStyle).setOrigin(0.5, 0).setDepth(5).setInteractive({ useHandCursor: true });
        this.pwShuffleBtn.on('pointerdown', () => this.useShuffle());

        this.pwSniperCount = this.add.text(pwX4, row2Y - 4, '0', pwCntStyle).setOrigin(0.5, 0).setDepth(5);
        this.pwSniperBtn = this.add.text(pwX4, row2Y + 18, '🎯', pwIconStyle).setOrigin(0.5, 0).setDepth(5).setInteractive({ useHandCursor: true });
        this.pwSniperBtn.on('pointerdown', () => this.useSniper());

        // Power-up display (hidden, using buttons)
        this.powerUpDisplay = this.add.text(0, 0, '', { fontSize: '1px' }).setVisible(false);
    }

    updateHUD() {
        this.scoreText.setText(this.levelMgr.score.toString());
        this.levelText.setText(this.levelMgr.level.toString());
        this.linesText.setText(this.levelMgr.totalLinesCleared.toString());
        this.speedText.setText(this.levelMgr.getFallSpeed().toString());
        this.nextLvlText.setText(`${this.levelMgr.getLinesUntilNextLevel()} clears`);
        if (this.nextFraction) this.nextPreviewText.setText(this.nextFraction.toString());
        // Note: wildcard preview handled by spawnBlock setting nextFraction normally

        // Update hint display
        if (this.hintCountText) {
            // Landscape: separate count text
            this.hintCountText.setText(this.hintsRemaining.toString());
            this.hintCountText.setColor(this.hintsRemaining > 0 ? '#ffcc00' : '#444466');
            this.hintText.setColor(this.hintsRemaining > 0 ? '#ffcc00' : '#444466');
        } else {
            // Portrait: combined text
            this.hintText.setText(`💡 ${this.hintsRemaining}`);
            this.hintText.setColor(this.hintsRemaining > 0 ? '#ffcc00' : '#444466');
        }

        // Update power-up counts (landscape left panel)
        if (this.pwHammerCount) {
            this.pwHammerCount.setText(this.powerUps.hammer.toString());
            this.pwFreezeCount.setText(this.powerUps.freeze.toString());
            this.pwShuffleCount.setText(this.powerUps.shuffle.toString());
            this.pwSniperCount.setText(this.powerUps.sniper.toString());
            // Dim if 0
            this.pwHammerBtn.setAlpha(this.powerUps.hammer > 0 ? 1 : 0.4);
            this.pwFreezeBtn.setAlpha(this.powerUps.freeze > 0 ? 1 : 0.4);
            this.pwShuffleBtn.setAlpha(this.powerUps.shuffle > 0 ? 1 : 0.4);
            this.pwSniperBtn.setAlpha(this.powerUps.sniper > 0 ? 1 : 0.4);
        }

        // Power-up display (portrait mode text)
        if (this.powerUpDisplay && this.powerUpDisplay.visible) {
            const p = this.powerUps;
            const parts = [];
            if (p.hammer > 0) parts.push(`🔨${p.hammer}`);
            if (p.freeze > 0) parts.push(`⏸️${p.freeze}`);
            if (p.shuffle > 0) parts.push(`🔄${p.shuffle}`);
            if (p.sniper > 0) parts.push(`🎯${p.sniper}`);
            this.powerUpDisplay.setText(parts.length > 0 ? parts.join('  ') : '');
        }
    }

    // ───────── INPUT ─────────
    setupInput() {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyQ = this.input.keyboard.addKey('Q');
        this.keyP = this.input.keyboard.addKey('P');
        this.keyQ.on('down', () => {
            this.cameras.main.fadeOut(300);
            this.time.delayedCall(350, () => this.scene.start('MainMenu'));
        });
        this.keyP.on('down', () => { this.isPaused = !this.isPaused; });
        this.keySpace = this.input.keyboard.addKey('SPACE');
        this.keySpace.on('down', () => this.useHint());

        // Power-up keys: 1=Hammer, 2=Freeze, 3=Shuffle, 4=Sniper
        this.key1 = this.input.keyboard.addKey('ONE');
        this.key2 = this.input.keyboard.addKey('TWO');
        this.key3 = this.input.keyboard.addKey('THREE');
        this.key4 = this.input.keyboard.addKey('FOUR');
        this.key1.on('down', () => this.useHammer());
        this.key2.on('down', () => this.useFreeze());
        this.key3.on('down', () => this.useShuffle());
        this.key4.on('down', () => this.useSniper());

        this.setupGestures();
    }

    // ───────── SPAWNING ─────────
    spawnBlock() {
        if (this.isGameOver) return;
        const fraction = this.nextFraction;
        this.nextFraction = this.generateSmartFraction();
        const col = Math.floor(this.COLS / 2);
        const row = 0;
        if (!this.gridMgr.canMoveTo(col, row)) { this.triggerGameOver(); return; }

        // Determine if this is a wildcard block
        const isWildcard = this.levelMgr.level >= 3 && Math.random() < this.wildcardChance;

        const texName = isWildcard ? 'block_yellow' : this.blockTextures[fraction.denominator % this.blockTextures.length];
        const px = this.gridMgr.colToPixel(col) + this.CELL / 2;
        const py = this.gridMgr.rowToPixel(row) + this.CELL / 2;

        const sprite = this.add.image(px, py, texName).setDepth(5);
        sprite.setScale(this.blockScale);
        const blockFont = Math.max(10, Math.floor(this.CELL * 0.30));
        const displayText = isWildcard ? '★' : fraction.toString();
        const labelObj = this.add.text(px, py, displayText, {
            fontFamily: '"Outfit", sans-serif', fontSize: (isWildcard ? blockFont * 1.4 : blockFont) + 'px',
            color: isWildcard ? '#ffee00' : '#ffffff',
            fontStyle: 'bold', stroke: '#000000', strokeThickness: Math.max(2, Math.floor(blockFont * 0.25))
        }).setOrigin(0.5).setDepth(8);

        this.activeBlock = { sprite, label: labelObj, fraction, col, row, pie: null, isWildcard };
        if (!isWildcard) {
            this.drawPieOnBlock(this.activeBlock);
        } else {
            // Wildcard glow effect
            sprite.setTint(0xffee44);
        }
        this.updateGhost();
        this.updateHUD();
        this.fallTimer = 0;

        // Column lock: decrement counter
        if (this.lockedColumnBlocksLeft > 0) {
            this.lockedColumnBlocksLeft--;
            if (this.lockedColumnBlocksLeft <= 0) {
                this.unlockColumn();
            }
        }
    }

    /**
     * Smart fraction generator: 35% chance to spawn a complementary fraction
     * that helps clear an existing stack. Falls back to random.
     */
    generateSmartFraction() {
        const level = this.levelMgr.level;
        const complementChance = 0.35;

        if (Math.random() < complementChance) {
            // Find stacks that have a sum > 0 and < 1
            const candidates = [];
            for (let c = 0; c < this.COLS; c++) {
                let sum = new Fraction(0, 1);
                let hasBlocks = false;
                for (let r = 0; r < this.ROWS; r++) {
                    const block = this.gridMgr.getBlock(c, r);
                    if (!block) continue;
                    hasBlocks = true;
                    const newSum = sum.add(block.fraction);
                    if (newSum.isGreaterThan(1)) break;
                    sum = newSum;
                }
                if (hasBlocks && sum.toDecimal() > 0 && sum.toDecimal() < 1) {
                    candidates.push(sum);
                }
            }

            if (candidates.length > 0) {
                // Pick a random stack to complement
                const target = candidates[Math.floor(Math.random() * candidates.length)];
                const complement = Fraction.randomComplementary(target, level);
                if (complement) return complement;
            }
        }

        return Fraction.random(level);
    }

    drawPieOnBlock(block) {
        if (block.pie) block.pie.destroy();
        const g = this.add.graphics().setDepth(6);
        const cx = block.sprite.x, cy = block.sprite.y, r = this.CELL * 0.38;
        const val = block.fraction.toDecimal();
        g.fillStyle(0xffffff, 0.15);
        g.fillCircle(cx, cy, r);
        g.fillStyle(0xff6600, 0.6);
        g.slice(cx, cy, r, Phaser.Math.DegToRad(-90), Phaser.Math.DegToRad(-90 + 360 * val), false);
        g.fillPath();
        block.pie = g;
    }

    updateGhost() {
        if (this.ghostBlock) { this.ghostBlock.destroy(); this.ghostBlock = null; }
        if (!this.activeBlock) return;
        const col = this.activeBlock.col;
        const dropRow = this.gridMgr.getLowestEmptyRow(col);
        if (dropRow < 0 || dropRow <= this.activeBlock.row) return;
        const px = this.gridMgr.colToPixel(col) + this.CELL / 2;
        const py = this.gridMgr.rowToPixel(dropRow) + this.CELL / 2;
        this.ghostBlock = this.add.image(px, py, 'block_ghost').setDepth(2).setAlpha(0.5);
        this.ghostBlock.setScale(this.blockScale);

        const blockBelow = this.gridMgr.getBlock(col, dropRow + 1);
        if (blockBelow) {
            let stackSum = new Fraction(0, 1);
            for (let r = dropRow + 1; r < this.ROWS; r++) {
                const b = this.gridMgr.getBlock(col, r);
                if (!b) break;
                const newSum = stackSum.add(b.fraction);
                if (newSum.isGreaterThan(1)) break;
                stackSum = newSum;
            }
            const projSum = stackSum.add(this.activeBlock.fraction);
            if (projSum.isInteger()) {
                this.ghostBlock.setTint(0x66ff66).setAlpha(0.8);
            } else if (projSum.isGreaterThan(1)) {
                this.ghostBlock.setTint(0xff4444).setAlpha(0.4);
            } else {
                this.ghostBlock.setTint(0xffffff).setAlpha(0.4);
            }
        }
    }

    // ───────── GAME LOOP ─────────
    update(time, delta) {
        this.updateStackVisuals();
        if (this.isGameOver || this.isPaused || !this.activeBlock) return;
        const dt = delta / 1000;
        this.handleMovement(dt);

        // Freeze power-up: block doesn't fall
        if (this.isFrozen) return;

        const isSoftDrop = this.cursors.down.isDown;
        const speed = isSoftDrop ? this.levelMgr.getFallSpeed() * 4 : this.levelMgr.getFallSpeed();
        this.fallTimer += dt * speed;
        if (this.fallTimer >= this.CELL) {
            this.fallTimer -= this.CELL;
            this.moveBlockDown();
        }
    }

    updateStackVisuals() {
        if (!this.stackOutlines) return;
        this.stackOutlines.clear();
        this.stackProgressBars.clear();
        
        for (let c = 0; c < this.COLS; c++) {
            let sum = new Fraction(0, 1);
            let activeBlocks = [];
            let inactiveBlocks = [];
            
            let topRow = -1;
            for (let r = 0; r < this.ROWS; r++) {
                if (this.gridMgr.getBlock(c, r)) {
                    topRow = r;
                    break;
                }
            }

            if (this.sumLabels[c]) this.sumLabels[c].setVisible(false);

            if (topRow !== -1) {
                let hasOverflow = false;
                for (let r = topRow; r < this.ROWS; r++) {
                    const block = this.gridMgr.getBlock(c, r);
                    if (!block) break; 
                    
                    if (hasOverflow) {
                        inactiveBlocks.push(block);
                        continue;
                    }

                    const newSum = sum.add(block.fraction);
                    if (newSum.isGreaterThan(1)) {
                        hasOverflow = true;
                        inactiveBlocks.push(block);
                    } else {
                        sum = newSum;
                        activeBlocks.push(block);
                    }
                }
                
                activeBlocks.forEach(b => {
                    b.sprite.setAlpha(1);
                    b.label.setAlpha(1);
                    if (b.pie) b.pie.setAlpha(1);
                });
                
                inactiveBlocks.forEach(b => {
                    b.sprite.setAlpha(0.3);
                    b.label.setAlpha(0.3);
                    if (b.pie) b.pie.setAlpha(0.3);
                });

                if (activeBlocks.length > 1) {
                    const px = this.gridMgr.colToPixel(c);
                    const startY = activeBlocks[0].sprite.y - this.CELL/2;
                    const endY = activeBlocks[activeBlocks.length - 1].sprite.y + this.CELL/2;
                    
                    this.stackOutlines.lineStyle(4, 0xffcc00, 0.8);
                    this.stackOutlines.strokeRoundedRect(px + 4, startY + 4, this.CELL - 8, endY - startY - 8, 12);
                    
                    if (this.sumLabels[c]) {
                        this.sumLabels[c].setText(sum.toString());
                        this.sumLabels[c].setPosition(px + this.CELL / 2, startY - 15);
                        this.sumLabels[c].setVisible(true);
                    }
                }

                // Progress bar: shows how close the active stack is to 1
                if (activeBlocks.length >= 1 && sum.toDecimal() > 0) {
                    const progress = sum.toDecimal(); // 0.0 to 1.0
                    const barWidth = this.CELL - 12;
                    const barHeight = 4;
                    const px = this.gridMgr.colToPixel(c) + 6;
                    const lastBlock = activeBlocks[activeBlocks.length - 1];
                    const barY = lastBlock.sprite.y + this.CELL / 2 + 2;

                    // Don't draw if bar would be outside grid bounds
                    const gridBottom = this.gridOffsetY + this.ROWS * this.CELL - 6;
                    if (barY > gridBottom) continue;

                    // Background bar (dark)
                    this.stackProgressBars.fillStyle(0x222244, 0.6);
                    this.stackProgressBars.fillRoundedRect(px, barY, barWidth, barHeight, 2);

                    // Fill bar — color shifts from blue → green → gold as it approaches 1
                    let barColor;
                    if (progress >= 0.9) barColor = 0x44ff44; // Almost there! Green
                    else if (progress >= 0.6) barColor = 0xffcc00; // Getting close, gold
                    else barColor = 0x4488ff; // Still building, blue

                    this.stackProgressBars.fillStyle(barColor, 0.8);
                    this.stackProgressBars.fillRoundedRect(px, barY, barWidth * progress, barHeight, 2);
                }
            }
        }
    }

    handleMovement(dt) {
        const left = this.cursors.left, right = this.cursors.right;
        if (left.isDown || right.isDown) {
            if (Phaser.Input.Keyboard.JustDown(left)) { this.moveBlockHorizontal(-1); this.moveRepeatTimer = 0; }
            else if (Phaser.Input.Keyboard.JustDown(right)) { this.moveBlockHorizontal(1); this.moveRepeatTimer = 0; }
            else {
                this.moveRepeatTimer += dt;
                if (this.moveRepeatTimer > 0.15) {
                    this.moveRepeatTimer -= 0.07;
                    if (left.isDown) this.moveBlockHorizontal(-1);
                    if (right.isDown) this.moveBlockHorizontal(1);
                }
            }
        } else { this.moveRepeatTimer = 0; }
    }

    moveBlockHorizontal(dir) {
        if (!this.activeBlock) return;
        const newCol = this.activeBlock.col + dir;
        // Respect column lock
        if (newCol === this.lockedColumn) return;
        if (this.gridMgr.canMoveTo(newCol, this.activeBlock.row)) {
            this.activeBlock.col = newCol;
            const px = this.gridMgr.colToPixel(newCol) + this.CELL / 2;
            this.activeBlock.sprite.x = px;
            this.activeBlock.label.x = px;
            if (this.activeBlock.pie) { this.activeBlock.pie.destroy(); this.drawPieOnBlock(this.activeBlock); }
            this.sound.play('sfx_move', { volume: 0.3 });
            this.updateGhost();
        }
    }

    moveBlockDown() {
        if (!this.activeBlock) return;
        const newRow = this.activeBlock.row + 1;
        if (this.gridMgr.canMoveTo(this.activeBlock.col, newRow)) {
            this.activeBlock.row = newRow;
            const py = this.gridMgr.rowToPixel(newRow) + this.CELL / 2;
            this.activeBlock.sprite.y = py;
            this.activeBlock.label.y = py;
            if (this.activeBlock.pie) { this.activeBlock.pie.destroy(); this.drawPieOnBlock(this.activeBlock); }
            this.sound.play('sfx_move', { volume: 0.15 });
        } else { this.lockBlock(); }
    }

    hardDrop() {
        if (!this.activeBlock || this.isGameOver || this.isPaused) return;
        // Can't drop into locked column
        if (this.activeBlock.col === this.lockedColumn) return;
        while (this.gridMgr.canMoveTo(this.activeBlock.col, this.activeBlock.row + 1)) {
            this.activeBlock.row++;
            const py = this.gridMgr.rowToPixel(this.activeBlock.row) + this.CELL / 2;
            this.activeBlock.sprite.y = py;
            this.activeBlock.label.y = py;
            if (this.activeBlock.pie) { this.activeBlock.pie.destroy(); this.drawPieOnBlock(this.activeBlock); }
        }
        this.lockBlock();
    }

    setupGestures() {
        this.input.on('pointerdown', (pointer) => {
            // Skip if pointer is over an interactive UI element
            const overObj = this.input.hitTestPointer(pointer);
            if (overObj.length > 0) { this.gestureStartX = -1; return; }
            this.gestureStartX = pointer.x;
            this.gestureStartY = pointer.y;
            this.gestureStartTime = performance.now();
        });

        this.input.on('pointerup', (pointer) => {
            // Skip if pointerdown was on a UI element
            if (this.gestureStartX === -1) return;
            const dx = pointer.x - this.gestureStartX;
            const dy = pointer.y - this.gestureStartY;
            const dt = performance.now() - this.gestureStartTime;

            // Tap (short press, minimal movement)
            if (Math.abs(dx) < 15 && Math.abs(dy) < 15 && dt < 250) {
                if (pointer.x < this.scale.width / 2) this.moveBlockHorizontal(-1);
                else this.moveBlockHorizontal(1);
                return;
            }

            // Swipe horizontal
            if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 30) {
                this.moveBlockHorizontal(dx < 0 ? -1 : 1);
            }
            // Swipe down
            else if (dy > 30) {
                this.hardDrop();
            }
        });
    }

    // ───────── LOCKING & MERGING ─────────
    lockBlock() {
        if (!this.activeBlock) return;
        const { col, row, sprite, label, fraction, pie, isWildcard } = this.activeBlock;
        sprite.x = this.gridMgr.colToPixel(col) + this.CELL / 2;
        sprite.y = this.gridMgr.rowToPixel(row) + this.CELL / 2;
        label.x = sprite.x; label.y = sprite.y;

        this.tweens.add({ targets: sprite, scaleX: this.blockScale * 1.12, scaleY: this.blockScale * 1.12, duration: 80, yoyo: true, ease: 'Quad.easeOut' });
        this.sound.play('sfx_drop', { volume: 1.0 });

        const blockRef = { sprite, label, fraction, col, row, pie, isWildcard };
        this.gridMgr.placeBlock(col, row, blockRef);
        this.lockedBlocks.push(blockRef);
        this.checkMerge(col, row);
        if (this.ghostBlock) { this.ghostBlock.destroy(); this.ghostBlock = null; }
        this.activeBlock = null;
        if (this.gridMgr.isGameOver(2)) { this.triggerGameOver(); return; }
        this.time.delayedCall(150, () => this.spawnBlock());
    }

    checkMerge(col, topRow, isChain = false) {
        let sum = new Fraction(0, 1);
        let blocksToClear = [];
        let hasOverflow = false;
        let hasWildcard = false;

        for (let r = topRow; r < this.ROWS; r++) {
            const block = this.gridMgr.getBlock(col, r);
            if (!block) break;

            // Wildcard block: determine its value to complete the integer
            if (block.isWildcard) {
                hasWildcard = true;
                const needed = new Fraction(sum.denominator - (sum.numerator % sum.denominator), sum.denominator);
                if (needed.toDecimal() > 0 && needed.toDecimal() <= 1) {
                    block.fraction = needed;
                    sum = sum.add(needed);
                } else {
                    sum = sum.add(new Fraction(1, 2)); // default wildcard value
                }
                blocksToClear.push(block);
            } else {
                sum = sum.add(block.fraction);
                blocksToClear.push(block);
            }
            
            if (sum.isInteger() && sum.toInteger() > 0) {
                const intVal = sum.toInteger();
                const multiplier = blocksToClear.length > 1 ? blocksToClear.length : 1;

                // Combo system: increment combo and apply multiplier
                const comboMult = this.getComboMultiplier();
                // Bonus event multiplier
                const bonusMult = this.bonusEventActive ? 3 : 1;
                const points = this.levelMgr.addScore(intVal * multiplier, 1, comboMult * bonusMult);
                this.registerComboClear();

                // Track achievements
                this.clearsThisGame++;
                
                blocksToClear.forEach(b => {
                    this.clearBlock(b);
                    this.gridMgr.removeBlock(col, b.row);
                });
                
                this.sound.play('sfx_clear', { volume: 0.6 });
                this.mergeEffect(col, topRow, points, true);

                // Award power-up every 5 clears
                if (this.clearsThisGame % 5 === 0) {
                    this.awardRandomPowerUp();
                }
                
                const leveled = this.levelMgr.addLines(1);
                if (leveled) this.levelUpEffect();

                // Check for column lock trigger (level 9+, every 15-20 blocks)
                if (this.levelMgr.level >= 9 && this.lockedColumn === -1 && Math.random() < 0.06) {
                    this.lockRandomColumn();
                }
                
                this.updateHUD();
                this.checkAchievements();
                
                this.time.delayedCall(150, () => this.settleBlocks());
                return true; 
            } else if (sum.isGreaterThan(1)) {
                hasOverflow = true;
                break;
            }
        }
        
        if (!isChain && hasOverflow) {
            this.cameras.main.shake(50, 0.002);
            this.sound.play('sfx_error', { volume: 0.3 });
        }
        return false;
    }

    // ───────── COMBO SYSTEM ─────────
    /**
     * Get the current combo multiplier.
     * Combo is only active from level 4+.
     * x1 = no combo, x1.5 = 2nd clear, x2 = 3rd+ clear
     */
    getComboMultiplier() {
        if (this.levelMgr.level < this.comboMinLevel) return 1;
        if (this.comboCount === 0) return 1;
        if (this.comboCount === 1) return 1.5;
        return 2; // 3rd+ consecutive clear
    }

    /**
     * Register a successful clear for the combo system.
     * Starts/resets the combo window timer.
     */
    registerComboClear() {
        if (this.levelMgr.level < this.comboMinLevel) return;

        this.comboCount++;
        // Track best combo this game
        if (this.comboCount > this.maxComboThisGame) {
            this.maxComboThisGame = this.comboCount;
        }
        
        // Clear existing timer
        if (this.comboTimer) {
            this.comboTimer.remove();
            this.comboTimer = null;
        }

        // Show combo visual if 2+ consecutive clears
        if (this.comboCount >= 2) {
            this.showComboEffect(this.comboCount);
        }

        // Start new window — combo resets after 3 seconds of no clears
        this.comboTimer = this.time.delayedCall(this.comboWindow, () => {
            this.comboCount = 0;
            this.comboTimer = null;
            this.hideComboText();
        });
    }

    /**
     * Show combo visual feedback on screen.
     */
    showComboEffect(count) {
        const { width, height } = this.scale;
        const mult = count === 2 ? '×1.5' : '×2';
        const label = `🔥 COMBO ${mult}`;

        // Destroy previous combo text if exists
        if (this.comboText) this.comboText.destroy();

        const fontSize = this.isPortrait ? '20px' : '24px';
        const yPos = this.isPortrait
            ? this.gridOffsetY + this.ROWS * this.CELL + 6
            : this.gridOffsetY - 28;

        this.comboText = this.add.text(this.gridOffsetX + (this.COLS * this.CELL) / 2, yPos, label, {
            fontFamily: '"Outfit", sans-serif',
            fontSize: fontSize,
            color: count >= 3 ? '#ff4444' : '#ffaa00',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 3,
            shadow: { offsetX: 0, offsetY: 0, color: count >= 3 ? '#ff4444' : '#ff6600', blur: 12, fill: true }
        }).setOrigin(0.5).setDepth(25);

        // Pulse animation
        this.tweens.add({
            targets: this.comboText,
            scaleX: 1.2,
            scaleY: 1.2,
            duration: 150,
            yoyo: true,
            ease: 'Quad.easeOut'
        });
    }

    /**
     * Hide/fade out the combo text when combo window expires.
     */
    hideComboText() {
        if (this.comboText) {
            this.tweens.add({
                targets: this.comboText,
                alpha: 0,
                duration: 400,
                onComplete: () => {
                    if (this.comboText) {
                        this.comboText.destroy();
                        this.comboText = null;
                    }
                }
            });
        }
    }

    // ───────── POWER-UP SYSTEM ─────────
    /**
     * Award a random power-up to the player (every 5 clears).
     */
    awardRandomPowerUp() {
        const types = ['hammer', 'freeze', 'shuffle', 'sniper'];
        const type = types[Math.floor(Math.random() * types.length)];
        this.powerUps[type]++;

        // Check if this is the first time getting this power-up
        const seenKey = 'fractionFrenzy_pwSeen';
        let seen = {};
        try { seen = JSON.parse(localStorage.getItem(seenKey) || '{}'); } catch (e) {}

        if (!seen[type]) {
            seen[type] = true;
            try { localStorage.setItem(seenKey, JSON.stringify(seen)); } catch (e) {}
            this.showPowerUpTutorial(type);
        } else {
            this.showPowerUpNotification(type);
        }
    }

    showPowerUpTutorial(type) {
        const icons = { hammer: '🔨', freeze: '⏸️', shuffle: '🔄', sniper: '🎯' };
        const names = { hammer: 'Hammer', freeze: 'Freeze', shuffle: 'Shuffle', sniper: 'Sniper' };
        const descs = {
            hammer: 'Destroy the highest block!',
            freeze: 'Pause gravity for 5 seconds',
            shuffle: 'Randomize all fractions on grid',
            sniper: 'Next block completes your best stack'
        };
        const keys = { hammer: '1', freeze: '2', shuffle: '3', sniper: '4' };

        const { width } = this.scale;
        const px = this.gridOffsetX + (this.COLS * this.CELL) / 2;
        const py = this.gridOffsetY + (this.ROWS * this.CELL) / 2;

        // Dark overlay behind tutorial popup
        const container = this.add.container(px, py).setDepth(55).setAlpha(0);

        const bg = this.add.graphics();
        bg.fillStyle(0x0a0a2e, 0.95);
        bg.lineStyle(2, 0x44ffaa, 0.8);
        bg.fillRoundedRect(-140, -50, 280, 100, 12);
        bg.strokeRoundedRect(-140, -50, 280, 100, 12);
        container.add(bg);

        const title = this.add.text(0, -32, `${icons[type]} ${names[type]} unlocked!`, {
            fontFamily: '"Outfit", sans-serif', fontSize: '16px', color: '#44ffaa', fontStyle: 'bold'
        }).setOrigin(0.5);
        container.add(title);

        const desc = this.add.text(0, -4, descs[type], {
            fontFamily: '"Outfit", sans-serif', fontSize: '13px', color: '#ffffff'
        }).setOrigin(0.5);
        container.add(desc);

        const keyHint = this.add.text(0, 24, this.isPortrait ? 'Tap the icon to use' : `Press [${keys[type]}] or tap icon`, {
            fontFamily: '"Outfit", sans-serif', fontSize: '11px', color: '#888899'
        }).setOrigin(0.5);
        container.add(keyHint);

        this.tweens.add({
            targets: container, alpha: 1, duration: 300, ease: 'Quad.easeOut',
            yoyo: true, hold: 2800,
            onComplete: () => container.destroy()
        });
    }

    showPowerUpNotification(type) {
        const icons = { hammer: '🔨', freeze: '⏸️', shuffle: '🔄', sniper: '🎯' };
        const names = { hammer: 'Hammer', freeze: 'Freeze', shuffle: 'Shuffle', sniper: 'Sniper' };
        const text = `${icons[type]} +1 ${names[type]}!`;

        // Show inside grid, centered
        const px = this.gridOffsetX + (this.COLS * this.CELL) / 2;
        const py = this.gridOffsetY + this.ROWS * this.CELL - 40;

        const notif = this.add.text(px, py, text, {
            fontFamily: '"Outfit", sans-serif', fontSize: '16px', color: '#44ffaa',
            fontStyle: 'bold', stroke: '#000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(30).setAlpha(0);

        this.tweens.add({
            targets: notif, alpha: 1, y: py - 30, duration: 400,
            yoyo: true, hold: 1200,
            onComplete: () => notif.destroy()
        });
    }

    /**
     * Use Hammer power-up: destroy one block at the pointer position.
     */
    useHammer() {
        if (this.powerUps.hammer <= 0 || this.isGameOver || this.isPaused) return;
        this.powerUps.hammer--;
        this.updateHUD();

        // Find the tallest column and remove its top block
        let tallestCol = -1, tallestRow = this.ROWS;
        for (let c = 0; c < this.COLS; c++) {
            for (let r = 0; r < this.ROWS; r++) {
                if (this.gridMgr.getBlock(c, r) && r < tallestRow) {
                    tallestRow = r;
                    tallestCol = c;
                    break;
                }
            }
        }
        if (tallestCol >= 0) {
            const block = this.gridMgr.getBlock(tallestCol, tallestRow);
            if (block) {
                const px = block.sprite.x, py = block.sprite.y;
                this.clearBlock(block);
                this.gridMgr.removeBlock(tallestCol, tallestRow);
                // Hammer smash effect
                const smash = this.add.text(px, py, '💥', { fontSize: '32px' }).setOrigin(0.5).setDepth(25);
                this.tweens.add({ targets: smash, scaleX: 2, scaleY: 2, alpha: 0, duration: 400, onComplete: () => smash.destroy() });
                this.time.delayedCall(100, () => this.settleBlocks());
            }
        }
    }

    /**
     * Use Freeze power-up: pause gravity for 5 seconds.
     */
    useFreeze() {
        if (this.powerUps.freeze <= 0 || this.isGameOver || this.isPaused || this.isFrozen) return;
        this.powerUps.freeze--;
        this.isFrozen = true;
        this.updateHUD();

        // Visual feedback
        const { width, height } = this.scale;
        this.freezeOverlay = this.add.rectangle(width / 2, height / 2, width, height, 0x4488ff, 0.08).setDepth(1);

        const freezeLabel = this.add.text(width / 2, this.gridOffsetY - 16, '⏸️ FROZEN 5s', {
            fontFamily: '"Outfit", sans-serif', fontSize: '14px', color: '#88ccff', fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(25);

        this.freezeTimer = this.time.delayedCall(5000, () => {
            this.isFrozen = false;
            if (this.freezeOverlay) { this.freezeOverlay.destroy(); this.freezeOverlay = null; }
            freezeLabel.destroy();
        });
    }

    /**
     * Use Shuffle power-up: randomize all fraction values on the grid.
     */
    useShuffle() {
        if (this.powerUps.shuffle <= 0 || this.isGameOver || this.isPaused) return;
        this.powerUps.shuffle--;
        this.updateHUD();

        const level = this.levelMgr.level;
        for (let c = 0; c < this.COLS; c++) {
            for (let r = 0; r < this.ROWS; r++) {
                const block = this.gridMgr.getBlock(c, r);
                if (block && !block.isWildcard) {
                    block.fraction = Fraction.random(level);
                    block.label.setText(block.fraction.toString());
                    if (block.pie) { block.pie.destroy(); this.drawPieOnBlock(block); }
                }
            }
        }

        // Flash effect
        this.cameras.main.flash(200, 100, 200, 255);
        // Check for any new merges after shuffle
        this.time.delayedCall(200, () => this.checkAllMerges());
    }

    /**
     * Use Sniper power-up: next block is guaranteed to complement the largest stack.
     */
    useSniper() {
        if (this.powerUps.sniper <= 0 || this.isGameOver || this.isPaused) return;
        this.powerUps.sniper--;
        this.updateHUD();

        // Find the stack closest to 1 (highest sum < 1)
        let bestSum = null, bestVal = 0;
        for (let c = 0; c < this.COLS; c++) {
            let sum = new Fraction(0, 1);
            for (let r = 0; r < this.ROWS; r++) {
                const block = this.gridMgr.getBlock(c, r);
                if (!block) continue;
                const newSum = sum.add(block.fraction);
                if (newSum.isGreaterThan(1)) break;
                sum = newSum;
            }
            if (sum.toDecimal() > bestVal && sum.toDecimal() < 1) {
                bestVal = sum.toDecimal();
                bestSum = sum;
            }
        }

        if (bestSum) {
            const complement = new Fraction(bestSum.denominator - bestSum.numerator, bestSum.denominator);
            if (complement.toDecimal() > 0 && complement.toDecimal() <= 1) {
                this.nextFraction = complement;
                this.updateHUD();
                // Visual cue
                const { width } = this.scale;
                const cue = this.add.text(width / 2, this.gridOffsetY - 16, '🎯 Sniper active!', {
                    fontFamily: '"Outfit", sans-serif', fontSize: '14px', color: '#ff6600', fontStyle: 'bold'
                }).setOrigin(0.5).setDepth(25);
                this.tweens.add({ targets: cue, alpha: 0, duration: 1500, delay: 800, onComplete: () => cue.destroy() });
            }
        }
    }

    // ───────── BONUS MULTIPLIER EVENT ─────────
    /**
     * Schedule the next bonus event (every 35-50 seconds).
     */
    scheduleBonusEvent() {
        const delay = this.nextBonusEventTime + Math.floor(Math.random() * 15000);
        this.bonusEventInterval = this.time.delayedCall(delay, () => {
            if (!this.isGameOver && !this.isPaused) {
                this.startBonusEvent();
            }
        });
    }

    startBonusEvent() {
        this.bonusEventActive = true;
        const { width } = this.scale;
        // Position inside grid, at the very top
        const y = this.gridOffsetY + 14;

        this.bonusEventText = this.add.text(
            this.gridOffsetX + (this.COLS * this.CELL) / 2, y,
            '⚡ BONUS ×3 ⚡', {
            fontFamily: '"Outfit", sans-serif', fontSize: '14px', color: '#ff4444',
            fontStyle: 'bold', stroke: '#000', strokeThickness: 3,
            shadow: { offsetX: 0, offsetY: 0, color: '#ff4444', blur: 8, fill: true }
        }).setOrigin(0.5).setDepth(30).setAlpha(0);

        this.tweens.add({ targets: this.bonusEventText, alpha: 1, duration: 300 });

        // Pulsing animation
        this.tweens.add({
            targets: this.bonusEventText, scaleX: 1.05, scaleY: 1.05,
            duration: 500, yoyo: true, repeat: -1
        });

        // End after 10 seconds
        this.bonusEventTimer = this.time.delayedCall(10000, () => {
            this.endBonusEvent();
        });
    }

    endBonusEvent() {
        this.bonusEventActive = false;
        if (this.bonusEventText) {
            this.tweens.add({
                targets: this.bonusEventText, alpha: 0, duration: 400,
                onComplete: () => { if (this.bonusEventText) { this.bonusEventText.destroy(); this.bonusEventText = null; } }
            });
        }
        // Schedule next event
        this.nextBonusEventTime = 35000;
        this.scheduleBonusEvent();
    }

    // ───────── COLUMN LOCK SYSTEM (Level 9+) ─────────
    lockRandomColumn() {
        // Pick a random column that isn't the center (to be fair)
        const candidates = [];
        for (let c = 0; c < this.COLS; c++) {
            if (c !== Math.floor(this.COLS / 2)) candidates.push(c);
        }
        this.lockedColumn = candidates[Math.floor(Math.random() * candidates.length)];
        this.lockedColumnBlocksLeft = 5; // Locked for 5 blocks

        // Visual overlay
        const px = this.gridMgr.colToPixel(this.lockedColumn);
        const py = this.gridOffsetY;
        const h = this.ROWS * this.CELL;
        this.lockedColumnOverlay = this.add.graphics().setDepth(2);
        this.lockedColumnOverlay.fillStyle(0xff0000, 0.12);
        this.lockedColumnOverlay.fillRect(px, py, this.CELL, h);
        this.lockedColumnOverlay.lineStyle(2, 0xff4444, 0.6);
        this.lockedColumnOverlay.strokeRect(px, py, this.CELL, h);

        // X label
        const lockLabel = this.add.text(px + this.CELL / 2, py + this.CELL / 2, '✕', {
            fontFamily: '"Outfit", sans-serif', fontSize: '24px', color: '#ff4444', fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(3).setAlpha(0.7);
        this.lockedColumnOverlay.lockLabel = lockLabel;

        // Notification
        const { width } = this.scale;
        const notif = this.add.text(width / 2, this.gridOffsetY + this.ROWS * this.CELL / 2, '🔒 Column Locked!', {
            fontFamily: '"Outfit", sans-serif', fontSize: '18px', color: '#ff4444',
            fontStyle: 'bold', stroke: '#000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(30);
        this.tweens.add({ targets: notif, alpha: 0, y: notif.y - 40, duration: 1500, onComplete: () => notif.destroy() });
    }

    unlockColumn() {
        this.lockedColumn = -1;
        if (this.lockedColumnOverlay) {
            if (this.lockedColumnOverlay.lockLabel) this.lockedColumnOverlay.lockLabel.destroy();
            this.lockedColumnOverlay.destroy();
            this.lockedColumnOverlay = null;
        }
    }

    // ───────── ACHIEVEMENT SYSTEM ─────────
    loadAchievements() {
        try {
            const data = localStorage.getItem('fractionFrenzy_achievements');
            return data ? JSON.parse(data) : {};
        } catch (e) { return {}; }
    }

    saveAchievements() {
        try {
            localStorage.setItem('fractionFrenzy_achievements', JSON.stringify(this.achievements));
        } catch (e) { /* silent */ }
    }

    checkAchievements() {
        const checks = [
            { id: 'first_clear', name: 'First Clear', desc: 'Clear your first stack', cond: () => this.clearsThisGame >= 1 },
            { id: 'clear_5', name: 'Stacker', desc: 'Clear 5 stacks in one game', cond: () => this.clearsThisGame >= 5 },
            { id: 'clear_15', name: 'Fraction Master', desc: 'Clear 15 stacks in one game', cond: () => this.clearsThisGame >= 15 },
            { id: 'clear_30', name: 'Unstoppable', desc: 'Clear 30 stacks in one game', cond: () => this.clearsThisGame >= 30 },
            { id: 'combo_2', name: 'Combo Starter', desc: 'Get a x1.5 combo', cond: () => this.comboCount >= 2 },
            { id: 'combo_3', name: 'Combo King', desc: 'Get a x2 combo', cond: () => this.comboCount >= 3 },
            { id: 'level_5', name: 'Halfway There', desc: 'Reach level 5', cond: () => this.levelMgr.level >= 5 },
            { id: 'level_10', name: 'Veteran', desc: 'Reach level 10', cond: () => this.levelMgr.level >= 10 },
            { id: 'score_500', name: 'High Scorer', desc: 'Score 500 points', cond: () => this.levelMgr.score >= 500 },
            { id: 'score_2000', name: 'Score Legend', desc: 'Score 2000 points', cond: () => this.levelMgr.score >= 2000 },
        ];

        for (const ach of checks) {
            if (!this.achievements[ach.id] && ach.cond()) {
                this.achievements[ach.id] = { unlocked: true, date: Date.now() };
                this.saveAchievements();
                this.showAchievementPopup(ach);
            }
        }
    }

    showAchievementPopup(achievement) {
        // Position inside grid, at the top
        const px = this.gridOffsetX + (this.COLS * this.CELL) / 2;
        const py = this.gridOffsetY + 30;

        const container = this.add.container(px, py).setDepth(60).setAlpha(0);

        const bg = this.add.graphics();
        bg.fillStyle(0x1a1a3a, 0.95);
        bg.lineStyle(2, 0xffcc00, 0.8);
        bg.fillRoundedRect(-120, -18, 240, 40, 8);
        bg.strokeRoundedRect(-120, -18, 240, 40, 8);
        container.add(bg);

        const title = this.add.text(0, -6, `🏆 ${achievement.name}`, {
            fontFamily: '"Outfit", sans-serif', fontSize: '13px', color: '#ffcc00', fontStyle: 'bold'
        }).setOrigin(0.5);
        container.add(title);

        const desc = this.add.text(0, 10, achievement.desc, {
            fontFamily: '"Outfit", sans-serif', fontSize: '10px', color: '#aaaacc'
        }).setOrigin(0.5);
        container.add(desc);

        this.tweens.add({
            targets: container, alpha: 1, y: py + 10, duration: 400, ease: 'Back.easeOut',
            yoyo: true, hold: 2500,
            onComplete: () => container.destroy()
        });
    }

    clearBlock(block) {
        if (block.sprite) block.sprite.destroy();
        if (block.label) block.label.destroy();
        if (block.pie) block.pie.destroy();
        this.lockedBlocks = this.lockedBlocks.filter(b => b !== block);
    }

    settleBlocks() {
        let moved = false;
        for (let c = 0; c < this.COLS; c++) {
            for (let r = this.ROWS - 2; r >= 0; r--) {
                const block = this.gridMgr.getBlock(c, r);
                if (block && this.gridMgr.canMoveTo(c, r + 1)) {
                    this.gridMgr.removeBlock(c, r);
                    block.row = r + 1;
                    this.gridMgr.placeBlock(c, r + 1, block);
                    const py = this.gridMgr.rowToPixel(r + 1) + this.CELL / 2;
                    this.tweens.add({ targets: block.sprite, y: py, duration: 80 });
                    block.label.y = py;
                    if (block.pie) { block.pie.destroy(); this.drawPieOnBlock(block); }
                    moved = true;
                }
            }
        }
        if (moved) {
            this.time.delayedCall(100, () => this.settleBlocks());
        } else {
            this.checkAllMerges();
        }
    }

    checkAllMerges() {
        for (let c = 0; c < this.COLS; c++) {
            for (let r = 0; r < this.ROWS; r++) {
                if (this.gridMgr.getBlock(c, r)) {
                    if (this.checkMerge(c, r, true)) {
                        return; // Handle one chain reaction at a time
                    }
                }
            }
        }
    }

    // ───────── EFFECTS ─────────
    mergeEffect(col, row, points, isSuccess) {
        const px = this.gridMgr.colToPixel(col) + this.CELL / 2;
        const py = this.gridMgr.rowToPixel(row) + this.CELL / 2;
        if (isSuccess) {
            const particles = this.add.particles(px, py, 'particle', {
                speed: { min: 50, max: 180 }, scale: { start: 1.5, end: 0 },
                alpha: { start: 1, end: 0 }, tint: [0xff6600, 0xffaa00, 0xffffff],
                lifespan: 500, quantity: 18, emitting: false
            });
            particles.explode();
            this.time.delayedCall(600, () => particles.destroy());
            if (points) {
                const popup = this.add.text(px, py - 25, `+${points}`, {
                    fontFamily: '"Outfit", sans-serif', fontSize: '22px', color: '#ffcc00',
                    fontStyle: 'bold', stroke: '#000', strokeThickness: 3
                }).setOrigin(0.5).setDepth(20);
                this.tweens.add({ targets: popup, y: py - 70, alpha: 0, duration: 900, ease: 'Quad.easeOut', onComplete: () => popup.destroy() });
            }
            const flash = this.add.circle(px, py, this.CELL * 0.5, 0xff6600, 0.5).setDepth(15);
            this.tweens.add({ targets: flash, scaleX: 2.5, scaleY: 2.5, alpha: 0, duration: 300, onComplete: () => flash.destroy() });
        }
    }

    levelUpEffect() {
        const { width, height } = this.scale;
        this.isPaused = true;
        this.sound.play('sfx_levelup', { volume: 0.6 });

        const flash = this.add.rectangle(width / 2, height / 2, width, height, 0xff6600, 0.3).setDepth(40);
        this.tweens.add({ targets: flash, alpha: 0, duration: 600, onComplete: () => flash.destroy() });

        const overlay = this.add.rectangle(width / 2, height / 2, width, 140, 0x000000, 0.75).setDepth(49).setAlpha(0);
        this.tweens.add({ targets: overlay, alpha: 1, duration: 200, yoyo: true, hold: 1600, onComplete: () => overlay.destroy() });

        const labelText = this.add.text(width / 2, height / 2 - 25, '⬆  LEVEL UP!', {
            fontFamily: '"Outfit", sans-serif', fontSize: '20px', color: '#ffcc00', letterSpacing: 6
        }).setOrigin(0.5).setDepth(50).setAlpha(0);

        const levelNum = this.add.text(width / 2, height / 2 + 15, `LEVEL ${this.levelMgr.level}`, {
            fontFamily: '"Outfit", sans-serif', fontSize: '48px', color: '#ffffff',
            fontStyle: 'bold', stroke: '#ff6600', strokeThickness: 4,
            shadow: { offsetX: 0, offsetY: 0, color: '#ff6600', blur: 25, fill: true }
        }).setOrigin(0.5).setDepth(50).setAlpha(0).setScale(0.5);

        const speedInfo = this.add.text(width / 2, height / 2 + 52, `Speed: ${this.levelMgr.getFallSpeed()} px/s`, {
            fontFamily: '"Outfit", sans-serif', fontSize: '14px', color: '#aaaacc'
        }).setOrigin(0.5).setDepth(50).setAlpha(0);

        this.tweens.add({ targets: labelText, alpha: 1, duration: 200, yoyo: true, hold: 1600, onComplete: () => labelText.destroy() });
        this.tweens.add({ targets: levelNum, alpha: 1, scaleX: 1, scaleY: 1, duration: 350, ease: 'Back.easeOut', yoyo: true, hold: 1400, onComplete: () => levelNum.destroy() });
        this.tweens.add({ targets: speedInfo, alpha: 1, duration: 300, delay: 200, yoyo: true, hold: 1300, onComplete: () => speedInfo.destroy() });

        const lp = this.add.particles(0, height / 2, 'particle', { speed: { min: 100, max: 250 }, angle: { min: -45, max: 45 }, scale: { start: 1, end: 0 }, tint: [0xff6600, 0xffcc00], lifespan: 800, quantity: 20, emitting: false }).setDepth(45);
        lp.explode();
        const rp = this.add.particles(width, height / 2, 'particle', { speed: { min: 100, max: 250 }, angle: { min: 135, max: 225 }, scale: { start: 1, end: 0 }, tint: [0xff6600, 0xffcc00], lifespan: 800, quantity: 20, emitting: false }).setDepth(45);
        rp.explode();
        this.time.delayedCall(1000, () => { lp.destroy(); rp.destroy(); });
        this.cameras.main.shake(300, 0.008);
        // Reset hints on level up
        this.hintsRemaining = 3;
        this.updateHUD();

        this.time.delayedCall(2000, () => { this.isPaused = false; });
    }

    useHint() {
        if (!this.activeBlock || this.hintsRemaining <= 0 || this.isPaused || this.isGameOver) return;

        // Find best column: one where dropping active block makes exact integer
        let bestCol = -1;
        let bestScore = -1;

        for (let c = 0; c < this.COLS; c++) {
            // Check if we can drop in this column
            const dropRow = this.gridMgr.getLowestEmptyRow(c);
            if (dropRow < 0) continue;

            let stackSum = new Fraction(0, 1);
            let canDrop = true;
            for (let r = dropRow + 1; r < this.ROWS; r++) {
                const b = this.gridMgr.getBlock(c, r);
                if (!b) break;
                const newSum = stackSum.add(b.fraction);
                if (newSum.isGreaterThan(1)) { canDrop = false; break; }
                stackSum = newSum;
            }
            if (!canDrop) continue;

            const projSum = stackSum.add(this.activeBlock.fraction);
            if (projSum.isInteger()) {
                // Prefer columns with more blocks (closer to top = more urgent)
                const score = this.ROWS - dropRow;
                if (score > bestScore) { bestScore = score; bestCol = c; }
            }
        }

        if (bestCol === -1) {
            // No exact clear possible — find column that won't overflow
            for (let c = 0; c < this.COLS; c++) {
                const dropRow = this.gridMgr.getLowestEmptyRow(c);
                if (dropRow < 0) continue;
                let stackSum = new Fraction(0, 1);
                for (let r = dropRow + 1; r < this.ROWS; r++) {
                    const b = this.gridMgr.getBlock(c, r);
                    if (!b) break;
                    const newSum = stackSum.add(b.fraction);
                    if (newSum.isGreaterThan(1)) break;
                    stackSum = newSum;
                }
                const projSum = stackSum.add(this.activeBlock.fraction);
                if (!projSum.isGreaterThan(1)) {
                    bestCol = c; break;
                }
            }
        }

        if (bestCol === -1) {
            // No safe column — hint to center
            bestCol = Math.floor(this.COLS / 2);
        }

        // Move block to best column
        this.hintsRemaining--;
        this.updateHUD();
        this.showHintArrow(bestCol);

        // Auto-move if not already there
        if (this.activeBlock.col !== bestCol) {
            const dir = bestCol > this.activeBlock.col ? 1 : -1;
            const steps = Math.abs(bestCol - this.activeBlock.col);
            for (let i = 0; i < steps; i++) {
                this.time.delayedCall(80 * i, () => this.moveBlockHorizontal(dir));
            }
        }
    }

    showHintArrow(col) {
        if (this.hintArrow) this.hintArrow.destroy();
        const px = this.gridMgr.colToPixel(col) + this.CELL / 2;
        const py = this.gridOffsetY + this.CELL / 2;

        const arrowSize = Math.max(14, Math.floor(this.CELL * 0.45));
        this.hintArrow = this.add.text(px, py, '▼', {
            fontFamily: '"Outfit", sans-serif', fontSize: arrowSize + 'px', fontStyle: 'bold', color: '#ffcc00',
            shadow: { offsetX: 0, offsetY: 0, color: '#ff6600', blur: 10, fill: true }
        }).setOrigin(0.5).setDepth(20);

        this.tweens.add({
            targets: this.hintArrow,
            y: py + 12,
            duration: 400,
            yoyo: true,
            repeat: 2,
            onComplete: () => {
                if (this.hintArrow) {
                    this.tweens.add({ targets: this.hintArrow, alpha: 0, duration: 300, onComplete: () => { if (this.hintArrow) this.hintArrow.destroy(); } });
                }
            }
        });

        if (this.hintTimer) this.hintTimer.remove();
        this.hintTimer = this.time.delayedCall(2500, () => {
            if (this.hintArrow) {
                this.tweens.add({ targets: this.hintArrow, alpha: 0, duration: 300, onComplete: () => { if (this.hintArrow) this.hintArrow.destroy(); } });
            }
        });
    }

    // ───────── GAME OVER ─────────
    triggerGameOver() {
        this.isGameOver = true;
        this.sound.play('sfx_gameover', { volume: 0.6 });
        const { width, height } = this.scale;
        const isNewHighScore = this.levelMgr.isHighScore(this.levelMgr.score) && this.levelMgr.score > 0;

        const overlay = this.add.container(width / 2, height / 2).setDepth(100).setAlpha(0);

        const screenBg = this.add.rectangle(0, 0, width, height, 0x000000, 0.75);
        screenBg.setInteractive(); 
        overlay.add(screenBg);

        // Panel
        const panelW = Math.min(400, width - 40);
        const panelH = isNewHighScore ? 380 : 340;
        const bg = this.add.graphics();
        bg.fillStyle(0x0e0e28, 0.97);
        bg.lineStyle(3, isNewHighScore ? 0xffcc00 : 0xff4444, 0.8);
        bg.fillRoundedRect(-panelW / 2, -panelH / 2, panelW, panelH, 16);
        bg.strokeRoundedRect(-panelW / 2, -panelH / 2, panelW, panelH, 16);
        overlay.add(bg);

        // Title
        const titleY = -panelH / 2 + 40;
        const goText = this.add.text(0, titleY, 'GAME OVER', {
            fontFamily: '"Outfit", sans-serif', fontSize: '36px', fontStyle: 'bold',
            color: '#ff4444', shadow: { offsetX: 0, offsetY: 0, color: '#ff4444', blur: 15, fill: true }
        }).setOrigin(0.5);
        overlay.add(goText);

        // Divider line
        const divider = this.add.graphics();
        divider.lineStyle(1, 0x333355, 0.6);
        divider.lineBetween(-panelW / 2 + 30, titleY + 30, panelW / 2 - 30, titleY + 30);
        overlay.add(divider);

        // Stats grid
        const statsY = titleY + 50;
        const statLabelStyle = { fontFamily: '"Outfit", sans-serif', fontSize: '13px', color: '#666688', letterSpacing: 1 };
        const statValueStyle = { fontFamily: '"Outfit", sans-serif', fontSize: '24px', color: '#ffffff', fontStyle: 'bold' };

        // Row 1: Score (big, centered)
        const scoreVal = this.add.text(0, statsY, this.levelMgr.score.toString(), {
            fontFamily: '"Outfit", sans-serif', fontSize: '42px', color: '#ffffff', fontStyle: 'bold'
        }).setOrigin(0.5);
        overlay.add(scoreVal);
        const scoreLbl = this.add.text(0, statsY + 36, 'SCORE', statLabelStyle).setOrigin(0.5);
        overlay.add(scoreLbl);

        // Row 2: Level | Lines | Best Combo (3 columns)
        const row2Y = statsY + 80;
        const colSpacing = panelW / 4;

        // Level
        const lvlVal = this.add.text(-colSpacing, row2Y, this.levelMgr.level.toString(), statValueStyle).setOrigin(0.5);
        overlay.add(lvlVal);
        const lvlLbl = this.add.text(-colSpacing, row2Y + 26, 'LEVEL', statLabelStyle).setOrigin(0.5);
        overlay.add(lvlLbl);

        // Lines
        const linesVal = this.add.text(0, row2Y, this.levelMgr.totalLinesCleared.toString(), statValueStyle).setOrigin(0.5);
        overlay.add(linesVal);
        const linesLbl = this.add.text(0, row2Y + 26, 'CLEARS', statLabelStyle).setOrigin(0.5);
        overlay.add(linesLbl);

        // Best Combo
        const comboVal = this.add.text(colSpacing, row2Y, `×${this.maxComboThisGame > 1 ? (this.maxComboThisGame >= 3 ? '2' : '1.5') : '—'}`, statValueStyle).setOrigin(0.5);
        overlay.add(comboVal);
        const comboLbl = this.add.text(colSpacing, row2Y + 26, 'BEST COMBO', statLabelStyle).setOrigin(0.5);
        overlay.add(comboLbl);

        // High score badge
        let btnOffset = row2Y + 70;
        if (isNewHighScore) {
            this.levelMgr.saveHighScore('PLR', this.levelMgr.score);
            const hsLabel = this.add.text(0, row2Y + 64, '🏆 NEW HIGH SCORE! 🏆', {
                fontFamily: '"Outfit", sans-serif', fontSize: '16px', color: '#ffcc00', fontStyle: 'bold',
                shadow: { offsetX: 0, offsetY: 0, color: '#ffcc00', blur: 10, fill: true }
            }).setOrigin(0.5);
            overlay.add(hsLabel);
            btnOffset = row2Y + 100;
        }

        // Buttons
        const restartBtn = this.add.text(0, btnOffset, '▶  PLAY AGAIN', {
            fontFamily: '"Outfit", sans-serif', fontSize: '20px', color: '#ff6600', fontStyle: 'bold'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        restartBtn.on('pointerdown', () => this.scene.restart());
        restartBtn.on('pointerover', () => restartBtn.setColor('#ffaa44'));
        restartBtn.on('pointerout', () => restartBtn.setColor('#ff6600'));
        overlay.add(restartBtn);

        const menuBtn = this.add.text(0, btnOffset + 38, '◀  MAIN MENU', {
            fontFamily: '"Outfit", sans-serif', fontSize: '16px', color: '#8888aa'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        menuBtn.on('pointerdown', () => this.scene.start('MainMenu'));
        menuBtn.on('pointerover', () => menuBtn.setColor('#ffffff'));
        menuBtn.on('pointerout', () => menuBtn.setColor('#8888aa'));
        overlay.add(menuBtn);

        // Fade in overlay
        this.tweens.add({ targets: overlay, alpha: 1, duration: 600, ease: 'Quad.easeOut' });

        // Confetti particles for new high score
        if (isNewHighScore) {
            this.time.delayedCall(400, () => {
                const colors = [0xff6600, 0xffcc00, 0x44ff44, 0x4488ff, 0xff44ff, 0xffffff];
                for (let i = 0; i < 5; i++) {
                    const px = width * 0.15 + Math.random() * width * 0.7;
                    const particles = this.add.particles(px, -20, 'particle', {
                        speed: { min: 80, max: 250 },
                        angle: { min: 60, max: 120 },
                        scale: { start: 0.8, end: 0.2 },
                        alpha: { start: 1, end: 0.3 },
                        tint: [colors[i % colors.length], colors[(i + 1) % colors.length]],
                        lifespan: { min: 1500, max: 2500 },
                        gravityY: 120,
                        quantity: 8,
                        emitting: false
                    }).setDepth(110);
                    particles.explode();
                    this.time.delayedCall(3000, () => particles.destroy());
                }
            });
        }
    }
}
