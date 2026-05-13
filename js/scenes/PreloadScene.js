/**
 * PreloadScene — Displays loading progress and generates assets procedurally.
 * Since we use no external assets, this scene creates generated textures.
 */
class PreloadScene extends Phaser.Scene {
    constructor() {
        super({ key: 'Preload' });
    }

    preload() {
        // Create loading bar
        const { width, height } = this.scale;
        const barWidth = 320;
        const barHeight = 30;
        const barX = (width - barWidth) / 2;
        const barY = height / 2;

        // Background bar
        const bgBar = this.add.graphics();
        bgBar.fillStyle(0x1a1a2e, 1);
        bgBar.fillRoundedRect(barX, barY, barWidth, barHeight, 8);

        // Progress bar
        const progressBar = this.add.graphics();

        // Loading text
        const loadingText = this.add.text(width / 2, barY - 40, 'LOADING...', {
            fontFamily: '"Outfit", sans-serif',
            fontSize: '20px',
            color: '#e0e0ff',
            letterSpacing: 4
        }).setOrigin(0.5);

        // Simulate loading progress
        this.load.on('progress', (value) => {
            progressBar.clear();
            progressBar.fillStyle(0xff6600, 1);
            progressBar.fillRoundedRect(barX + 4, barY + 4, (barWidth - 8) * value, barHeight - 8, 5);
        });

        this.load.on('complete', () => {
            progressBar.destroy();
            bgBar.destroy();
            loadingText.destroy();
        });

        // Load Audio
        this.load.audio('sfx_clear', 'assets/audio/Clear.mp3');
        this.load.audio('sfx_drop', 'assets/audio/Drop.mp3');
        this.load.audio('sfx_error', 'assets/audio/Error.mp3');
        this.load.audio('sfx_move', 'assets/audio/Move.mp3');
        this.load.audio('bgm', 'assets/audio/bgm.mp3');
        this.load.audio('sfx_gameover', 'assets/audio/gameover.mp3');
        this.load.audio('sfx_levelup', 'assets/audio/levelup.mp3');

        // Load a tiny transparent pixel just to trigger the loader
        // We generate all textures procedurally
        this.load.image('pixel', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPj/HwADBwIAMCbHYQAAAABJRU5ErkJggg==');
    }

    create() {
        // Generate block textures procedurally
        this.generateBlockTextures();

        // Generate particle texture
        this.generateParticleTexture();

        // Transition to Main Menu
        this.cameras.main.fadeOut(300);
        this.time.delayedCall(350, () => {
            this.scene.start('MainMenu');
        });
    }

    generateBlockTextures() {
        const size = 65;
        const colors = [
            { name: 'block_red', fill: 0xff4444, stroke: 0xff6666 },
            { name: 'block_blue', fill: 0x4488ff, stroke: 0x66aaff },
            { name: 'block_green', fill: 0x44cc66, stroke: 0x66ee88 },
            { name: 'block_orange', fill: 0xff8844, stroke: 0xffaa66 },
            { name: 'block_purple', fill: 0xaa44ff, stroke: 0xcc66ff },
            { name: 'block_cyan', fill: 0x44cccc, stroke: 0x66eeee },
            { name: 'block_pink', fill: 0xff44aa, stroke: 0xff66cc },
            { name: 'block_yellow', fill: 0xeecc44, stroke: 0xffee66 }
        ];

        colors.forEach(({ name, fill, stroke }) => {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            // Shadow
            g.fillStyle(0x000000, 0.3);
            g.fillRoundedRect(3, 3, size - 3, size - 3, 6);
            // Main body
            g.fillStyle(fill, 1);
            g.fillRoundedRect(0, 0, size - 3, size - 3, 6);
            // Inner highlight
            g.fillStyle(stroke, 0.4);
            g.fillRoundedRect(3, 3, size - 9, size - 9, 4);
            // Top shine
            g.fillStyle(0xffffff, 0.12);
            g.fillRoundedRect(4, 4, size - 11, (size - 11) / 2, 4);

            g.generateTexture(name, size, size);
            g.destroy();
        });

        // Ghost/preview block
        const ghost = this.make.graphics({ x: 0, y: 0, add: false });
        ghost.fillStyle(0xffffff, 0.08);
        ghost.lineStyle(2, 0xffffff, 0.25);
        ghost.fillRoundedRect(2, 2, size - 6, size - 6, 6);
        ghost.strokeRoundedRect(2, 2, size - 6, size - 6, 6);
        ghost.generateTexture('block_ghost', size, size);
        ghost.destroy();
    }

    generateParticleTexture() {
        const g = this.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(0xffffff, 1);
        g.fillCircle(4, 4, 4);
        g.generateTexture('particle', 8, 8);
        g.destroy();

        // Diamond particle (star alternative)
        const star = this.make.graphics({ x: 0, y: 0, add: false });
        star.fillStyle(0xffffff, 1);
        star.fillPoints([
            { x: 6, y: 0 },
            { x: 12, y: 6 },
            { x: 6, y: 12 },
            { x: 0, y: 6 }
        ], true);
        star.generateTexture('star_particle', 12, 12);
        star.destroy();
    }
}
