/**
 * BootScene — Initializes core services, registry defaults, and transitions to Preload.
 */
class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'Boot' });
    }

    init() {
        // Set up game registry defaults
        this.registry.set('score', 0);
        this.registry.set('level', 1);
        this.registry.set('lines', 0);
        this.registry.set('gameOver', false);
        this.registry.set('musicVolume', 0.5);
        this.registry.set('sfxVolume', 0.7);
        this.registry.set('muted', true); // Start muted per spec
    }

    preload() {
        // Nothing to preload in Boot — assets loaded in PreloadScene
    }

    create() {
        // Quick fade in
        this.cameras.main.setBackgroundColor('#0a0a1a');
        this.cameras.main.fadeIn(300);

        // Transition to Preload after a brief moment
        this.time.delayedCall(400, () => {
            this.scene.start('Preload');
        });
    }
}
