import Phaser from 'phaser';

export class PreloadScene extends Phaser.Scene {
    constructor() {
        super({ key: 'PreloadScene' });
    }

    preload(): void {
        this.load.image('bg-battle',       '/bg-battle.png');
        this.load.image('enemy-slime',    '/enemy-slime.png');
        this.load.image('enemy-snake',    '/enemy-snake.png');
        this.load.image('enemy-golem',    '/enemy-golem.png');
        this.load.image('enemy-vampire',  '/enemy-vampire.png');
        this.load.image('enemy-dragon',   '/enemy-dragon.png');

        this.load.image('icon-fire',    '/icon-fire.png');
        this.load.image('icon-water',   '/icon-water.png');
        this.load.image('icon-thunder', '/icon-thunder.png');
        this.load.image('icon-poison',  '/icon-poison.png');
        this.load.image('icon-heal',    '/icon-heal.png');

        this.load.image('reaction-explosion', '/reaction-explosion.png');
        this.load.image('reaction-shock',     '/reaction-shock.png');
        this.load.image('reaction-steam',     '/reaction-steam.png');
        this.load.image('reaction-spread',    '/reaction-spread.png');
    }

    create(): void {
        this.scene.start('TitleScene');
    }
}
