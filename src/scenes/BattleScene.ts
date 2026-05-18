import Phaser from 'phaser';
import { Bag } from '../game/Bag';
import type { GameState } from '../game/GameState';
import { resolveTurn, previewTurn } from '../game/ChainResolver';
import { HpBar } from '../ui/HpBar';
import { ENEMIES } from '../data/enemies';
import type { Item } from '../data/items';
import { ELEMENT_COLORS, ELEMENT_LABELS, COMBO_TAG_LABELS, cardDesc, getRandomInitialBagIds } from '../data/items';
import { SoundEffects } from '../game/SoundEffects';

const W = 480;
const H = 640;

const CARD_W = 96;
const CARD_H = 120;
const CARD_GAP = 8;
const CARD_COLS = 4;
const CARDS_TOTAL_W = CARD_W * CARD_COLS + CARD_GAP * (CARD_COLS - 1);
const CARD_START_X = (W - CARDS_TOTAL_W) / 2;
const CARD_Y = H - CARD_H - 20;

const MAIN_STAGES = 5;

// 左パネル（敵エリア）と右パネル（情報エリア）の境界
const PANEL_X = 308;
const R_X = PANEL_X + 6;        // 右パネルのテキスト開始 X
const R_W = W - PANEL_X - 12;   // 右パネルのコンテンツ幅（約 160px）

export class BattleScene extends Phaser.Scene {
    private state!: GameState;
    private bag!: Bag;
    private enemyHpBar!: HpBar;
    private playerHpBar!: HpBar;
    private stageText!: Phaser.GameObjects.Text;
    private enemyNameText!: Phaser.GameObjects.Text;
    private nextAttackText!: Phaser.GameObjects.Text;
    private poisonText!: Phaser.GameObjects.Text;
    private enemyAbilityText!: Phaser.GameObjects.Text;
    private actionText!: Phaser.GameObjects.Text;
    private usedZone!: Phaser.GameObjects.Container;
    private logZone!: Phaser.GameObjects.Text;
    private handContainer!: Phaser.GameObjects.Container;
    private endTurnBtn!: Phaser.GameObjects.Text;
    private undoOneBtn!: Phaser.GameObjects.Text;
    private undoAllBtn!: Phaser.GameObjects.Text;
    private bagCountText!: Phaser.GameObjects.Text;
    private enemySprite: Phaser.GameObjects.Image | null = null;
    private sfx: SoundEffects | null = null;

    constructor() {
        super({ key: 'BattleScene' });
    }

    init(data: { stage?: number; bagIds?: string[]; playerHp?: number; playerMaxHp?: number }): void {
        const stage = data.stage ?? 1;
        const stageIndex = stage - 1;
        const enemyIndex = stageIndex % ENEMIES.length;
        const cycle = Math.floor(stageIndex / ENEMIES.length);
        const scale = cycle === 0 ? 1 : 1 + cycle * 0.3;
        const base = ENEMIES[enemyIndex];
        const enemyData = cycle === 0 ? base : {
            ...base,
            hp: Math.round(base.hp * scale),
            attack: Math.round(base.attack * scale),
            ...(base.enrageHp !== undefined ? { enrageHp: Math.round(base.enrageHp * scale) } : {}),
            ...(base.healPerTurn !== undefined ? { healPerTurn: Math.round(base.healPerTurn * scale) } : {}),
        };

        this.bag = data.bagIds ? new Bag(data.bagIds) : new Bag(getRandomInitialBagIds());

        this.state = {
            stage,
            playerHp: data.playerHp ?? 30,
            playerMaxHp: data.playerMaxHp ?? 30,
            enemy: { ...enemyData, currentHp: enemyData.hp, nextAttack: enemyData.attack, enraged: false },
            phase: 'player',
            playerPoison: 0,
            enemyPoison: 0,
            skipEnemyTurn: false,
            staggerCooldown: 0,
            hand: [],
            activeTag: null,
            extraPlays: 0,
            usedThisTurn: [],
        };
        this.state.hand = this.bag.drawMultiple(4);
    }

    create(): void {
        const s = this.state;

        const wam = this.sound as Phaser.Sound.WebAudioSoundManager;
        if (wam.context) this.sfx = new SoundEffects(wam.context);

        // ── 背景 ──────────────────────────────────────
        if (this.textures.exists('bg-battle')) {
            this.add.image(0, 0, 'bg-battle').setOrigin(0, 0).setDisplaySize(W, H);
        } else {
            this.add.rectangle(0, 0, W, H, 0x1a1a2e).setOrigin(0, 0);
        }

        // ── 右パネル背景 ──────────────────────────────
        this.add.rectangle(PANEL_X, 0, W - PANEL_X, H, 0x111224).setOrigin(0, 0);
        // 区切り線（手札エリアの上まで）
        this.add.rectangle(PANEL_X - 1, 0, 2, CARD_Y - 28, 0x334466).setOrigin(0, 0);

        // ── 左パネル：敵ポートレート（大きく中央に）──
        const enemyPortraitKey = `enemy-${s.enemy.id}`;
        if (this.textures.exists(enemyPortraitKey)) {
            const portrait = this.add.image(PANEL_X / 2, 210, enemyPortraitKey);
            const maxSz = Math.min(PANEL_X - 16, 290);
            const sc = Math.min(maxSz / portrait.width, maxSz / portrait.height);
            portrait.setScale(sc).setOrigin(0.5, 0.5);
            this.enemySprite = portrait;
        }

        // ── 右パネル：ステージ・敵名 ──────────────────
        this.stageText = this.add.text(R_X, 8, '', {
            fontSize: '12px', color: '#aaaacc', fontFamily: 'monospace',
        });
        this.enemyNameText = this.add.text(R_X, 22, '', {
            fontSize: '13px', color: '#ffcc88', fontFamily: 'monospace', fontStyle: 'bold',
            wordWrap: { width: R_W },
        });

        // ── 敵 HP バー ────────────────────────────────
        this.add.text(R_X, 42, '敵HP', { fontSize: '10px', color: '#ff9988', fontFamily: 'monospace' });
        this.enemyHpBar = new HpBar(this, R_X, 54, R_W, 11, 0xff4444, s.enemy.hp);

        // ── 自 HP バー ────────────────────────────────
        this.add.text(R_X, 69, '自HP', { fontSize: '10px', color: '#88ddaa', fontFamily: 'monospace' });
        this.playerHpBar = new HpBar(this, R_X, 81, R_W, 11, 0x44ff88, s.playerMaxHp);

        // ── 次の攻撃・毒・敵能力 ─────────────────────
        this.nextAttackText = this.add.text(R_X, 96, '', {
            fontSize: '11px', color: '#ff9966', fontFamily: 'monospace', fontStyle: 'bold',
        });
        this.poisonText = this.add.text(R_X, 111, '', {
            fontSize: '10px', color: '#88dd00', fontFamily: 'monospace',
        });
        this.enemyAbilityText = this.add.text(R_X, 123, '', {
            fontSize: '10px', color: '#cc88ff', fontFamily: 'monospace',
            wordWrap: { width: R_W },
        });

        // ── 使用済みゾーン ────────────────────────────
        this.add.rectangle(PANEL_X, 136, W - PANEL_X, 1, 0x333355).setOrigin(0, 0);
        this.add.text(R_X, 139, '【使用済み】', {
            fontSize: '10px', color: '#666688', fontFamily: 'monospace',
        });
        this.usedZone = this.add.container(0, 0);

        // ── チェーン状態 ──────────────────────────────
        this.actionText = this.add.text(R_X, 253, '', {
            fontSize: '11px', color: '#88ccff', fontFamily: 'monospace', fontStyle: 'bold',
            wordWrap: { width: R_W },
        });

        // ── ログ ──────────────────────────────────────
        this.logZone = this.add.text(R_X, 290, '', {
            fontSize: '10px', color: '#ffdd88', fontFamily: 'monospace',
            wordWrap: { width: R_W }, lineSpacing: 3,
        });

        // ── ボタン区切り線（右パネル内）──────────────
        this.add.rectangle(PANEL_X, 352, W - PANEL_X, 1, 0x333355).setOrigin(0, 0);

        // ── ボタン縦一列（右パネル中央）─────────────
        this.endTurnBtn = this.add.text(394, 357, '⚔  攻撃！', {
            fontSize: '16px', color: '#1a1a2e', backgroundColor: '#aaaaaa',
            padding: { x: 20, y: 8 }, fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });

        this.endTurnBtn.on('pointerover', () => this.endTurnBtn.setBackgroundColor('#cccccc'));
        this.endTurnBtn.on('pointerout', () => this.endTurnBtn.setBackgroundColor('#aaaaaa'));
        this.endTurnBtn.on('pointerdown', () => {
            if (this.state.phase === 'player') this.endPlayerTurn();
        });

        this.undoOneBtn = this.add.text(394, 410, '⬅ 1枚だけ戻す', {
            fontSize: '11px', color: '#ffbb55', backgroundColor: '#332211',
            padding: { x: 10, y: 6 }, fontFamily: 'monospace',
        }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });

        this.undoOneBtn.on('pointerover', () => this.undoOneBtn.setBackgroundColor('#443322'));
        this.undoOneBtn.on('pointerout', () => this.undoOneBtn.setBackgroundColor('#332211'));
        this.undoOneBtn.on('pointerdown', () => this.undoOne());

        this.undoAllBtn = this.add.text(394, 440, '↩ 全部キャンセル', {
            fontSize: '11px', color: '#ff7777', backgroundColor: '#331111',
            padding: { x: 10, y: 6 }, fontFamily: 'monospace',
        }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });

        this.undoAllBtn.on('pointerover', () => this.undoAllBtn.setBackgroundColor('#442222'));
        this.undoAllBtn.on('pointerout', () => this.undoAllBtn.setBackgroundColor('#331111'));
        this.undoAllBtn.on('pointerdown', () => this.undoAll());

        // ── 手札エリア ────────────────────────────────
        this.add.rectangle(0, CARD_Y - 28, W, CARD_H + 52, 0x0d0d1e).setOrigin(0, 0);
        this.add.text(12, CARD_Y - 20, '手札（クリックで使用）', {
            fontSize: '11px', color: '#555577', fontFamily: 'monospace',
        });
        this.handContainer = this.add.container(0, 0);

        this.bagCountText = this.add.text(W - 130, CARD_Y - 20, '', {
            fontSize: '11px', color: '#555577', fontFamily: 'monospace',
        });

        // ステージ5（ドラゴン）ボス登場演出
        if (s.stage === MAIN_STAGES) {
            this.time.delayedCall(300, () => this.showBossIntro());
        }

        // シーン終了時にtweenとsfxを解放
        this.events.on('shutdown', () => {
            this.tweens.killAll();
            this.sfx = null;
        }, this);

        this.refreshUI();
    }

    // ──────────────────────────────────────────────
    // カードを使う
    // ──────────────────────────────────────────────
    private useCard(index: number): void {
        const s = this.state;
        if (s.phase !== 'player') return;
        if (!s.hand[index]) return;

        const card = s.hand[index];
        const firstCard = s.usedThisTurn.length === 0;

        if (!firstCard) {
            const isSameTag = s.activeTag !== null && card.comboTag === s.activeTag;
            const isBridgePlay = s.extraPlays > 0;
            if (!isSameTag && !isBridgePlay) return;
        }

        this.sfx?.cardUse();
        s.hand.splice(index, 1);
        s.usedThisTurn.push(card);

        // 橋渡しプレイ: エクストラプレイを消費してタグ切り替え
        if (!firstCard && (s.activeTag === null || card.comboTag !== s.activeTag)) {
            s.extraPlays = Math.max(0, s.extraPlays - 1);
            s.activeTag = card.comboTag;
        }

        // 最初のカードのタグをアクティブ化
        if (firstCard && card.comboTag !== null) {
            s.activeTag = card.comboTag;
        }

        // +1A 効果: エクストラプレイを1追加
        if (card.extraAction) {
            s.extraPlays += 1;
        }

        this.refreshUI();
    }

    // ──────────────────────────────────────────────
    // 使用済みカードを手札に戻す
    // ──────────────────────────────────────────────

    /** 最後に使ったカードを1枚だけ手札に戻す */
    private undoOne(): void {
        const s = this.state;
        if (s.phase !== 'player' || s.usedThisTurn.length === 0) return;
        const card = s.usedThisTurn.pop()!;
        s.hand.push(card);
        this.recalcChainState(s.usedThisTurn);
        this.refreshUI();
    }

    /** 使用済みカードを全て手札に戻す */
    private undoAll(): void {
        const s = this.state;
        if (s.phase !== 'player' || s.usedThisTurn.length === 0) return;
        s.hand.push(...s.usedThisTurn);
        s.usedThisTurn = [];
        s.activeTag = null;
        s.extraPlays = 0;
        this.refreshUI();
    }

    /**
     * usedThisTurn の内容からチェーン状態を再計算する。
     * カードを戻した後に activeTag / extraPlays を正しい値に戻すために使用。
     */
    private recalcChainState(used: Item[]): void {
        const s = this.state;
        s.activeTag = null;
        s.extraPlays = 0;
        used.forEach((card, index) => {
            const firstCard = index === 0;
            if (!firstCard && (s.activeTag === null || card.comboTag !== s.activeTag)) {
                s.extraPlays = Math.max(0, s.extraPlays - 1);
                s.activeTag = card.comboTag;
            }
            if (firstCard && card.comboTag !== null) s.activeTag = card.comboTag;
            if (card.extraAction) s.extraPlays += 1;
        });
    }

    // ──────────────────────────────────────────────
    // プレイヤーターン終了 → 連鎖解決 → 敵ターン
    // ──────────────────────────────────────────────
    private endPlayerTurn(): void {
        const s = this.state;
        if (s.phase !== 'player') return;
        if (s.usedThisTurn.length === 0) {
            this.logZone.setText('カードを1枚以上使ってから攻撃してください');
            return;
        }

        s.phase = 'enemy';

        this.sfx?.endTurn();

        const result = resolveTurn(s);
        s.enemy.currentHp -= result.totalDamage;
        s.playerHp = Math.min(s.playerMaxHp, s.playerHp + result.heal);
        s.enemyPoison += result.enemyPoisonDelta;

        if (result.reactions.length > 0) {
            this.showReactionEffect(result.reactions);
            this.sfx?.reactionByName(result.reactions[0].name);
        } else {
            if (result.totalDamage > 0) this.flashEnemyDamage();
            if (result.heal > 0) this.sfx?.heal();
        }

        const log = [...result.log];

        // 激怒チェック
        if (s.enemy.enrageHp && !s.enemy.enraged && s.enemy.currentHp <= s.enemy.enrageHp && s.enemy.currentHp > 0) {
            s.enemy.enraged = true;
            log.push(`🔥 ${s.enemy.name}が激怒した！攻撃力が上がる！`);
        }

        this.logZone.setText(log.join('\n'));
        this.renderUsedZone();
        this.refreshUI();

        if (s.enemy.currentHp <= 0) {
            if (s.playerHp <= 0) {
                s.playerHp = 0;
                this.time.delayedCall(800, () => this.scene.start('GameOverScene', { stage: s.stage }));
            } else {
                this.time.delayedCall(700, () => this.handleVictory());
            }
            return;
        }

        this.time.delayedCall(500, () => this.doEnemyTurn());
    }

    // ──────────────────────────────────────────────
    // 敵ターン
    // ──────────────────────────────────────────────
    private doEnemyTurn(): void {
        const s = this.state;
        s.phase = 'enemy';

        if (s.enemy.currentHp <= 0) {
            if (s.playerHp <= 0) {
                s.playerHp = 0;
                this.time.delayedCall(800, () => this.scene.start('GameOverScene', { stage: s.stage }));
            } else {
                this.time.delayedCall(700, () => this.handleVictory());
            }
            return;
        }

        // 感電クールダウンを1消費（毎敵ターン）
        if (s.staggerCooldown > 0) s.staggerCooldown--;

        let log = '【敵ターン】';

        if (s.enemyPoison > 0) {
            s.enemy.currentHp -= s.enemyPoison;
            log += ` 敵が毒${s.enemyPoison}ダメ。`;
        }
        if (s.playerPoison > 0) {
            s.playerHp -= s.playerPoison;
            log += ` 自分が毒${s.playerPoison}ダメ。`;
        }

        // 敵が毒で死亡
        if (s.enemy.currentHp <= 0) {
            this.logZone.setText(log);
            this.refreshUI();
            if (s.playerHp <= 0) {
                s.playerHp = 0;
                this.time.delayedCall(800, () => this.scene.start('GameOverScene', { stage: s.stage }));
            } else {
                this.time.delayedCall(700, () => this.handleVictory());
            }
            return;
        }

        // ヴァンパイア: 自己回復
        if (s.enemy.healPerTurn && s.enemy.healPerTurn > 0) {
            const healed = Math.min(s.enemy.healPerTurn, s.enemy.hp - s.enemy.currentHp);
            if (healed > 0) {
                s.enemy.currentHp += healed;
                log += ` ${s.enemy.name}が${healed}回復。`;
            }
        }

        // 激怒チェック（毒で閾値以下になった場合）
        if (s.enemy.enrageHp && !s.enemy.enraged && s.enemy.currentHp > 0 && s.enemy.currentHp <= s.enemy.enrageHp) {
            s.enemy.enraged = true;
            log += ` ${s.enemy.name}が激怒！`;
        }

        // プレイヤーが毒で死亡
        if (s.playerHp <= 0) {
            s.playerHp = 0;
            this.logZone.setText(log);
            this.refreshUI();
            this.time.delayedCall(800, () => this.scene.start('GameOverScene', { stage: s.stage }));
            return;
        }

        if (s.skipEnemyTurn) {
            s.skipEnemyTurn = false;
            log += ' 感電！行動不能。';
        } else {
            s.playerHp -= s.enemy.nextAttack;
            log += ` ${s.enemy.name}の攻撃 ${s.enemy.nextAttack}ダメ。`;
            this.sfx?.hurt();
        }

        if (s.enemy.poisonOnTurn) {
            s.playerPoison += 1;
            log += ` 毒付与+1（自毒計${s.playerPoison}）。`;
        }

        const baseAttack = s.enemy.poisonOnTurn
            ? s.enemy.attack + Math.floor(s.playerPoison / 2)
            : s.enemy.attack;
        s.enemy.nextAttack = s.enemy.enraged ? Math.floor(baseAttack * 1.5) : baseAttack;

        this.logZone.setText(log);
        this.refreshUI();

        if (s.playerHp <= 0) {
            s.playerHp = 0;
            this.refreshUI();
            this.time.delayedCall(800, () => this.scene.start('GameOverScene', { stage: s.stage }));
            return;
        }

        this.bag.discardAll(s.usedThisTurn);
        s.usedThisTurn = [];
        s.activeTag = null;
        s.extraPlays = 0;
        const needed = Math.max(0, 4 - s.hand.length);
        if (needed > 0) s.hand.push(...this.bag.drawMultiple(needed));
        s.phase = 'player';
        this.renderUsedZone();
        this.refreshUI();
    }

    // ──────────────────────────────────────────────
    // ボス登場演出（ステージ5）
    // ──────────────────────────────────────────────
    private showBossIntro(): void {
        this.cameras.main.shake(500, 0.022);

        const popup = this.add.text(PANEL_X / 2, H / 2, '⚠ FINAL BOSS\nドラゴン出現！', {
            fontSize: '22px', color: '#ff4444', fontFamily: 'monospace', fontStyle: 'bold',
            stroke: '#000000', strokeThickness: 6, align: 'center',
        }).setOrigin(0.5).setDepth(100).setAlpha(0);

        this.tweens.add({
            targets: popup,
            alpha: { from: 0, to: 1 },
            duration: 180,
            onComplete: () => {
                this.tweens.add({
                    targets: popup,
                    alpha: 0,
                    duration: 700,
                    delay: 1200,
                    onComplete: () => popup.destroy(),
                });
            },
        });
    }

    // ──────────────────────────────────────────────
    // 通常攻撃ダメージ演出（敵シェイク + 赤フラッシュ）
    // ──────────────────────────────────────────────
    private flashEnemyDamage(): void {
        if (!this.enemySprite) return;
        const baseX = PANEL_X / 2;

        this.tweens.add({
            targets: this.enemySprite,
            x: baseX + 10,
            duration: 45,
            yoyo: true,
            repeat: 3,
            onComplete: () => { if (this.enemySprite) this.enemySprite.x = baseX; },
        });

        const flash = this.add.rectangle(0, 0, PANEL_X, H, 0xff2200, 0.38).setOrigin(0, 0).setDepth(50);
        this.tweens.add({
            targets: flash,
            alpha: 0,
            duration: 280,
            onComplete: () => flash.destroy(),
        });
    }

    // ──────────────────────────────────────────────
    // コンボ演出（フラッシュ + ポップアップ）
    // ──────────────────────────────────────────────
    private showReactionEffect(reactions: { name: string; damage: number }[]): void {
        if (reactions.length === 0) return;

        const REACTION_STYLES: Record<string, { flash: [number, number, number]; color: string }> = {
            '爆発': { flash: [255, 80,  0  ], color: '#ff6622' },
            '感電': { flash: [80,  140, 255], color: '#88aaff' },
            '蒸気': { flash: [220, 220, 255], color: '#cceeff' },
            '拡散': { flash: [80,  220, 80 ], color: '#88ee44' },
        };

        const REACTION_IMAGE_KEYS: Record<string, string> = {
            '爆発': 'reaction-explosion',
            '感電': 'reaction-shock',
            '蒸気': 'reaction-steam',
            '拡散': 'reaction-spread',
        };

        const first = reactions[0];
        const style = REACTION_STYLES[first.name] ?? { flash: [255, 255, 255] as [number,number,number], color: '#ffffff' };

        this.cameras.main.shake(250, 0.012);
        this.cameras.main.flash(350, ...style.flash);

        // コンボエフェクト画像（左パネル中央に表示）
        const imgKey = REACTION_IMAGE_KEYS[first.name];
        if (imgKey && this.textures.exists(imgKey)) {
            const reactionImg = this.add.image(PANEL_X / 2, H / 2, imgKey);
            const imgScale = Math.min(260 / reactionImg.width, 260 / reactionImg.height);
            reactionImg.setScale(imgScale).setDepth(98).setAlpha(0);
            this.tweens.add({
                targets: reactionImg,
                alpha: { from: 0, to: 0.9 },
                duration: 120,
                onComplete: () => {
                    this.tweens.add({
                        targets: reactionImg,
                        y: H / 2 - 80,
                        alpha: 0,
                        duration: 600,
                        ease: 'Power2',
                        delay: 200,
                        onComplete: () => reactionImg.destroy(),
                    });
                },
            });
        }

        // ポップアップテキスト（左パネル中央）
        const label = reactions.map(r => `⚡ ${r.name}！ ${r.damage}ダメ`).join('\n');
        const popup = this.add.text(PANEL_X / 2, H / 2, label, {
            fontSize: '28px',
            color: style.color,
            fontFamily: 'monospace',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 5,
            align: 'center',
        }).setOrigin(0.5).setDepth(100).setAlpha(0);

        this.tweens.add({
            targets: popup,
            alpha: { from: 0, to: 1 },
            duration: 120,
            onComplete: () => {
                this.tweens.add({
                    targets: popup,
                    y: H / 2 - 80,
                    alpha: 0,
                    duration: 600,
                    ease: 'Power2',
                    delay: 200,
                    onComplete: () => popup.destroy(),
                });
            },
        });
    }

    private handleVictory(): void {
        const s = this.state;
        if (s.playerHp <= 0 || isNaN(s.playerHp)) {
            s.playerHp = 0;
            this.scene.start('GameOverScene', { stage: s.stage });
            return;
        }
        this.sfx?.victory();
        const allBagIds = [
            ...this.bag.toIds(),
            ...s.hand.map(i => i.id),
            ...s.usedThisTurn.map(i => i.id),
        ];
        if (s.stage === MAIN_STAGES) {
            this.scene.start('GameOverScene', {
                win: true,
                stage: s.stage,
                bagIds: allBagIds,
                playerHp: s.playerHp,
                playerMaxHp: s.playerMaxHp,
            });
        } else {
            this.scene.start('RewardScene', {
                stage: s.stage,
                playerHp: s.playerHp,
                playerMaxHp: s.playerMaxHp,
                bagIds: allBagIds,
            });
        }
    }

    // ──────────────────────────────────────────────
    // 使用済みゾーンの描画（右パネル）
    // ──────────────────────────────────────────────
    private renderUsedZone(): void {
        const s = this.state;
        this.usedZone.removeAll(true);
        if (s.usedThisTurn.length === 0) return;

        const startY = 152;
        const rowH = 13;

        s.usedThisTurn.forEach((item, idx) => {
            const y = startY + idx * rowH;
            const hexColor = '#' + ELEMENT_COLORS[item.element].toString(16).padStart(6, '0');
            const tag = item.comboTag ? COMBO_TAG_LABELS[item.comboTag] + ' ' : '  ';
            const row = this.add.text(R_X, y,
                `${tag}${ELEMENT_LABELS[item.element]} ${item.name}`,
                { fontSize: '10px', color: hexColor, fontFamily: 'monospace' }
            );
            this.usedZone.add(row);
        });

        // ダメージ予測
        const preview = previewTurn(s);
        const previewY = Math.min(startY + s.usedThisTurn.length * rowH + 2, 232);

        if (preview.reactions.length > 0) {
            const rx = this.add.text(R_X, previewY,
                preview.reactions.join('  '),
                { fontSize: '10px', color: '#ff6655', fontFamily: 'monospace' }
            );
            this.usedZone.add(rx);
        }

        const parts: string[] = [];
        if (preview.damage > 0) parts.push(`⚔${preview.damage}ダメ`);
        if (preview.heal > 0) parts.push(`HP+${preview.heal}`);
        if (preview.enemyPoisonDelta > 0) parts.push(`毒+${preview.enemyPoisonDelta}`);
        if (parts.length > 0) {
            const totalY = previewY + (preview.reactions.length > 0 ? 13 : 0);
            const total = this.add.text(R_X, totalY,
                '▶ ' + parts.join(' '),
                { fontSize: '11px', color: '#ffee44', fontFamily: 'monospace', fontStyle: 'bold' }
            );
            this.usedZone.add(total);
        }
    }

    // ──────────────────────────────────────────────
    // 手札の描画（変更なし・全幅）
    // ──────────────────────────────────────────────
    private renderHand(): void {
        const s = this.state;
        this.handContainer.removeAll(true);

        s.hand.forEach((item, i) => {
            const x = CARD_START_X + i * (CARD_W + CARD_GAP);
            const y = CARD_Y;
            const firstCard = s.usedThisTurn.length === 0;
            const isSameTag = s.activeTag !== null && item.comboTag === s.activeTag;
            const isBridgeable = s.extraPlays > 0 && !firstCard && !isSameTag;
            const canUse = s.phase === 'player' && (firstCard || isSameTag || isBridgeable);
            const color = ELEMENT_COLORS[item.element];
            const darkBg = Phaser.Display.Color.IntegerToColor(color).darken(50).color;

            const bg = this.add.rectangle(x, y, CARD_W, CARD_H, darkBg)
                .setOrigin(0, 0)
                .setAlpha(canUse ? 1 : 0.4);

            const iconKey = `icon-${item.element}`;
            let symOrIcon: Phaser.GameObjects.Image | Phaser.GameObjects.Text;
            if (this.textures.exists(iconKey)) {
                const icon = this.add.image(x + CARD_W / 2, y + 36, iconKey);
                const iconScale = Math.min(62 / icon.width, 62 / icon.height);
                icon.setScale(iconScale).setOrigin(0.5, 0.5);
                symOrIcon = icon;
            } else {
                symOrIcon = this.add.text(x + CARD_W / 2, y + 36, ELEMENT_LABELS[item.element], {
                    fontSize: '30px', color: '#ffffff', fontFamily: 'sans-serif', fontStyle: 'bold',
                }).setOrigin(0.5, 0.5);
            }

            const name = this.add.text(x + CARD_W / 2, y + 68, item.name, {
                fontSize: '10px', color: '#dddddd', fontFamily: 'monospace',
            }).setOrigin(0.5, 0.5);

            const desc = this.add.text(x + CARD_W / 2, y + 86, cardDesc(item), {
                fontSize: '9px', color: '#ffee99', fontFamily: 'monospace',
            }).setOrigin(0.5, 0.5);

            this.handContainer.add([bg, symOrIcon, name, desc]);

            if (item.comboTag) {
                const tagLabel = COMBO_TAG_LABELS[item.comboTag];
                const tagColor = item.comboTag === 'blaze' ? '#ff8844' :
                                 item.comboTag === 'storm' ? '#44aaff' :
                                 item.comboTag === 'surge' ? '#ffff44' :
                                 item.comboTag === 'tide'  ? '#44ffcc' : '#88dd44';
                const tagText = this.add.text(x + 4, y + 4, tagLabel, {
                    fontSize: '13px', color: tagColor, fontFamily: 'monospace', fontStyle: 'bold',
                });
                this.handContainer.add(tagText);
            }

            if (item.extraAction) {
                const badge = this.add.text(x + CARD_W - 4, y + 4, '+1A', {
                    fontSize: '10px', color: '#ffdd00', fontFamily: 'monospace', fontStyle: 'bold',
                }).setOrigin(1, 0);
                this.handContainer.add(badge);
            }

            if (canUse) {
                bg.setInteractive({ useHandCursor: true })
                    .on('pointerdown', () => this.useCard(i))
                    .on('pointerover', () => bg.setAlpha(0.75))
                    .on('pointerout', () => bg.setAlpha(1));
            }
        });
    }

    // ──────────────────────────────────────────────
    // UI 全体更新
    // ──────────────────────────────────────────────
    private refreshUI(): void {
        const s = this.state;

        this.enemyHpBar.update(Math.max(0, s.enemy.currentHp));
        this.playerHpBar.update(Math.max(0, s.playerHp));

        const enrageLabel = s.enemy.enraged ? ' 【激怒】' : '';
        const stageLabel = s.stage <= MAIN_STAGES
            ? `STAGE ${s.stage}/${MAIN_STAGES}`
            : `EX STAGE ${s.stage - MAIN_STAGES}`;
        this.stageText.setText(stageLabel);
        this.enemyNameText.setText(`vs ${s.enemy.name}${enrageLabel}`);

        const attackColor = s.enemy.enraged ? '#ff4444' : (s.skipEnemyTurn ? '#ffff44' : '#ff9966');
        this.nextAttackText
            .setText(s.skipEnemyTurn ? '⚡感電中（次0）' : `次の攻撃: ⚔${s.enemy.nextAttack}`)
            .setColor(attackColor);

        const poisonParts: string[] = [];
        if (s.playerPoison > 0) poisonParts.push(`自☠×${s.playerPoison}`);
        if (s.enemyPoison > 0) poisonParts.push(`敵☠×${s.enemyPoison}`);
        if (s.staggerCooldown > 0) poisonParts.push(`感電耐性あと${s.staggerCooldown}T`);
        this.poisonText.setText(poisonParts.join('\n'));

        const abilityParts: string[] = [];
        if (s.enemy.healPerTurn) abilityParts.push(`回復+${s.enemy.healPerTurn}/T`);
        if (s.enemy.enrageHp && !s.enemy.enraged) abilityParts.push(`HP${s.enemy.enrageHp}以下で激怒`);
        this.enemyAbilityText.setText(abilityParts.join(' '));

        // チェーン状態表示
        if (s.usedThisTurn.length === 0) {
            this.actionText.setText('最初の1枚を\n使ってください');
        } else if (s.activeTag !== null) {
            const tagLabel = COMBO_TAG_LABELS[s.activeTag];
            const cnt = s.hand.filter(c => c.comboTag === s.activeTag).length;
            const bridge = s.extraPlays > 0 ? `\n+1A橋渡し×${s.extraPlays}` : '';
            this.actionText.setText(`チェーン: ${tagLabel}\n残${cnt}枚${bridge}`);
        } else {
            this.actionText.setText('チェーン終了\n→敵ターンへ');
        }

        this.renderUsedZone();
        this.renderHand();

        const canEnd = s.phase === 'player' && s.usedThisTurn.length > 0;
        this.endTurnBtn
            .setAlpha(canEnd ? 1 : 0.3)
            .setBackgroundColor(canEnd ? '#aaaaaa' : '#555555');

        const canUndo = s.phase === 'player' && s.usedThisTurn.length > 0;
        this.undoOneBtn.setAlpha(canUndo ? 1 : 0.25);
        this.undoAllBtn.setAlpha(canUndo ? 1 : 0.25);

        this.bagCountText.setText(`山札:${this.bag.count} 捨:${this.bag.discardCount}`);
    }
}
