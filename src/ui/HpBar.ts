import Phaser from 'phaser';

export class HpBar {
    private bar: Phaser.GameObjects.Rectangle;
    private label: Phaser.GameObjects.Text;
    private max: number;

    constructor(
        scene: Phaser.Scene,
        x: number, y: number,
        width: number, height: number,
        color: number,
        maxHp: number,
    ) {
        this.max = maxHp;
        scene.add.rectangle(x, y, width, height, 0x333333).setOrigin(0, 0);
        this.bar = scene.add.rectangle(x, y, width, height, color).setOrigin(0, 0);
        // HP値をバーの右上に右揃えで表示（バーの外にはみ出さない）
        this.label = scene.add.text(x + width, y - 1, '', {
            fontSize: '11px', color: '#cccccc', fontFamily: 'monospace',
        }).setOrigin(1, 1);
        this.update(maxHp);
    }

    update(currentHp: number): void {
        const ratio = Math.max(0, currentHp / this.max);
        this.bar.setScale(ratio, 1);
        this.label.setText(`${currentHp}/${this.max}`);
    }
}
