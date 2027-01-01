import { MoonViewUtil } from "./MoonViewUtil";
import { SequenceUtil } from "./SequenceUtil";

const VIENNA = { lat: 48.21, lon: 16.36, height: 170 };
const START = Date.parse('2026-08-22T00:00:00Z');
const DAY = 24 * 3600000;

describe('SequenceUtil', () => {

    it('includes both ends', () => {
        const instants = SequenceUtil.toInstants({ start: START, end: START + DAY, stepMinutes: 60, skipBelow: false }, VIENNA)!;
        expect(instants.length).toBe(25);
        expect(instants[24]).toBe(START + DAY);
    });

    it('leaves out the time below the horizon', () => {
        const instants = SequenceUtil.toInstants({ start: START, end: START + DAY, stepMinutes: 10, skipBelow: true }, VIENNA)!;
        expect(instants.length).toBeGreaterThan(20);
        expect(instants.length).toBeLessThan(144);
        instants.forEach(instant => expect(MoonViewUtil.toView(instant, VIENNA, 'sky').altitude).toBeGreaterThanOrEqual(0));
    });

    it('has no frames for an end before the start, and refuses too many', () => {
        expect(SequenceUtil.toInstants({ start: START, end: START - 1, stepMinutes: 1, skipBelow: false }, VIENNA)).toEqual([]);
        expect(SequenceUtil.toInstants({ start: START, end: START + 365 * DAY, stepMinutes: 1, skipBelow: true }, VIENNA)).toBeUndefined();
    });

});
