import Phaser from 'phaser';
import { PreloadScene } from './scenes/PreloadScene';
import { TitleScene } from './scenes/TitleScene';
import { BattleScene } from './scenes/BattleScene';
import { RewardScene } from './scenes/RewardScene';
import { GameOverScene } from './scenes/GameOverScene';

new Phaser.Game({
    type: Phaser.AUTO,
    width: 480,
    height: 640,
    backgroundColor: '#1a1a2e',
    scene: [PreloadScene, TitleScene, BattleScene, RewardScene, GameOverScene],
    parent: 'app',
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
    },
});
