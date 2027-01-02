import { SequenceUtil } from "./SequenceUtil";

const START = Date.parse('2026-08-22T00:00:00Z');
const DAY = 24 * 3600000;

describe('SequenceUtil', () => {

    it('spreads the frames evenly, both ends included', () => {
        const instants = SequenceUtil.toInstants({ start: START, end: START + DAY, frames: 25 });
        expect(instants).toEqual(Array.from({ length: 25 }, (_, i) => START + i * 3600000));
    });

    it.each([2, 77, 20000])('has all of its %d frames', frames => {
        const instants = SequenceUtil.toInstants({ start: START, end: START + 30 * DAY, frames });
        expect(instants.length).toBe(frames);
        expect(instants[frames - 1]).toBe(START + 30 * DAY);
    });

    it('has no frames for an end before the start', () => {
        expect(SequenceUtil.toInstants({ start: START, end: START - 1, frames: 100 })).toEqual([]);
    });

    it('finds the frame of an instant', () => {
        const sequence = { start: 1000, end: 8777, frames: 301 };
        SequenceUtil.toInstants(sequence).forEach((instant, i) => expect(SequenceUtil.toFrame(sequence, instant)).toBe(i));
        expect(SequenceUtil.toFrame(sequence, 0)).toBe(0);
        expect(SequenceUtil.toFrame(sequence, 9999)).toBe(300);
        expect(SequenceUtil.toFrame({ ...sequence, end: 0 }, 2000)).toBe(0);
    });

});
