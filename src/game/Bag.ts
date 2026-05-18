import type { Item } from '../data/items';
import { ITEMS, INITIAL_BAG_IDS } from '../data/items';

export class Bag {
    private items: Item[];   // 山札
    private pile: Item[];    // 捨て札

    constructor(ids?: string[]) {
        const source = ids ?? INITIAL_BAG_IDS;
        this.items = source.map(id => ({ ...ITEMS[id] }));
        this.pile = [];
        this.shuffle();
    }

    shuffle(): void {
        for (let i = this.items.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.items[i], this.items[j]] = [this.items[j], this.items[i]];
        }
    }

    draw(): Item | null {
        if (this.items.length === 0) {
            if (this.pile.length === 0) return null;
            // 捨て札をシャッフルして山札へ
            this.items = [...this.pile];
            this.pile = [];
            this.shuffle();
        }
        return this.items.pop() ?? null;
    }

    drawMultiple(n: number): Item[] {
        const drawn: Item[] = [];
        for (let i = 0; i < n; i++) {
            const item = this.draw();
            if (item) drawn.push(item);
        }
        return drawn;
    }

    discard(item: Item): void {
        this.pile.push({ ...item });
    }

    discardAll(items: Item[]): void {
        for (const item of items) this.pile.push({ ...item });
    }

    add(item: Item): void {
        this.pile.push({ ...item });
    }

    remove(index: number): void {
        this.items.splice(index, 1);
    }

    get count(): number {
        return this.items.length;
    }

    get discardCount(): number {
        return this.pile.length;
    }

    get all(): Item[] {
        return [...this.items, ...this.pile];
    }

    toIds(): string[] {
        return [...this.items, ...this.pile].map(i => i.id);
    }
}
