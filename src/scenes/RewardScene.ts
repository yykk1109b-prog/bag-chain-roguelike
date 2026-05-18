import Phaser from 'phaser';
import { ITEMS, REWARD_POOL_IDS, ELEMENT_COLORS, ELEMENT_LABELS, COMBO_TAG_LABELS, cardDesc } from '../data/items';

const REWARD_HEAL = 15;

interface RewardData {
    stage: number;
    playerHp: number;
    playerMaxHp: number;
    bagIds: string[];
}

export class RewardScene extends Phaser.Scene {
    private deckPanel: Phaser.GameObjects.Container | null = null;

    constructor() {
        super({ key: 'RewardScene' });
    }

    create(data: RewardData): void {
        const W = 480, H = 640;
        this.add.rectangle(0, 0, W, H, 0x1a1a2e).setOrigin(0, 0);

        const isEndless = data.stage >= 6;
        const clearLabel = isEndless
            ? `⚡ EX STAGE ${data.stage - 5} クリア！`
            : `STAGE ${data.stage} クリア！`;
        const clearColor = isEndless ? '#ff9944' : '#ffdd88';

        this.add.text(W / 2, 24, clearLabel, {
            fontSize: '26px', color: clearColor, fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5);

        this.add.text(W / 2, 56, '選択肢をひとつ選んでください', {
            fontSize: '14px', color: '#aaaaaa', fontFamily: 'monospace',
        }).setOrigin(0.5);

        // ── A: カード追加 ──────────────────────────
        this.add.text(W / 2, 88, '【A】バッグにカードを追加', {
            fontSize: '14px', color: '#88ff88', fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5);

        const pool = [...REWARD_POOL_IDS].sort(() => Math.random() - 0.5).slice(0, 3);
        pool.forEach((id, i) => {
            const item = ITEMS[id];
            const hexColor = '#' + ELEMENT_COLORS[item.element].toString(16).padStart(6, '0');
            const tag = item.comboTag ? COMBO_TAG_LABELS[item.comboTag] + ' ' : '';
            const extra = item.extraAction ? '  +1A' : '';
            const y = 112 + i * 38;
            const btn = this.add.text(W / 2, y,
                `${tag}[${ELEMENT_LABELS[item.element]}] ${item.name}${extra}  ${cardDesc(item)}`, {
                fontSize: '14px', color: hexColor, backgroundColor: '#222244',
                padding: { x: 14, y: 7 }, fontFamily: 'monospace',
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerover', () => btn.setBackgroundColor('#334466'));
            btn.on('pointerout', () => btn.setBackgroundColor('#222244'));
            btn.on('pointerdown', () => {
                const newIds = [...data.bagIds, id];
                this.scene.start('BattleScene', {
                    stage: data.stage + 1,
                    playerHp: data.playerHp,
                    playerMaxHp: data.playerMaxHp,
                    bagIds: newIds,
                });
            });
        });

        // ── B: HP回復 ──────────────────────────────
        this.add.text(W / 2, 228, '【B】HPを回復する', {
            fontSize: '14px', color: '#44ffdd', fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5);

        const healAmount = Math.min(REWARD_HEAL, data.playerMaxHp - data.playerHp);
        const isFullHp = healAmount <= 0;
        const hpLabel = isFullHp
            ? `HP回復（現在すでに最大 ${data.playerHp}/${data.playerMaxHp}）`
            : `HP +${healAmount}回復（${data.playerHp} → ${data.playerHp + healAmount} / ${data.playerMaxHp}）`;

        const healBtn = this.add.text(W / 2, 256, hpLabel, {
            fontSize: '13px',
            color: isFullHp ? '#555555' : '#44ffdd',
            backgroundColor: isFullHp ? '#1a1a2e' : '#0a3333',
            padding: { x: 14, y: 8 }, fontFamily: 'monospace',
        }).setOrigin(0.5);

        if (!isFullHp) {
            healBtn.setInteractive({ useHandCursor: true });
            healBtn.on('pointerover', () => healBtn.setBackgroundColor('#0d4444'));
            healBtn.on('pointerout', () => healBtn.setBackgroundColor('#0a3333'));
            healBtn.on('pointerdown', () => {
                this.scene.start('BattleScene', {
                    stage: data.stage + 1,
                    playerHp: data.playerHp + healAmount,
                    playerMaxHp: data.playerMaxHp,
                    bagIds: data.bagIds,
                });
            });
        }

        // ── C: カード削除 ──────────────────────────
        this.add.text(W / 2, 294, '【C】バッグからカードを削除', {
            fontSize: '14px', color: '#ff8888', fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5);

        // 全種類を枚数付きで表示（最大6種類）
        const cardCounts: Record<string, number> = {};
        for (const id of data.bagIds) cardCounts[id] = (cardCounts[id] ?? 0) + 1;
        const uniqueIds = Object.keys(cardCounts).slice(0, 6);

        uniqueIds.forEach((id, i) => {
            const item = ITEMS[id];
            const hexColor = '#' + ELEMENT_COLORS[item.element].toString(16).padStart(6, '0');
            const y = 318 + i * 30;
            const tag = item.comboTag ? COMBO_TAG_LABELS[item.comboTag] + ' ' : '';
            const extra = item.extraAction ? ' +1A' : '';
            const countLabel = cardCounts[id] > 1 ? ` ×${cardCounts[id]}` : '';
            const btn = this.add.text(W / 2, y,
                `${tag}[${ELEMENT_LABELS[item.element]}] ${item.name}${extra}${countLabel} を削除`, {
                fontSize: '12px', color: hexColor, backgroundColor: '#331111',
                padding: { x: 12, y: 5 }, fontFamily: 'monospace',
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerover', () => btn.setBackgroundColor('#553333'));
            btn.on('pointerout', () => btn.setBackgroundColor('#331111'));
            btn.on('pointerdown', () => {
                const idx = data.bagIds.indexOf(id);
                const newIds = [...data.bagIds];
                if (idx !== -1) newIds.splice(idx, 1);
                this.scene.start('BattleScene', {
                    stage: data.stage + 1,
                    playerHp: data.playerHp,
                    playerMaxHp: data.playerMaxHp,
                    bagIds: newIds,
                });
            });
        });

        // ── デッキ確認ボタン ──────────────────────
        const deckBtnY = Math.max(490, 318 + uniqueIds.length * 30 + 18);
        const deckBtn = this.add.text(W / 2, deckBtnY, '📋 デッキを確認する', {
            fontSize: '13px', color: '#aaddff', backgroundColor: '#113344',
            padding: { x: 16, y: 8 }, fontFamily: 'monospace',
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        deckBtn.on('pointerover', () => deckBtn.setBackgroundColor('#224455'));
        deckBtn.on('pointerout', () => deckBtn.setBackgroundColor('#113344'));
        deckBtn.on('pointerdown', () => this.showDeckPanel(data.bagIds));
    }

    // ──────────────────────────────────────────────
    // デッキ一覧オーバーレイ
    // ──────────────────────────────────────────────
    private showDeckPanel(bagIds: string[]): void {
        if (this.deckPanel) return;
        const W = 480, H = 640;

        this.deckPanel = this.add.container(0, 0);

        const overlay = this.add.rectangle(0, 0, W, H, 0x000011, 0.94).setOrigin(0, 0);
        this.deckPanel.add(overlay);

        const title = this.add.text(W / 2, 18, `デッキ一覧  (${bagIds.length}枚)`, {
            fontSize: '18px', color: '#ffdd88', fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5, 0);
        this.deckPanel.add(title);

        const counts: Record<string, number> = {};
        for (const id of bagIds) counts[id] = (counts[id] ?? 0) + 1;
        const uniqueIds = Object.keys(counts);

        const sep = this.add.rectangle(20, 46, W - 40, 1, 0x444466).setOrigin(0, 0);
        this.deckPanel.add(sep);

        const MAX_VISIBLE = 22;
        const visibleIds = uniqueIds.slice(0, MAX_VISIBLE);
        visibleIds.forEach((id, idx) => {
            const item = ITEMS[id];
            const count = counts[id];
            const y = 54 + idx * 24;
            const hexColor = '#' + ELEMENT_COLORS[item.element].toString(16).padStart(6, '0');
            const tag = item.comboTag ? COMBO_TAG_LABELS[item.comboTag] + ' ' : '    ';
            const extra = item.extraAction ? ' +1A' : '';
            const line = this.add.text(20, y,
                `${tag}[${ELEMENT_LABELS[item.element]}] ${item.name}${extra}  ${cardDesc(item)}  ×${count}`,
                { fontSize: '12px', color: hexColor, fontFamily: 'monospace' }
            );
            this.deckPanel!.add(line);
        });

        if (uniqueIds.length > MAX_VISIBLE) {
            const moreY = 54 + MAX_VISIBLE * 24;
            const more = this.add.text(20, moreY, `... 他 ${uniqueIds.length - MAX_VISIBLE} 種類`, {
                fontSize: '11px', color: '#666688', fontFamily: 'monospace',
            });
            this.deckPanel!.add(more);
        }

        const closeY = Math.max(54 + Math.min(uniqueIds.length, MAX_VISIBLE) * 24 + 32, 580);
        const closeBtn = this.add.text(W / 2, closeY, '─── 閉じる ───', {
            fontSize: '15px', color: '#888888', backgroundColor: '#222233',
            padding: { x: 20, y: 8 }, fontFamily: 'monospace',
        }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });

        closeBtn.on('pointerover', () => closeBtn.setColor('#cccccc'));
        closeBtn.on('pointerout', () => closeBtn.setColor('#888888'));
        closeBtn.on('pointerdown', () => {
            this.deckPanel?.destroy(true);
            this.deckPanel = null;
        });
        this.deckPanel.add(closeBtn);
    }
}
