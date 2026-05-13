/**
 * main.js — Phaser 3 game configuration and initialization for Fraction Frenzy.
 */
const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#0a0a1a',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER
    },
    scene: [BootScene, PreloadScene, MainMenuScene, TutorialScene, GameScene],
    render: {
        pixelArt: false,
        antialias: true,
        roundPixels: true
    },
    fps: {
        target: 60,
        forceSetTimeOut: false
    }
};

// Create the game instance
const game = new Phaser.Game(config);
