import type { ElementType } from './items';
import type { GameState } from '../game/GameState';

export interface Reaction {
    elements: [ElementType, ElementType];
    name: string;
    damage: number;
    sideEffect?: (state: GameState) => void;
}

export const REACTIONS: Reaction[] = [
    {
        elements: ['fire', 'poison'],
        name: '爆発',
        damage: 15,
    },
    {
        elements: ['water', 'thunder'],
        name: '感電',
        damage: 10,
        // クールダウン中はスタン無効（ダメージのみ）。発動時は2ターンのクールダウンを設定。
        sideEffect: (state) => {
            if (state.staggerCooldown === 0) {
                state.skipEnemyTurn = true;
                state.staggerCooldown = 2;
            }
        },
    },
    {
        elements: ['fire', 'water'],
        name: '蒸気',
        damage: 8,
    },
    {
        elements: ['poison', 'thunder'],
        name: '拡散',
        damage: 8,
        sideEffect: (state) => { state.enemyPoison += 2; },
    },
];

export function findReaction(a: ElementType, b: ElementType): Reaction | null {
    return REACTIONS.find(r =>
        (r.elements[0] === a && r.elements[1] === b) ||
        (r.elements[0] === b && r.elements[1] === a)
    ) ?? null;
}
