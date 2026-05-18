import Phaser from 'phaser';
import { SoundEffects } from '../game/SoundEffects';

const LS_KEY = 'bagchain_highStage';
const LS_CLEAR_KEY = 'bagchain_clearCount';

export class GameOverScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameOverScene' });
    }

    create(data: { win?: boolean; stage?: number; bagIds?: string[]; playerHp?: number; playerMaxHp?: number }): void {
        const wam = this.sound as Phaser.Sound.WebAudioSoundManager;
        const sfx = wam.context ? new SoundEffects(wam.context) : null;

        const W = 480, H = 640;
        this.add.rectangle(0, 0, W, H, 0x1a1a2e).setOrigin(0, 0);

        if (data.win) {
            sfx?.victory();
            this.createClearScreen(data, W, H);
        } else {
            sfx?.gameOver();
            this.createGameOverScreen(data.stage ?? 1, W, H);
        }
    }

    // ──────────────────────────────────────────────
    // CLEAR！画面（メインゲーム制覇）
    // ──────────────────────────────────────────────
    private createClearScreen(
        data: { stage?: number; bagIds?: string[]; playerHp?: number; playerMaxHp?: number },
        W: number, _H: number
    ): void {
        // クリア回数を更新
        const prevClear = parseInt(localStorage.getItem(LS_CLEAR_KEY) ?? '0', 10);
        const clearCount = prevClear + 1;
        localStorage.setItem(LS_CLEAR_KEY, String(clearCount));

        // ハイステージ記録にステージ5を保存（以降のGAME OVERで新記録が正しく判定されるように）
        const prevStage = parseInt(localStorage.getItem(LS_KEY) ?? '0', 10);
        const clearedStage = data.stage ?? 5;
        if (clearedStage > prevStage) localStorage.setItem(LS_KEY, String(clearedStage));

        this.add.text(W / 2, 130, 'CLEAR！', {
            fontSize: '64px', color: '#ffdd00', fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5);

        const clearLabel = clearCount === 1 ? '初クリア達成！おめでとう！' : `${clearCount}回目のクリア！おめでとう！`;
        this.add.text(W / 2, 215, clearLabel, {
            fontSize: '20px', color: '#ffffff', fontFamily: 'monospace', fontStyle: 'bold', align: 'center',
        }).setOrigin(0.5);

        this.add.text(W / 2, 255, '全ステージ制覇！', {
            fontSize: '15px', color: '#aaaaaa', fontFamily: 'monospace', align: 'center',
        }).setOrigin(0.5);

        this.add.text(W / 2, 290, `残りHP: ${data.playerHp ?? '?'} / ${data.playerMaxHp ?? '?'}`, {
            fontSize: '15px', color: '#44ff88', fontFamily: 'monospace',
        }).setOrigin(0.5);

        // エンドレスへ挑戦ボタン
        const endlessBtn = this.add.text(W / 2, 360, '⚡ エンドレスへ挑戦（STAGE 6〜）', {
            fontSize: '16px', color: '#ffdd00', backgroundColor: '#332200',
            padding: { x: 18, y: 10 }, fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        endlessBtn.on('pointerover', () => endlessBtn.setBackgroundColor('#443300'));
        endlessBtn.on('pointerout', () => endlessBtn.setBackgroundColor('#332200'));
        endlessBtn.on('pointerdown', () => {
            this.scene.start('BattleScene', {
                stage: 6,
                playerHp: data.playerHp ?? 30,
                playerMaxHp: data.playerMaxHp ?? 30,
                bagIds: data.bagIds ?? [],
            });
        });

        // タイトルへ戻るボタン
        const titleBtn = this.add.text(W / 2, 430, 'タイトルへ戻る', {
            fontSize: '16px', color: '#aaaaaa', backgroundColor: '#222233',
            padding: { x: 18, y: 10 }, fontFamily: 'monospace',
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        titleBtn.on('pointerover', () => titleBtn.setBackgroundColor('#333344'));
        titleBtn.on('pointerout', () => titleBtn.setBackgroundColor('#222233'));
        titleBtn.on('pointerdown', () => this.scene.start('TitleScene'));
    }

    // ──────────────────────────────────────────────
    // GAME OVER 画面（最高ステージ表示）
    // ──────────────────────────────────────────────
    private createGameOverScreen(stage: number, W: number, _H: number): void {
        // ハイスコア更新
        const prev = parseInt(localStorage.getItem(LS_KEY) ?? '0', 10);
        const isNewBest = stage > prev;
        if (isNewBest) localStorage.setItem(LS_KEY, String(stage));
        const best = isNewBest ? stage : prev;

        this.add.text(W / 2, 160, 'GAME OVER', {
            fontSize: '48px', color: '#ff4444', fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5);

        // 到達ステージ
        const stageLabel = stage <= 5 ? `STAGE ${stage}` : `EX STAGE ${stage - 5}`;
        this.add.text(W / 2, 255, `${stageLabel} まで到達！`, {
            fontSize: '22px', color: '#ffffff', fontFamily: 'monospace',
        }).setOrigin(0.5);

        // 最高記録
        const bestLabel = best <= 5 ? `STAGE ${best}` : `EX STAGE ${best - 5}`;
        const bestColor = isNewBest ? '#ffdd00' : '#888888';
        const bestText = isNewBest ? `★ 新記録！ ${bestLabel}` : `最高記録: ${bestLabel}`;
        this.add.text(W / 2, 305, bestText, {
            fontSize: '17px', color: bestColor, fontFamily: 'monospace',
        }).setOrigin(0.5);

        // もう一度ボタン
        const retryBtn = this.add.text(W / 2, 390, 'もう一度', {
            fontSize: '20px', color: '#1a1a2e', backgroundColor: '#ffffff',
            padding: { x: 24, y: 10 }, fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        retryBtn.on('pointerover', () => retryBtn.setColor('#444444'));
        retryBtn.on('pointerout', () => retryBtn.setColor('#1a1a2e'));
        retryBtn.on('pointerdown', () => this.scene.start('BattleScene', { stage: 1 }));

        // タイトルへ戻るボタン
        const titleBtn = this.add.text(W / 2, 460, 'タイトルへ戻る', {
            fontSize: '16px', color: '#aaaaaa', backgroundColor: '#222233',
            padding: { x: 18, y: 10 }, fontFamily: 'monospace',
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        titleBtn.on('pointerover', () => titleBtn.setBackgroundColor('#333344'));
        titleBtn.on('pointerout', () => titleBtn.setBackgroundColor('#222233'));
        titleBtn.on('pointerdown', () => this.scene.start('TitleScene'));
    }
}
