/**
 * Sound Engine for Number Guessing Game
 * Procedural Web Audio API synthesizer (No external audio files needed)
 */
class SoundEngine {
    constructor() {
        this.ctx = null;
        this.isMuted = localStorage.getItem('ng_sound_muted') === 'true';
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    toggleMute() {
        this.isMuted = !this.isMuted;
        localStorage.setItem('ng_sound_muted', this.isMuted);
        return this.isMuted;
    }

    playTone(freq, type = 'sine', duration = 0.15, gainVal = 0.15, startTimeOffset = 0) {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;

        try {
            const now = this.ctx.currentTime + startTimeOffset;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);

            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(gainVal, now + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now);
            osc.stop(now + duration + 0.05);
        } catch (e) {}
    }

    playClick() { this.playTone(600, 'sine', 0.05, 0.08); }

    playHigher() {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;
        try {
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(320, now);
            osc.frequency.exponentialRampToValueAtTime(560, now + 0.18);
            gain.gain.setValueAtTime(0.01, now);
            gain.gain.linearRampToValueAtTime(0.18, now + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.25);
        } catch (e) {}
    }

    playLower() {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;
        try {
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(560, now);
            osc.frequency.exponentialRampToValueAtTime(300, now + 0.18);
            gain.gain.setValueAtTime(0.01, now);
            gain.gain.linearRampToValueAtTime(0.18, now + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.25);
        } catch (e) {}
    }

    playError() { this.playTone(160, 'sawtooth', 0.2, 0.15); }

    playHint() {
        [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
            this.playTone(freq, 'sine', 0.25, 0.12, idx * 0.07);
        });
    }

    playVictory() {
        const melody = [
            { f: 523.25, d: 0.15, offset: 0 },
            { f: 659.25, d: 0.15, offset: 0.12 },
            { f: 783.99, d: 0.15, offset: 0.24 },
            { f: 1046.50, d: 0.45, offset: 0.38 },
            { f: 880.00, d: 0.15, offset: 0.60 },
            { f: 1046.50, d: 0.65, offset: 0.74 }
        ];
        melody.forEach(n => {
            this.playTone(n.f, 'triangle', n.d, 0.2, n.offset);
        });
    }

    playDefeat() {
        const melody = [
            { f: 392.00, d: 0.25, offset: 0 },
            { f: 370.00, d: 0.25, offset: 0.2 },
            { f: 349.23, d: 0.30, offset: 0.4 },
            { f: 311.13, d: 0.55, offset: 0.65 }
        ];
        melody.forEach(n => this.playTone(n.f, 'sawtooth', n.d, 0.12, n.offset));
    }
}

window.soundEngine = new SoundEngine();