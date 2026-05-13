/**
 * TutorialScene — Hands-on interactive tutorial played like real gameplay.
 * Player moves and drops blocks on a small grid to learn the mechanics.
 */
class TutorialScene extends Phaser.Scene {
    constructor() { super({ key: 'Tutorial' }); }

    static CELL = 60;
    static COLS = 4;
    static ROWS = 6;

    init() {
        this.COLS = TutorialScene.COLS;
        this.ROWS = TutorialScene.ROWS;

        const { width, height } = this.scale;
        this.isPortrait = height > width;

        this.safeTop = this.isPortrait ? Math.min(60, Math.max(40, Math.floor(height * 0.05))) : 60;
        this.safeBot = this.isPortrait ? Math.min(100, Math.max(70, Math.floor(height * 0.09))) : 60;

        // Responsive cell size
        if (this.isPortrait) {
            const marginX = 18;
            const topUiH = 88; // hint + subtext + gap above grid
            const bottomUiH = 150; // feedback + nav button + gap below grid
            const availW = width - marginX * 2;
            const availH = height - this.safeTop - this.safeBot - topUiH - bottomUiH;
            this.CELL = Math.floor(Math.min(availW / this.COLS, availH / this.ROWS));
            this.CELL = Math.max(this.CELL, 42);
            this.CELL = Math.min(this.CELL, 120);
        } else {
            this.CELL = Math.min(TutorialScene.CELL, Math.floor((height - 80) / this.ROWS));
            this.CELL = Math.max(this.CELL, 36);
        }
        this.blockScale = this.CELL / 65;

        // Center the mini-grid
        this.gridOffsetX = Math.floor((width - this.COLS * this.CELL) / 2);
        if (this.isPortrait) {
            // Portrait: place text in safe-top area, grid below it
            const topUiH = 88;
            const bottomUiH = 150;
            const minGridY = this.safeTop + topUiH;
            const maxGridBottom = height - this.safeBot - bottomUiH;
            const idealY = Math.floor((minGridY + maxGridBottom - this.ROWS * this.CELL) / 2);
            this.gridOffsetY = Math.max(minGridY, Math.min(maxGridBottom - this.ROWS * this.CELL, idealY));
        } else {
            this.gridOffsetY = Math.floor((height - this.ROWS * this.CELL) / 2) - 20;
            this.gridOffsetY = Math.max(this.gridOffsetY, 120); // keep above text overlay
        }

        this.gridMgr = new GridManager(this.COLS, this.ROWS, this.CELL, this.gridOffsetX, this.gridOffsetY);

        this.activeBlock = null;
        this.lockedBlocks = [];
        this.ghostBlock = null;
        this.stepIndex = 0;
        this.stepComplete = false;

        // Step config: target col + expected outcome
        this.steps = [
            {
                spawn: new Fraction(1, 2),
                preset: [
                    { col: 1, row: 4, fraction: new Fraction(1, 2) }
                ],
                hint: '⬅ ➡  Move    |    ⬇  Drop',
                sub: 'Drop the 1/2 block onto the other 1/2 to make 1!',
                targetCol: 1,
                waitForDrop: true
            },
            {
                spawn: new Fraction(1, 4),
                preset: [
                    { col: 2, row: 4, fraction: new Fraction(1, 4) },
                    { col: 2, row: 5, fraction: new Fraction(1, 2) }
                ],
                hint: 'Stack fractions to make exactly 1',
                sub: '1/4 + 1/4 + 1/2 = 1. Drop on the same column!',
                targetCol: 2,
                waitForDrop: true
            },
            {
                spawn: new Fraction(1, 2),
                preset: [
                    { col: 0, row: 4, fraction: new Fraction(3, 4) },
                    { col: 0, row: 5, fraction: new Fraction(1, 2) }
                ],
                hint: 'Watch out for OVERFLOW!',
                sub: '3/4 + 1/2 = 1¼. That is more than 1! Drop here to see what happens.',
                targetCol: 0,
                waitForDrop: true
            }
        ];
    }

    create() {
        const { width, height } = this.scale;
        this.cameras.main.setBackgroundColor('#0a0a1a');
        this.cameras.main.fadeIn(400);

        this.drawBackground(width, height);
        this.drawGrid();

        // Input
        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-LEFT', () => this.moveBlock(-1));
        this.input.keyboard.on('keydown-RIGHT', () => this.moveBlock(1));
        this.input.keyboard.on('keydown-DOWN', () => this.softDrop());
        this.input.keyboard.on('keydown-Q', () => this.quitToMenu());

        const textMargin = this.isPortrait ? 20 : 60;
        // Position text relative to grid borders with fixed generous gaps (portrait)
        const gridBorderTop = this.gridOffsetY - 2;
        const gridBorderBottom = this.gridOffsetY + this.ROWS * this.CELL + 2;
        const overlayY = this.isPortrait ? gridBorderTop - 74 : 60;
        const subY = this.isPortrait ? gridBorderTop - 30 : 100;
        const feedbackY = this.isPortrait ? gridBorderBottom + 52 : height - 110;

        this.overlayText = this.add.text(width / 2, overlayY, '', {
            fontFamily: '"Outfit", sans-serif',
            fontSize: this.isPortrait ? '18px' : '22px',
            fontStyle: 'bold',
            color: '#ffcc00',
            align: 'center',
            shadow: { offsetX: 0, offsetY: 0, color: '#ffcc00', blur: 10, fill: true }
        }).setOrigin(0.5).setDepth(20);

        this.subText = this.add.text(width / 2, subY, '', {
            fontFamily: '"Outfit", sans-serif',
            fontSize: this.isPortrait ? '13px' : '15px',
            color: '#aaaacc',
            align: 'center',
            lineSpacing: 6,
            wordWrap: { width: Math.min(500, width - 40), useAdvancedWrap: true }
        }).setOrigin(0.5).setDepth(20);

        this.feedbackText = this.add.text(width / 2, feedbackY, '', {
            fontFamily: '"Outfit", sans-serif',
            fontSize: this.isPortrait ? '16px' : '20px',
            fontStyle: 'bold',
            color: '#66ff66',
            align: 'center',
            wordWrap: { width: Math.min(520, width - textMargin * 2), useAdvancedWrap: true }
        }).setOrigin(0.5).setDepth(20).setAlpha(0);

        this.createNavButton(width, height);
        this.setupGestures();
        this.startStep(0);

        // Restart on orientation change
        this.scale.on('resize', this.onResize, this);
    }

    // ─── GRID ───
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
        g.lineStyle(1, 0x222244, 0.3);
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

    // ─── STEP MANAGEMENT ───
    startStep(index) {
        this.stepIndex = index;
        this.stepComplete = false;

        // Clear previous
        this.gridMgr.reset();
        this.lockedBlocks.forEach(b => this.clearBlock(b));
        this.lockedBlocks = [];
        if (this.activeBlock) { this.clearBlock(this.activeBlock); this.activeBlock = null; }
        if (this.ghostBlock) { this.ghostBlock.destroy(); this.ghostBlock = null; }

        const step = this.steps[index];
        this.overlayText.setText(step.hint);
        this.subText.setText(step.sub);
        this.showFeedback('');

        // Spawn preset blocks
        step.preset.forEach(p => this.spawnPresetBlock(p.col, p.row, p.fraction));

        // Spawn active block
        this.spawnActiveBlock(step.spawn);
        this.updateGhost();

        this.updateNavButton();
    }

    spawnPresetBlock(col, row, fraction) {
        const tex = this.getBlockTexture(fraction);
        const px = this.gridMgr.colToPixel(col) + this.CELL / 2;
        const py = this.gridMgr.rowToPixel(row) + this.CELL / 2;
        const sprite = this.add.image(px, py, tex).setDepth(5);
        sprite.setScale(this.blockScale);
        const blockFont = Math.max(10, Math.floor(this.CELL * 0.30));
        const label = this.add.text(px, py, fraction.toString(), {
            fontFamily: '"Outfit", sans-serif', fontSize: blockFont + 'px', color: '#ffffff',
            fontStyle: 'bold', stroke: '#000000', strokeThickness: Math.max(2, Math.floor(blockFont * 0.25))
        }).setOrigin(0.5).setDepth(8);
        const block = { sprite, label, fraction, col, row, pie: null };
        this.drawPieOnBlock(block);
        this.gridMgr.placeBlock(col, row, block);
        this.lockedBlocks.push(block);
    }

    spawnActiveBlock(fraction) {
        const col = Math.floor(this.COLS / 2);
        const row = 0;
        const tex = this.getBlockTexture(fraction);
        const px = this.gridMgr.colToPixel(col) + this.CELL / 2;
        const py = this.gridMgr.rowToPixel(row) + this.CELL / 2;
        const sprite = this.add.image(px, py, tex).setDepth(5);
        sprite.setScale(this.blockScale);
        const blockFont = Math.max(10, Math.floor(this.CELL * 0.30));
        const label = this.add.text(px, py, fraction.toString(), {
            fontFamily: '"Outfit", sans-serif', fontSize: blockFont + 'px', color: '#ffffff',
            fontStyle: 'bold', stroke: '#000000', strokeThickness: Math.max(2, Math.floor(blockFont * 0.25))
        }).setOrigin(0.5).setDepth(8);
        this.activeBlock = { sprite, label, fraction, col, row, pie: null };
        this.drawPieOnBlock(this.activeBlock);
    }

    getBlockTexture(fraction) {
        const textures = ['block_red', 'block_blue', 'block_green', 'block_orange', 'block_purple', 'block_cyan', 'block_pink', 'block_yellow'];
        return textures[fraction.denominator % textures.length];
    }

    drawPieOnBlock(block) {
        if (block.pie) block.pie.destroy();
        const g = this.add.graphics().setDepth(6);
        const cx = block.sprite.x, cy = block.sprite.y, r = this.CELL * 0.32;
        const val = block.fraction.toDecimal();
        g.fillStyle(0xffffff, 0.2);
        g.fillCircle(cx, cy, r);
        g.fillStyle(0xff6600, 0.7);
        g.slice(cx, cy, r, Phaser.Math.DegToRad(-90), Phaser.Math.DegToRad(-90 + 360 * val), false);
        g.fillPath();
        block.pie = g;
    }

    // ─── INPUT ───
    moveBlock(dir) {
        if (!this.activeBlock || this.stepComplete) return;
        const newCol = this.activeBlock.col + dir;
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

    softDrop() {
        if (!this.activeBlock || this.stepComplete) return;
        while (this.gridMgr.canMoveTo(this.activeBlock.col, this.activeBlock.row + 1)) {
            this.activeBlock.row++;
            const py = this.gridMgr.rowToPixel(this.activeBlock.row) + this.CELL / 2;
            this.activeBlock.sprite.y = py;
            this.activeBlock.label.y = py;
            if (this.activeBlock.pie) { this.activeBlock.pie.destroy(); this.drawPieOnBlock(this.activeBlock); }
            this.sound.play('sfx_move', { volume: 0.15 });
        }
        this.lockBlock();
    }

    lockBlock() {
        if (!this.activeBlock) return;
        const { col, row, sprite, label, fraction, pie } = this.activeBlock;
        sprite.x = this.gridMgr.colToPixel(col) + this.CELL / 2;
        sprite.y = this.gridMgr.rowToPixel(row) + this.CELL / 2;
        label.x = sprite.x; label.y = sprite.y;

        this.tweens.add({ targets: sprite, scaleX: this.blockScale * 1.12, scaleY: this.blockScale * 1.12, duration: 80, yoyo: true, ease: 'Quad.easeOut' });
        this.sound.play('sfx_drop', { volume: 1.0 });

        const blockRef = { sprite, label, fraction, col, row, pie };
        this.gridMgr.placeBlock(col, row, blockRef);
        this.lockedBlocks.push(blockRef);

        if (this.ghostBlock) { this.ghostBlock.destroy(); this.ghostBlock = null; }
        this.activeBlock = null;

        this.checkMergeTutorial(col, row);
    }

    // ─── MERGE (simplified for tutorial) ───
    checkMergeTutorial(col, topRow) {
        let sum = new Fraction(0, 1);
        let blocksToClear = [];
        let hasOverflow = false;

        for (let r = topRow; r < this.ROWS; r++) {
            const block = this.gridMgr.getBlock(col, r);
            if (!block) break;
            sum = sum.add(block.fraction);
            blocksToClear.push(block);

            if (sum.isInteger()) {
                // SUCCESS clear
                blocksToClear.forEach(b => {
                    this.clearBlock(b);
                    this.gridMgr.removeBlock(col, b.row);
                });
                this.mergeEffect(col, topRow, true);
                this.sound.play('sfx_clear', { volume: 0.6 });
                this.showFeedback('CLEAR! The stack added up to exactly 1.', '#66ff66');
                this.stepComplete = true;
                this.updateNavButton();
                return;
            } else if (sum.isGreaterThan(1)) {
                hasOverflow = true;
                break;
            }
        }

        if (hasOverflow) {
            this.cameras.main.shake(50, 0.003);
            this.sound.play('sfx_error', { volume: 0.3 });
            this.showFeedback('OVERFLOW! The sum is more than 1. Blocks stay stuck.', '#ff4444');
            this.stepComplete = true;
            this.updateNavButton();
        } else {
            // Dropped but no clear yet — check if target col matched
            if (col !== this.steps[this.stepIndex].targetCol) {
                this.showFeedback('Try dropping on the highlighted column!', '#ffaa00');
                this.time.delayedCall(800, () => {
                    // Reset for retry
                    this.startStep(this.stepIndex);
                });
            } else {
                // Dropped on correct column but no clear — shouldn't happen with designed presets
                this.stepComplete = true;
                this.updateNavButton();
            }
        }
    }

    mergeEffect(col, topRow, isClear) {
        const cx = this.gridMgr.colToPixel(col) + this.CELL / 2;
        const cy = this.gridMgr.rowToPixel(topRow) + this.CELL / 2;

        if (isClear) {
            // Particle burst (subtle, like gameplay)
            const particles = this.add.particles(cx, cy, 'particle', {
                speed: { min: 60, max: 150 },
                scale: { start: 0.8, end: 0 },
                lifespan: 500,
                quantity: 8,
                tint: [0xff6600, 0xffcc00]
            }).setDepth(10);
            this.time.delayedCall(550, () => particles.destroy());
        }
    }

    showFeedback(text, color = '#66ff66') {
        this.feedbackText.setText(text).setColor(color);
        if (this.isPortrait && this.feedbackText) {
            const base = 16;
            const small = 13;
            this.feedbackText.setFontSize((text && text.length > 46) ? small : base);
        }
        this.tweens.add({ targets: this.feedbackText, alpha: 1, duration: 200 });
        if (text) {
            this.time.delayedCall(2500, () => {
                this.tweens.add({ targets: this.feedbackText, alpha: 0, duration: 400 });
            });
        }
    }

    // ─── GHOST ───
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

        // Calculate projected sum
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

    // ─── NAV BUTTON ───
    createNavButton(w, h) {
        const gridBorderBottom = this.gridOffsetY + this.ROWS * this.CELL + 2;
        let navY = this.isPortrait ? gridBorderBottom + 118 : h - 55;
        if (this.isPortrait) {
            const maxY = h - (this.safeBot || 100) - 22;
            if (navY > maxY) navY = maxY;
        }
        const btnW = this.isPortrait ? Math.min(200, w * 0.55) : 160;
        const btnH = this.isPortrait ? 50 : 44;
        this.navBtn = this.add.container(w / 2, navY).setDepth(20).setAlpha(0);

        const bg = this.add.graphics();
        bg.fillStyle(0x1a1a3e, 0.9);
        bg.lineStyle(2, 0xff6600, 0.6);
        bg.fillRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 10);
        bg.strokeRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 10);
        this.navBtn.add(bg);

        this.navBtnText = this.add.text(0, 0, 'CONTINUE', {
            fontFamily: '"Outfit", sans-serif', fontSize: this.isPortrait ? '18px' : '16px', fontStyle: 'bold', color: '#ff6600'
        }).setOrigin(0.5);
        this.navBtn.add(this.navBtnText);

        const hit = this.add.rectangle(0, 0, btnW, btnH, 0x000000, 0).setInteractive({ useHandCursor: true });
        hit.on('pointerover', () => { this.navBtnText.setColor('#ffffff'); });
        hit.on('pointerout', () => { this.navBtnText.setColor('#ff6600'); });
        hit.on('pointerdown', () => this.onNavClick());
        this.navBtn.add(hit);
    }

    onResize(gameSize) {
        const newPortrait = gameSize.height > gameSize.width;
        if (newPortrait !== this.isPortrait) {
            this.scale.off('resize', this.onResize, this);
            this.scene.restart();
        }
    }

    updateNavButton() {
        if (this.stepComplete) {
            this.navBtnText.setText(this.stepIndex < this.steps.length - 1 ? 'CONTINUE' : 'START GAME');
            this.navBtn.setAlpha(1);
        } else {
            this.navBtn.setAlpha(0);
        }
    }

    onNavClick() {
        if (this.stepIndex < this.steps.length - 1) {
            this.startStep(this.stepIndex + 1);
        } else {
            this.startGame();
        }
    }

    // ─── UTILS ───
    clearBlock(block) {
        if (block.sprite) block.sprite.destroy();
        if (block.label) block.label.destroy();
        if (block.pie) block.pie.destroy();
        this.lockedBlocks = this.lockedBlocks.filter(b => b !== block);
    }

    quitToMenu() {
        this.cameras.main.fadeOut(300);
        this.time.delayedCall(350, () => this.scene.start('MainMenu'));
    }

    startGame() {
        this.cameras.main.fadeOut(400);
        this.time.delayedCall(450, () => this.scene.start('Game'));
    }

    setupGestures() {
        this.input.on('pointerdown', (pointer) => {
            this.gestureStartX = pointer.x;
            this.gestureStartY = pointer.y;
            this.gestureStartTime = performance.now();
        });

        this.input.on('pointerup', (pointer) => {
            const dx = pointer.x - this.gestureStartX;
            const dy = pointer.y - this.gestureStartY;
            const dt = performance.now() - this.gestureStartTime;

            // Tap (short press, minimal movement)
            if (Math.abs(dx) < 15 && Math.abs(dy) < 15 && dt < 250) {
                if (pointer.x < this.scale.width / 2) this.moveBlock(-1);
                else this.moveBlock(1);
                return;
            }

            // Swipe horizontal
            if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 30) {
                this.moveBlock(dx < 0 ? -1 : 1);
            }
            // Swipe down
            else if (dy > 30) {
                this.softDrop();
            }
        });
    }
}
