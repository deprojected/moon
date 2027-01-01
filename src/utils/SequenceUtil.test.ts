import { MoonViewUtil } from "./MoonViewUtil";
import { SequenceUtil } from "./SequenceUtil";

const VIENNA = { lat: 48.21, lon: 16.36, height: 170 };
const START = Date.parse('2026-08-22T00:00:00Z');
const DAY = 24 * 3600000;

describe('SequenceUtil', () => {

    const isUp = (instant: number) => MoonViewUtil.toView(instant, VIENNA, 'sky').altitude >= 0;

    it('spreads the frames evenly, both ends included', () => {
        const instants = SequenceUtil.toInstants({ start: START, end: START + DAY, frames: 25, skipBelow: false }, VIENNA);
        expect(instants).toEqual(Array.from({ length: 25 }, (_, i) => START + i * 3600000));
    });

    it.each([[1, 2], [1, 300], [3, 1000], [30, 777], [800, 500]])('has all its frames while the moon is up, %d days, %d frames', (days, frames) => {
        const instants = SequenceUtil.toInstants({ start: START, end: START + days * DAY, frames, skipBelow: true }, VIENNA);
        expect(instants.length).toBe(frames);
        expect(instants.every(isUp)).toBe(true);
        expect(instants.every((instant, i) => i === 0 || instant > instants[i - 1])).toBe(true);
    });

    it('keeps the same step while the moon is up, and leaves out the time between', () => {
        const instants = SequenceUtil.toInstants({ start: START, end: START + 3 * DAY, frames: 1000, skipBelow: true }, VIENNA);
        const steps = instants.slice(1).map((instant, i) => instant - instants[i]);
        const step = Math.min(...steps);
        const gaps = steps.filter(s => s > step + 2);
        expect(gaps.length).toBeGreaterThanOrEqual(2);
        expect(gaps.length).toBeLessThanOrEqual(4);
        gaps.forEach(gap => expect(gap).toBeGreaterThan(6 * 3600000));
    });

    it('has no frames for an end before the start, or if the moon is never up', () => {
        expect(SequenceUtil.toInstants({ start: START, end: START - 1, frames: 100, skipBelow: false }, VIENNA)).toEqual([]);
        const below = Array.from({ length: 24 }, (_, i) => START + i * 3600000).find(instant => !isUp(instant) && !isUp(instant + 3600000))!;
        expect(SequenceUtil.toInstants({ start: below, end: below + 3600000, frames: 100, skipBelow: true }, VIENNA)).toEqual([]);
    });

});
