export type ElementType = 'fire' | 'water' | 'thunder' | 'poison' | 'heal';
export type ComboTag = 'blaze' | 'storm' | 'plague' | 'surge' | 'tide' | null;

export interface Item {
    id: string;
    name: string;
    element: ElementType;
    power: number;
    extraAction: boolean;  // true = +1アクション効果
    comboTag: ComboTag;
}

const i = (id: string, name: string, element: ElementType, power: number, extraAction: boolean, comboTag: ComboTag): Item =>
    ({ id, name, element, power, extraAction, comboTag });

export const ITEMS: Record<string, Item> = {
    fire_s:      i('fire_s',      '炎の石',   'fire',    3, false, null),
    fire_chain:  i('fire_chain',  '連鎖炎石', 'fire',    3, true,  'blaze'),
    water_s:     i('water_s',     '水晶球',   'water',   4, false, null),
    water_chain: i('water_chain', '連鎖水晶', 'water',   3, true,  'storm'),
    thunder_s:   i('thunder_s',   '雷符',     'thunder', 2, false, null),
    thunder_chain: i('thunder_chain', '連鎖雷符', 'thunder', 2, true, 'storm'),
    poison_s:    i('poison_s',    '毒芽',     'poison',  1, false, null),
    poison_chain: i('poison_chain', '連鎖毒芽', 'poison', 1, true,  'blaze'),
    fire_l:      i('fire_l',      '大火炎石', 'fire',    5, false, 'blaze'),
    water_l:     i('water_l',     '濁流',     'water',   6, false, 'storm'),
    thunder_l:   i('thunder_l',   '落雷',     'thunder', 4, false, 'storm'),
    poison_l:    i('poison_l',    '猛毒',     'poison',  3, false, 'plague'),
    heal:          i('heal',          '回復草',   'heal',    7, false, null),
    bomb:          i('bomb',          '爆薬',     'fire',    8, false, 'blaze'),
    storm_card:    i('storm_card',    '嵐珠',     'water',   7, false, 'storm'),
    rot:           i('rot',           '腐食石',   'poison',  7, false, 'plague'),
    thunder_surge: i('thunder_surge', '雷霆符',   'thunder', 4, true,  'surge'),
    water_tide:    i('water_tide',    '霧晶',     'water',   4, true,  'tide'),
    heal_tide:     i('heal_tide',     '連鎖回復', 'heal',    3, true,  'tide'),
    thunder_l2:    i('thunder_l2',    '大落雷',   'thunder', 6, false, 'surge'),
};

// 毎回固定の8枚（各属性の基本カード＋連鎖カード）
const FIXED_STARTER_IDS: string[] = [
    'fire_s', 'fire_chain',
    'water_s', 'water_chain',
    'thunder_s', 'thunder_chain',
    'poison_s', 'poison_chain',
];

// ランダム抽選プール（シャッフルして8枚選ぶ）
const RANDOM_STARTER_POOL: string[] = [
    'fire_chain',
    'fire_l', 'water_l', 'thunder_l', 'poison_l',
    'heal', 'heal',
    'bomb', 'storm_card', 'rot',
    'thunder_surge', 'water_tide', 'heal_tide', 'thunder_l2',
];

export function getRandomInitialBagIds(): string[] {
    const pool = [...RANDOM_STARTER_POOL].sort(() => Math.random() - 0.5);
    return [...FIXED_STARTER_IDS, ...pool.slice(0, 8)];
}

// Bag のデフォルト引数用（直接呼び出しは getRandomInitialBagIds を使うこと）
export const INITIAL_BAG_IDS: string[] = FIXED_STARTER_IDS;

export const REWARD_POOL_IDS: string[] = [
    'fire_chain', 'water_chain', 'thunder_chain', 'poison_chain',
    'thunder_surge', 'water_tide', 'heal_tide',
    'fire_l', 'water_l', 'thunder_l', 'poison_l', 'thunder_l2',
    'heal', 'bomb', 'storm_card', 'rot',
];

export const ELEMENT_COLORS: Record<ElementType, number> = {
    fire:    0xff4422,
    water:   0x2288ff,
    thunder: 0xffdd00,
    poison:  0x88dd00,
    heal:    0x44ff88,
};

export const ELEMENT_LABELS: Record<ElementType, string> = {
    fire:    '火',
    water:   '水',
    thunder: '雷',
    poison:  '毒',
    heal:    '回',
};

export const COMBO_TAG_LABELS: Record<NonNullable<ComboTag>, string> = {
    blaze:  '◆',
    storm:  '★',
    plague: '●',
    surge:  '▲',
    tide:   '◇',
};

export function cardDesc(item: Item): string {
    switch (item.element) {
        case 'fire':    return `${item.power}ダメージ`;
        case 'water':   return `HP+${item.power}回復`;
        case 'thunder': return `${item.power}ダメージ`;
        case 'poison':  return `毒+${item.power}スタック`;
        case 'heal':    return `HP+${item.power}回復`;
    }
}
