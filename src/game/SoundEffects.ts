export class SoundEffects {
    private ctx: AudioContext;
    private master: GainNode;

    constructor(ctx: AudioContext) {
        this.ctx = ctx;
        this.master = ctx.createGain();
        this.master.gain.value = 0.65;
        this.master.connect(ctx.destination);
    }

    private get t(): number { return this.ctx.currentTime; }

    /**
     * オシレーター1音: attack でフェードイン → decay でフェードアウト
     * freqEnd を指定すると周波数をスイープする
     */
    private osc(
        freq: number,
        type: OscillatorType,
        vol: number,
        attack: number,
        decay: number,
        startAt = 0,
        freqEnd?: number,
    ): void {
        const t = this.t + startAt;
        const node = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        node.connect(gain);
        gain.connect(this.master);
        node.type = type;
        node.frequency.setValueAtTime(freq, t);
        if (freqEnd !== undefined) {
            node.frequency.exponentialRampToValueAtTime(freqEnd, t + attack + decay);
        }
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(vol, t + attack);
        gain.gain.exponentialRampToValueAtTime(0.001, t + attack + decay);
        node.start(t);
        node.stop(t + attack + decay + 0.05);
    }

    /**
     * ノイズ生成: フィルタータイプ・周波数を指定
     * filterFreqEnd を指定するとフィルター周波数をスイープ（ウォッシュ効果）
     */
    private noise(
        filterType: BiquadFilterType,
        filterFreq: number,
        vol: number,
        attack: number,
        decay: number,
        startAt = 0,
        filterFreqEnd?: number,
    ): void {
        const t = this.t + startAt;
        const size = Math.floor(this.ctx.sampleRate * (attack + decay + 0.05));
        const buf = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;

        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.setValueAtTime(filterFreq, t);
        if (filterFreqEnd !== undefined) {
            filter.frequency.exponentialRampToValueAtTime(filterFreqEnd, t + attack + decay);
        }
        const gain = this.ctx.createGain();
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.master);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(vol, t + attack);
        gain.gain.exponentialRampToValueAtTime(0.001, t + attack + decay);
        src.start(t);
        src.stop(t + attack + decay + 0.05);
    }

    /** 和音を鳴らすヘルパー */
    private chord(
        frequencies: number[],
        type: OscillatorType,
        vol: number,
        attack: number,
        decay: number,
        startAt = 0,
    ): void {
        frequencies.forEach(f => this.osc(f, type, vol, attack, decay, startAt));
    }

    // ──────────────────────────────────────────────
    // 各効果音
    // ──────────────────────────────────────────────

    /** カード使用：空気を切るような鋭い音 */
    cardUse(): void {
        this.noise('bandpass', 4000, 0.35, 0.003, 0.07, 0, 1200);
        this.osc(280, 'sine', 0.18, 0.003, 0.09, 0, 180);
    }

    /** 爆発コンボ（火＋毒）：ズシンとした低音爆発 */
    explosion(): void {
        // サブベース（地鳴り）
        this.osc(55, 'sine', 0.7, 0.005, 0.65, 0, 28);
        // 爆発ノイズ本体
        this.noise('lowpass', 300, 0.9, 0.005, 0.5);
        // 中域の鋭さ
        this.noise('bandpass', 900, 0.5, 0.003, 0.18);
        // 高域トランジェント
        this.osc(700, 'sawtooth', 0.35, 0.001, 0.07, 0, 90);
    }

    /** 感電コンボ（水＋雷）：ビリッとした電撃音 */
    electro(): void {
        // メインzap（高→低スイープ）
        this.osc(1400, 'sawtooth', 0.45, 0.001, 0.28, 0, 70);
        // 電気ノイズ
        this.noise('highpass', 2500, 0.35, 0.001, 0.18);
        // 余韻（電圧が残る感じ）
        this.osc(180, 'square', 0.12, 0.02, 0.3, 0.05, 90);
        // 高周波スパーク
        this.noise('bandpass', 6000, 0.2, 0.001, 0.08, 0.02);
    }

    /** 蒸気コンボ（火＋水）：シューッという勢いのある蒸気音 */
    steam(): void {
        // 蒸気ノイズ（低域→高域にスイープ）
        this.noise('bandpass', 300, 0.5, 0.04, 0.65, 0, 2800);
        // 高周波の吹き出し感
        this.noise('highpass', 3000, 0.2, 0.02, 0.3, 0.1);
        // ほんのり温かいトーン
        this.osc(180, 'sine', 0.1, 0.08, 0.5, 0.05);
    }

    /** 拡散コンボ（毒＋雷）：不気味に広がる毒霧 */
    spread(): void {
        // ゆっくり広がる不協和音
        this.osc(160, 'sine', 0.22, 0.03, 0.45);
        this.osc(213, 'sine', 0.18, 0.03, 0.5, 0.06);
        this.osc(267, 'sine', 0.14, 0.03, 0.45, 0.12);
        this.osc(320, 'sine', 0.1,  0.03, 0.4,  0.18);
        // 毒ノイズ（くぐもった感じ）
        this.noise('lowpass', 700, 0.25, 0.02, 0.5, 0.04);
    }

    /** HP回復：明るい和音のベル音 */
    heal(): void {
        // Cmaj7コード（C-E-G-B）を時差で鳴らす
        const freqs = [523, 659, 784, 988];
        freqs.forEach((f, i) => {
            // 基音
            this.osc(f, 'sine', 0.22, 0.008, 0.55, i * 0.07);
            // 倍音（ベルの輝き）
            this.osc(f * 2, 'sine', 0.07, 0.008, 0.3, i * 0.07);
        });
    }

    /** ダメージを受ける：ずっしりした重い衝撃 */
    hurt(): void {
        // サブの衝撃
        this.osc(75, 'sine', 0.55, 0.001, 0.35, 0, 38);
        // 衝撃ノイズ
        this.noise('lowpass', 500, 0.65, 0.001, 0.22);
        // 中域のグランジ
        this.noise('bandpass', 1500, 0.28, 0.001, 0.12);
    }

    /** ターン終了：完全5度の決定音 */
    endTurn(): void {
        this.osc(330, 'sine', 0.22, 0.005, 0.18);
        this.osc(495, 'sine', 0.16, 0.005, 0.18, 0.09);
        this.osc(660, 'sine', 0.1,  0.005, 0.15, 0.16);
    }

    /** 勝利：C-F-G-C ファンファーレ */
    victory(): void {
        const progression = [
            { notes: [523, 659, 784],    t: 0    },  // C major
            { notes: [698, 880, 1047],   t: 0.22 },  // F major
            { notes: [784, 988, 1175],   t: 0.44 },  // G major
            { notes: [1047, 1319, 1568], t: 0.7  },  // C major high
        ];
        progression.forEach(({ notes, t }) => {
            // sine で丸みのある和音
            this.chord(notes, 'sine', 0.22, 0.01, 0.3, t);
            // triangle で倍音を追加
            this.chord(notes, 'triangle', 0.06, 0.01, 0.28, t);
        });
    }

    /** ゲームオーバー：Am-G-F-E 下降マイナー進行 */
    gameOver(): void {
        const progression = [
            { notes: [220, 262, 330], t: 0    },  // Am
            { notes: [196, 247, 294], t: 0.32 },  // G
            { notes: [175, 220, 262], t: 0.64 },  // F
            { notes: [165, 208, 247], t: 0.96 },  // E
        ];
        progression.forEach(({ notes, t }) => {
            this.chord(notes, 'sawtooth', 0.12, 0.01, 0.45, t);
            // 低オクターブのベース音
            notes.forEach(f => this.osc(f * 0.5, 'sine', 0.14, 0.01, 0.45, t));
        });
    }

    /** コンボ名に応じて効果音を振り分け */
    reactionByName(name: string): void {
        switch (name) {
            case '爆発': this.explosion(); break;
            case '感電': this.electro();   break;
            case '蒸気': this.steam();     break;
            case '拡散': this.spread();    break;
        }
    }
}
