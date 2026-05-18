import type { Item, ElementType } from '../data/items';
import { findReaction } from '../data/reactions';
import type { GameState } from './GameState';

export interface TurnResult {
    reactions: { name: string; damage: number }[];
    singleDamage: number;
    heal: number;
    enemyPoisonDelta: number;   // 敵の毒スタック増加量
    totalDamage: number;
    log: string[];
}

/** 1ターンに使ったカード全体から連鎖を解決する */
export function resolveTurn(state: GameState): TurnResult {
    const used = state.usedThisTurn;
    const result: TurnResult = {
        reactions: [],
        singleDamage: 0,
        heal: 0,
        enemyPoisonDelta: 0,
        totalDamage: 0,
        log: [],
    };

    // カードインデックス単位で反応済みを管理（同属性の余剰カードに効果を残す）
    const reactedIdx = new Set<number>();

    for (let i = 0; i < used.length; i++) {
        for (let j = i + 1; j < used.length; j++) {
            if (reactedIdx.has(i) || reactedIdx.has(j)) continue;
            const reaction = findReaction(used[i].element, used[j].element);
            if (reaction) {
                reactedIdx.add(i);
                reactedIdx.add(j);
                result.reactions.push({ name: reaction.name, damage: reaction.damage });
                if (reaction.sideEffect) reaction.sideEffect(state);
                result.log.push(`⚡ ${reaction.name}！ ${reaction.damage}ダメージ`);
            }
        }
    }

    // コンボ発動カードも含めて全カードの個別効果を適用する
    for (let i = 0; i < used.length; i++) {
        applySingleEffect(used[i].element, used[i], result, state);
    }

    result.totalDamage =
        result.reactions.reduce((s, r) => s + r.damage, 0) +
        result.singleDamage;

    return result;
}

/** ターン終了前のダメージ予測（副作用なし） */
export interface TurnPreview {
    damage: number;
    heal: number;
    enemyPoisonDelta: number;
    reactions: string[];
}

export function previewTurn(state: GameState): TurnPreview {
    const used = state.usedThisTurn;
    const reactedIdx = new Set<number>();

    let damage = 0;
    let heal = 0;
    let enemyPoisonDelta = 0;
    const reactions: string[] = [];

    for (let i = 0; i < used.length; i++) {
        for (let j = i + 1; j < used.length; j++) {
            if (reactedIdx.has(i) || reactedIdx.has(j)) continue;
            const reaction = findReaction(used[i].element, used[j].element);
            if (reaction) {
                reactedIdx.add(i);
                reactedIdx.add(j);
                damage += reaction.damage;
                reactions.push(`⚡${reaction.name} ${reaction.damage}ダメ`);
            }
        }
    }

    for (let i = 0; i < used.length; i++) {
        switch (used[i].element) {
            case 'fire':    damage += used[i].power; break;
            case 'thunder': damage += used[i].power; break;
            case 'water':   heal += used[i].power; break;
            case 'heal':    heal += used[i].power; break;
            case 'poison':  enemyPoisonDelta += used[i].power; break;
        }
    }

    return { damage, heal, enemyPoisonDelta, reactions };
}

function applySingleEffect(
    el: ElementType,
    item: Item,
    result: TurnResult,
    state: GameState,
): void {
    switch (el) {
        case 'fire':
            result.singleDamage += item.power;
            result.log.push(`🔥 ${item.name} → ${item.power}ダメージ`);
            break;
        case 'water':
            result.heal += item.power;
            result.log.push(`💧 ${item.name} → HP +${item.power} 回復`);
            break;
        case 'thunder':
            result.singleDamage += item.power;
            result.log.push(`⚡ ${item.name} → ${item.power}ダメージ`);
            break;
        case 'poison':
            result.enemyPoisonDelta += item.power;
            result.log.push(`☠ ${item.name} → 敵に毒スタック +${item.power}`);
            break;
        case 'heal':
            result.heal += item.power;
            result.log.push(`💚 ${item.name} → HP +${item.power} 回復`);
            break;
    }
    void state;
}
