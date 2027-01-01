import { IObserver } from "../types/IObserver";
import { MoonViewUtil } from "./MoonViewUtil";

/**
 * a range of time to be shown in a video
 */
export interface ISequence {
    start: number;
    end: number;
    /**
     * time between two frames in minutes
     */
    stepMinutes: number;
    /**
     * leave out the time the moon is below the horizon
     */
    skipBelow: boolean;
}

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
     * the instants of the frames, both ends included, undefined if there would be more than MAX_FRAMES
     */
    static toInstants(sequence: ISequence, observer: IObserver): number[] | undefined {
        const { start, end, stepMinutes, skipBelow } = sequence;
        const step = stepMinutes * 60000;
        if (!(step > 0) || end < start) {
            return [];
        }
        const count = Math.floor((end - start) / step) + 1;
        if (count > SequenceUtil.MAX_FRAMES) {
            return undefined;
        }
        const instants = Array.from({ length: count }, (_, i) => start + i * step);
        return skipBelow ? instants.filter(instant => MoonViewUtil.toView(instant, observer, 'sky').altitude >= 0) : instants;
    }

    /**
     * name of a file without its ending, i.e. moon_20270101-180000, local time
     */
    static toFileName(date: Date): string {
        const pad = (value: number) => value.toString().padStart(2, '0');
        return `moon_${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
    }

}
