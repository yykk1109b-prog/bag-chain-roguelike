import type { Item, ComboTag } from '../data/items';
import type { EnemyData } from '../data/enemies';

export type Phase = 'player' | 'enemy' | 'reward' | 'gameover' | 'clear';

export interface GameState {
    stage: number;
    playerHp: number;
    playerMaxHp: number;
    enemy: EnemyData & { currentHp: number; nextAttack: number; enraged: boolean };
    phase: Phase;
    playerPoison: number;   // 敵からプレイヤーへの毒（毎ターン自分がダメージ）
    enemyPoison: number;    // プレイヤーから敵への毒（毎ターン敵がダメージ）
    skipEnemyTurn: boolean;
    staggerCooldown: number; // 感電スタン使用後のクールダウン残りターン数（0=使用可能）
    hand: Item[];
    activeTag: ComboTag | null;
    extraPlays: number;
    usedThisTurn: Item[];
}
