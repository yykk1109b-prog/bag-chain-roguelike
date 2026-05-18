import Phaser from 'phaser';

const LS_KEY = 'bagchain_highStage';
const LS_CLEAR_KEY = 'bagchain_clearCount';
const MAIN_STAGES = 5;

export class TitleScene extends Phaser.Scene {
    constructor() {
        super({ key: 'TitleScene' });
    }

    create(): void {
        const W = 480, H = 640;
        this.add.rectangle(0, 0, W, H, 0x1a1a2e).setOrigin(0, 0);

        this.add.text(W / 2, 110, 'ChainBag', {
            fontSize: '52px', color: '#ffffff', fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5);

        this.add.text(W / 2, 174, '属性連鎖ローグライク', {
            fontSize: '18px', color: '#aaaaaa', fontFamily: 'monospace',
        }).setOrigin(0.5);

        // ── 記録表示 ──────────────────────────────
        const highStage = parseInt(localStorage.getItem(LS_KEY) ?? '0', 10);
        const clearCount = parseInt(localStorage.getItem(LS_CLEAR_KEY) ?? '0', 10);

        this.add.rectangle(W / 2, 203, W - 60, 1, 0x334466).setOrigin(0.5, 0);

        if (highStage === 0 && clearCount === 0) {
            this.add.text(W / 2, 215, 'まだ記録がありません — 冒険を始めよう！', {
                fontSize: '12px', color: '#555577', fontFamily: 'monospace',
            }).setOrigin(0.5);
        } else {
            const stageLabel = highStage <= MAIN_STAGES
                ? `STAGE ${highStage}`
                : `EX STAGE ${highStage - MAIN_STAGES}`;
            const clearStr = clearCount > 0 ? `  クリア ${clearCount}回` : '';
            this.add.text(W / 2, 215, `🏆 最高到達: ${stageLabel}${clearStr}`, {
                fontSize: '13px', color: '#ffdd88', fontFamily: 'monospace',
            }).setOrigin(0.5);
        }

        this.add.rectangle(W / 2, 232, W - 60, 1, 0x334466).setOrigin(0.5, 0);

        // ── 遊び方 ────────────────────────────────
        this.add.text(W / 2, 252, '遊び方', {
            fontSize: '15px', color: '#ffdd88', fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5);

        const rules = [
            '① 手札のカードをクリックして使用する',
            '② 同じタグ（◆★●▲◇）のカードは連続使用できる',
            '③ +1A カードを使うと他タグへの橋渡し1回分を獲得',
            '④ 火+毒=爆発15、水+雷=感電10 などコンボが発動',
            '⑤ 「敵ターンへ」を押すと敵が反撃してくる',
            '⑥ 5ステージ制覇を目指せ！',
        ].join('\n');

        this.add.text(W / 2, 382, rules, {
            fontSize: '13px', color: '#cccccc', fontFamily: 'monospace',
            align: 'left', lineSpacing: 8,
        }).setOrigin(0.5);

        // ── コンボ一覧 ────────────────────────────
        this.add.text(W / 2, 502, 'コンボ一覧', {
            fontSize: '13px', color: '#88ccff', fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5);

        const combos = '火+毒=爆発(15)  水+雷=感電(10+麻痺)\n火+水=蒸気(8)   毒+雷=拡散(8+毒×3)';
        this.add.text(W / 2, 528, combos, {
            fontSize: '12px', color: '#aaddff', fontFamily: 'monospace',
            align: 'center', lineSpacing: 6,
        }).setOrigin(0.5);

        // ── スタートボタン ────────────────────────
        const btn = this.add.text(W / 2, 590, '▶  START', {
            fontSize: '24px', color: '#1a1a2e', backgroundColor: '#ffffff',
            padding: { x: 24, y: 10 }, fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        btn.on('pointerover', () => btn.setColor('#444444'));
        btn.on('pointerout', () => btn.setColor('#1a1a2e'));
        btn.on('pointerdown', () => this.scene.start('BattleScene', { stage: 1 }));
    }
}
