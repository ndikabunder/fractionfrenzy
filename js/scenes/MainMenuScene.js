/**
 * MainMenuScene — Main menu with Play, High Scores, and Settings options.
 * Features animated background and polished UI.
 */
class MainMenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MainMenu' });
    }

    create() {
        const { width, height } = this.scale;
        this.isPortrait = height > width;
        this.cameras.main.setBackgroundColor('#0a0a1a');
        this.cameras.main.fadeIn(500);

        // Animated gradient background
        this.createBackground(width, height);

        // Floating fraction particles
        this.createFloatingFractions(width, height);

        // Title
        this.createTitle(width, height);

        this.footerY = height - (this.isPortrait ? 92 : 38);

        // Menu buttons
        this.createMenuButtons(width, height);

        // Footer (raised for mobile safe-area)
        this.add.text(width / 2, this.footerY, 'Merge fractions. Score big. Don\'t stack out!', {
            fontFamily: '"Outfit", sans-serif',
            fontSize: this.isPortrait ? '16px' : '13px',
            color: '#666688'
        }).setOrigin(0.5);

        // High scores display
        this.createHighScoresPanel(width, height);

        // Keyboard shortcuts
        this.input.keyboard.on('keydown-ENTER', () => this.startGame());
        this.input.keyboard.on('keydown-SPACE', () => this.startGame());
        this.input.keyboard.on('keydown-H', () => this.toggleHighScores());

        // Play BGM
        if (!this.sound.get('bgm')) {
            const bgm = this.sound.add('bgm', { loop: true, volume: 0.3 });
            bgm.play();
        } else if (!this.sound.get('bgm').isPlaying) {
            this.sound.play('bgm', { loop: true, volume: 0.3 });
        }

        // Restart scene on orientation change (menus only)
        this.scale.on('resize', this.onResize, this);
    }

    onResize(gameSize) {
        const newPortrait = gameSize.height > gameSize.width;
        if (newPortrait !== this.isPortrait) {
            this.scale.off('resize', this.onResize, this);
            this.scene.restart();
        }
    }

    createBackground(width, height) {
        // Dark gradient background with animated elements
        const bg = this.add.graphics();
        bg.fillGradientStyle(0x0a0a2e, 0x0a0a2e, 0x1a0a3e, 0x1a0a3e, 1);
        bg.fillRect(0, 0, width, height);

        // Grid lines (subtle)
        const gridGraphics = this.add.graphics();
        gridGraphics.lineStyle(1, 0x222244, 0.15);
        for (let x = 0; x < width; x += 40) {
            gridGraphics.moveTo(x, 0);
            gridGraphics.lineTo(x, height);
        }
        for (let y = 0; y < height; y += 40) {
            gridGraphics.moveTo(0, y);
            gridGraphics.lineTo(width, y);
        }
        gridGraphics.strokePath();

        // Animated glow orbs
        for (let i = 0; i < 3; i++) {
            const orb = this.add.circle(
                Phaser.Math.Between(100, width - 100),
                Phaser.Math.Between(100, height - 100),
                Phaser.Math.Between(60, 120),
                0xff6600, 0.03
            );
            this.tweens.add({
                targets: orb,
                x: orb.x + Phaser.Math.Between(-80, 80),
                y: orb.y + Phaser.Math.Between(-80, 80),
                alpha: { from: 0.02, to: 0.06 },
                duration: Phaser.Math.Between(3000, 6000),
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        }
    }

    createFloatingFractions(width, height) {
        const fractions = ['1/2', '3/4', '1/3', '2/3', '1/4', '5/8', '7/12'];
        // Keep floating fractions away from central UI (title + buttons)
        const uiTop = this.isPortrait ? height * 0.20 : Math.max(100, height * 0.18);
        const uiBottom = this.isPortrait ? height * 0.38 + 64 : height * 0.48 + 52;
        for (let i = 0; i < 8; i++) {
            const frac = fractions[i % fractions.length];
            // Spawn either above title or below buttons to avoid overlap
            const spawnAbove = Phaser.Math.Between(0, 1) === 0;
            const spawnY = spawnAbove
                ? Phaser.Math.Between(40, Math.max(40, uiTop - 50))
                : Phaser.Math.Between(uiBottom + 40, height - 60);
            const text = this.add.text(
                Phaser.Math.Between(30, width - 30),
                spawnY,
                frac,
                {
                    fontFamily: '"Outfit", sans-serif',
                    fontSize: Phaser.Math.Between(14, 24) + 'px',
                    color: '#ff6600',
                    alpha: 0.1
                }
            ).setOrigin(0.5).setAlpha(Phaser.Math.FloatBetween(0.05, 0.15));

            this.tweens.add({
                targets: text,
                y: text.y - Phaser.Math.Between(20, 60),
                alpha: { from: text.alpha, to: text.alpha * 2 },
                duration: Phaser.Math.Between(4000, 8000),
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        }
    }

    createTitle(width, height) {
        const titleY = this.isPortrait ? Math.max(150, height * 0.27) : Math.max(100, height * 0.18);
        const titleSize = this.isPortrait ? Math.min(72, Math.max(48, width / 6)) : '56px';
        const subtitleSize = this.isPortrait ? Math.min(18, Math.max(14, width / 24)) : '14px';

        // Glow behind title
        const glow = this.add.text(width / 2, titleY, 'FRACTION\nFRENZY', {
            fontFamily: '"Outfit", sans-serif',
            fontSize: titleSize,
            fontStyle: 'bold',
            color: '#ff6600',
            align: 'center',
            lineSpacing: 5,
            shadow: {
                offsetX: 0, offsetY: 0,
                color: '#ff6600',
                blur: 30,
                fill: true
            }
        }).setOrigin(0.5).setAlpha(0.4);

        // Main title
        const title = this.add.text(width / 2, titleY, 'FRACTION\nFRENZY', {
            fontFamily: '"Outfit", sans-serif',
            fontSize: titleSize,
            fontStyle: 'bold',
            color: '#ffffff',
            align: 'center',
            lineSpacing: 5,
            shadow: {
                offsetX: 0, offsetY: 2,
                color: '#ff6600',
                blur: 10,
                fill: false,
                stroke: true
            }
        }).setOrigin(0.5);

        // Pulsing glow
        this.tweens.add({
            targets: glow,
            alpha: { from: 0.3, to: 0.6 },
            scaleX: { from: 1, to: 1.02 },
            scaleY: { from: 1, to: 1.02 },
            duration: 2000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // Subtitle
        const subtitle = this.add.text(width / 2, titleY + (this.isPortrait ? 85 : 70), '— PUZZLE GAME —', {
            fontFamily: '"Outfit", sans-serif',
            fontSize: subtitleSize,
            color: '#8888aa',
            letterSpacing: 8
        }).setOrigin(0.5);

        this.titleBottomY = subtitle.y + subtitle.height / 2;
    }

    createMenuButtons(width, height) {
        const spacing = this.isPortrait ? Math.max(62, height * 0.072) : 52;
        const groupH = spacing;
        const pad = this.isPortrait ? 28 : 24;
        const top = (this.titleBottomY || (this.isPortrait ? height * 0.32 : 170)) + pad;
        const bottom = (this.footerY || (height - 38)) - pad;
        const midY = Math.max(top + groupH / 2, Math.min(bottom - groupH / 2, (top + bottom) / 2));
        const startY = midY - groupH / 2;
        const buttons = [
            { text: '▶  PLAY', action: () => this.startGame(), id: 'btn-play' },
            { text: '🏆  HIGH SCORES', action: () => this.toggleHighScores(), id: 'btn-scores' }
        ];

        buttons.forEach((btn, i) => {
            const y = startY + i * spacing;
            this.createButton(width / 2, y, btn.text, btn.action, btn.id);
        });
    }

    createButton(x, y, text, callback, id) {
        const btnWidth = this.isPortrait
            ? Math.min(this.scale.width - 48, Math.max(220, this.scale.width * 0.65))
            : 240;
        const btnHeight = this.isPortrait ? 56 : 45;

        // Button background
        const bg = this.add.graphics();
        bg.fillStyle(0x1a1a3e, 0.8);
        bg.lineStyle(1, 0xff6600, 0.4);
        bg.fillRoundedRect(x - btnWidth / 2, y - btnHeight / 2, btnWidth, btnHeight, 8);
        bg.strokeRoundedRect(x - btnWidth / 2, y - btnHeight / 2, btnWidth, btnHeight, 8);

        // Hover highlight (hidden initially)
        const hoverBg = this.add.graphics();
        hoverBg.fillStyle(0xff6600, 0.15);
        hoverBg.fillRoundedRect(x - btnWidth / 2, y - btnHeight / 2, btnWidth, btnHeight, 8);
        hoverBg.setAlpha(0);

        // Button text
        const btnText = this.add.text(x, y, text, {
            fontFamily: '"Outfit", sans-serif',
            fontSize: '18px',
            color: '#e0e0ff'
        }).setOrigin(0.5);

        // Interactive zone
        const hitArea = this.add.rectangle(x, y, btnWidth, btnHeight).setInteractive({ useHandCursor: true });
        hitArea.setAlpha(0.001); // Nearly invisible but interactive

        hitArea.on('pointerover', () => {
            this.tweens.add({ targets: hoverBg, alpha: 1, duration: 150 });
            btnText.setColor('#ffffff');
        });

        hitArea.on('pointerout', () => {
            this.tweens.add({ targets: hoverBg, alpha: 0, duration: 150 });
            btnText.setColor('#e0e0ff');
        });

        hitArea.on('pointerdown', () => {
            this.tweens.add({ targets: hoverBg, alpha: 0.6, duration: 80, yoyo: true });
            this.tweens.add({
                targets: btnText,
                scaleX: 0.92, scaleY: 0.92,
                duration: 80,
                yoyo: true,
                onComplete: callback
            });
        });
    }

    createHighScoresPanel(width, height) {
        const panelW = this.isPortrait ? Math.min(360, width * 0.88) : 320;
        const panelH = this.isPortrait ? Math.min(400, height * 0.6) : 280;
        this.highScorePanel = this.add.container(width / 2, height / 2);
        this.highScorePanel.setAlpha(0);
        this.highScorePanel.setVisible(false);

        // Panel background
        const panelBg = this.add.graphics();
        panelBg.fillStyle(0x0a0a2e, 0.95);
        panelBg.lineStyle(2, 0xff6600, 0.6);
        panelBg.fillRoundedRect(-panelW / 2, -panelH / 2, panelW, panelH, 12);
        panelBg.strokeRoundedRect(-panelW / 2, -panelH / 2, panelW, panelH, 12);
        this.highScorePanel.add(panelBg);

        // Title
        const panelTitle = this.add.text(0, -panelH / 2 + 28, '🏆 HIGH SCORES', {
            fontFamily: '"Outfit", sans-serif',
            fontSize: this.isPortrait ? '26px' : '22px',
            fontStyle: 'bold',
            color: '#ff6600'
        }).setOrigin(0.5);
        this.highScorePanel.add(panelTitle);

        // Load scores
        const lm = new LevelManager();
        const scores = lm.highScores;

        if (scores.length === 0) {
            const noScores = this.add.text(0, 0, 'No scores yet!\nPlay a game to set records.', {
                fontFamily: '"Outfit", sans-serif',
                fontSize: this.isPortrait ? '18px' : '15px',
                color: '#8888aa',
                align: 'center'
            }).setOrigin(0.5);
            this.highScorePanel.add(noScores);
        } else {
            scores.forEach((entry, i) => {
                const scoreText = this.add.text(0, -panelH / 2 + 68 + i * (this.isPortrait ? 48 : 40), `${i + 1}. ${entry.name}  —  ${entry.score}`, {
                    fontFamily: '"Outfit", sans-serif',
                    fontSize: this.isPortrait ? '18px' : '16px',
                    color: i === 0 ? '#ffcc00' : '#ccccdd'
                }).setOrigin(0.5);
                this.highScorePanel.add(scoreText);
            });
        }

        // Close button
        const closeText = this.add.text(0, panelH / 2 - 28, '[ CLOSE ]', {
            fontFamily: '"Outfit", sans-serif',
            fontSize: this.isPortrait ? '16px' : '14px',
            color: '#ff6600'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        closeText.on('pointerdown', () => this.toggleHighScores());
        this.highScorePanel.add(closeText);

        this.highScoreVisible = false;
    }

    toggleHighScores() {
        this.highScoreVisible = !this.highScoreVisible;
        if (this.highScoreVisible) {
            this.highScorePanel.setVisible(true);
            this.tweens.add({ targets: this.highScorePanel, alpha: 1, duration: 200 });
        } else {
            this.tweens.add({
                targets: this.highScorePanel,
                alpha: 0,
                duration: 200,
                onComplete: () => this.highScorePanel.setVisible(false)
            });
        }
    }

    startGame() {
        this.cameras.main.fadeOut(400);
        this.time.delayedCall(450, () => {
            this.scene.start('Tutorial');
        });
    }
}
