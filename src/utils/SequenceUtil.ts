import { IObserver } from "../types/IObserver";
import { MoonViewUtil } from "./MoonViewUtil";

/**
 * a range of time to be shown in a video
 */
export interface ISequence {
    start: number;
    end: number;
    /**
     * number of frames in the video, spread evenly over the time shown
     */
    frames: number;
    /**
     * leave out the time the moon is below the horizon
     */
    skipBelow: boolean;
}

interface ISpan {
    start: number;
    end: number;
}

/**
 * time between two looks at whether the moon is up, short against its time above the horizon
 */
const SAMPLE_MILLIS = 10 * 60000;
/**
 * most looks for a range, longer ranges are sampled more coarsely
 */
const MAX_SAMPLES = 20000;
/**
 * samples further apart may miss a rising or setting in between
 */
const MAX_SAMPLE_MILLIS = 30 * 60000;

/**
 * the frames of a video
 *
 * @author deprojected
 * @since 01.01.2027
 */
export class SequenceUtil {

    /**
     * 5.5 minutes at 60 frames per second
     */
    static readonly MAX_FRAMES = 20000;

    /**
     * the instants of the frames, exactly as many as asked for, none if the moon is never up in the range
     * without the time below the horizon the frames are spread over the rest, from its beginning to its end
     */
    static toInstants(sequence: ISequence, observer: IObserver): number[] {
        const { start, end, frames, skipBelow } = sequence;
        if (end <= start || frames < 2) {
            return [];
        }
        if (!skipBelow) {
            return SequenceUtil.spread([{ start, end }], frames);
        }
        const isUp = (instant: number) => MoonViewUtil.toView(instant, observer, 'sky').altitude >= 0;
        const range = end - start;
        if (range / MAX_SAMPLES <= MAX_SAMPLE_MILLIS) {
            return SequenceUtil.spread(SequenceUtil.toSpans(start, end, isUp), frames);
        }
        // over more than a year risings and settings are not looked for, frames are picked from enough instants the moon is up
        const count = Math.max(MAX_SAMPLES, 3 * frames);
        const up = Array.from({ length: count }, (_, i) => Math.round(start + range * i / (count - 1))).filter(isUp);
        return up.length < 2 ? [] : Array.from({ length: frames }, (_, i) => up[Math.round(i * (up.length - 1) / (frames - 1))]);
    }

    /**
     * the parts of a range in which the moon is up, to the millisecond
     */
    private static toSpans(start: number, end: number, isUp: (instant: number) => boolean): ISpan[] {
        const count = Math.min(MAX_SAMPLES, Math.ceil((end - start) / SAMPLE_MILLIS));
        const spans: ISpan[] = [];
        let before = start;
        let wasUp = isUp(start);
        let from = start;
        for (let i = 1; i <= count; i++) {
            const instant = Math.round(start + (end - start) * i / count);
            const up = isUp(instant);
            if (up !== wasUp) {
                let low = before;
                let high = instant;
                while (high - low > 1) {
                    const middle = Math.floor((low + high) / 2);
                    if (isUp(middle) === wasUp) {
                        low = middle;
                    } else {
                        high = middle;
                    }
                }
                if (up) {
                    from = high;
                } else {
                    spans.push({ start: from, end: low });
                }
            }
            before = instant;
            wasUp = up;
        }
        if (wasUp) {
            spans.push({ start: from, end });
        }
        return spans;
    }

    /**
     * instants evenly spread over the spans as if there was no time between them, the first and the last at their very ends
     */
    private static spread(spans: ISpan[], frames: number): number[] {
        const total = spans.reduce((sum, span) => sum + span.end - span.start, 0);
        if (total <= 0) {
            return [];
        }
        let index = 0;
        let passed = 0;
        return Array.from({ length: frames }, (_, i) => {
            const at = total * i / (frames - 1);
            while (index < spans.length - 1 && at > passed + spans[index].end - spans[index].start) {
                passed += spans[index].end - spans[index].start;
                index++;
            }
            return Math.min(spans[index].end, Math.round(spans[index].start + at - passed));
        });
    }

    /**
     * name of a file without its ending, i.e. moon_20270101-180000, local time
     */
    static toFileName(date: Date): string {
        const pad = (value: number) => value.toString().padStart(2, '0');
        return `moon_${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
    }

}
