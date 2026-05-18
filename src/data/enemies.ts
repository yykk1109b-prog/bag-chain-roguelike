export interface EnemyData {
    id: string;
    name: string;
    hp: number;
    attack: number;
    poisonOnTurn: boolean;
    healPerTurn?: number;   // 毎ターン自己回復
    enrageHp?: number;      // このHP以下になると攻撃力1.5倍
}

export const ENEMIES: EnemyData[] = [
    {
        id: 'slime',
        name: 'スライム',
        hp: 28, attack: 7,
        poisonOnTurn: false,
    },
    {
        id: 'snake',
        name: '毒蛇',
        hp: 44, attack: 9,
        poisonOnTurn: true,
    },
    {
        id: 'golem',
        name: 'ゴーレム',
        hp: 68, attack: 11,
        poisonOnTurn: false,
    },
    {
        id: 'vampire',
        name: 'ヴァンパイア',
        hp: 55, attack: 13,
        poisonOnTurn: false,
        healPerTurn: 7,
    },
    {
        id: 'dragon',
        name: 'ドラゴン',
        hp: 92, attack: 15,
        poisonOnTurn: false,
        enrageHp: 35,
    },
];
