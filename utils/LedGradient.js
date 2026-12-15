// Vendor
import { gsap } from 'gsap';

// Moving gradient on the cabinet's two LED strips, between two colours (the
// selected game's `colors.first` and `colors.secondary`). It is lit at once,
// no fill, and keeps moving until another gradient replaces it or stop().
//
// The strips are treated as one path, in the same direction as the launcher's
// idle rainbow: left strip bottom -> top, then right strip top -> bottom
// (index 0 is the top of both strips; the 11 buttons sit between them on the
// launcher's path, kept here as a gap so the motion stays continuous).
//
// The launcher lifts every colour it receives to full brightness (see its
// utils/ledColor.js), so the gradient only blends hue between the two
// colours, it never dims.

const SETTINGS = {
    ledsPerWave: 51, // first -> secondary -> first over one strip
    periodMs: 4000, // time for the gradient to move one wave
    frameMs: 33, // ~30 fps
    buttonsGap: 11,
};

const context = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;

// Any CSS colour -> [r, g, b]. The canvas normalises it to #rrggbb (opaque)
// or rgba(...).
function parseColor(color) {
    if (!context) return [0, 0, 0];
    context.fillStyle = '#000000';
    context.fillStyle = color;
    const value = context.fillStyle;
    if (value.startsWith('#')) return [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16));
    return value.match(/[\d.]+/g).slice(0, 3).map(Number);
}

class LedGradient {
    constructor() {
        this._axis = null;
        this._colors = null;
        this._sent = new Map();
        this._start = 0;
        this._last = 0;
        this._tick = this._tick.bind(this);
    }

    /**
     * Public
     */
    play(axis, first, secondary) {
        this._axis = axis;
        this._colors = [parseColor(first), parseColor(secondary || first)];
        if (!this._isPlaying) {
            this._start = performance.now();
            this._sent.clear();
            gsap.ticker.add(this._tick);
            this._isPlaying = true;
        }
        // Paint right away, without waiting for the next frame.
        this._last = -Infinity;
        this._tick();
    }

    stop() {
        if (!this._isPlaying) return;
        gsap.ticker.remove(this._tick);
        this._isPlaying = false;
        this._sent.clear();
    }

    /**
     * Private
     */
    _tick() {
        const now = performance.now();
        if (now - this._last < SETTINGS.frameMs) return;
        this._last = now;

        const groups = this._axis?.ledManager?.ledGroups;
        if (!groups || groups.length < 2) return;

        const [left, right] = groups;
        const shift = (now - this._start) / SETTINGS.periodMs;

        left.leds.forEach((led, i) => this._paint(led, left.leds.length - 1 - i, shift));
        right.leds.forEach((led, i) => this._paint(led, left.leds.length + SETTINGS.buttonsGap + i, shift));
    }

    _paint(led, position, shift) {
        const [a, b] = this._colors;
        const k = 0.5 - 0.5 * Math.cos(2 * Math.PI * (position / SETTINGS.ledsPerWave - shift));
        const color = `rgb(${a.map((c, j) => Math.round(c + (b[j] - c) * k)).join(',')})`;
        if (this._sent.get(led) === color) return;
        this._sent.set(led, color);
        led.setColor(color);
    }
}

export default new LedGradient();
