/**
 * a range of time to be shown in a video
 */
export interface ISequence {
    start: number;
    end: number;
    /**
     * number of frames in the video, spread evenly over the range
     */
    frames: number;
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
     * the instants of the frames, both ends included
     */
    static toInstants({ start, end, frames }: ISequence): number[] {
        if (end <= start || frames < 2) {
            return [];
        }
        return Array.from({ length: frames }, (_, i) => Math.round(start + (end - start) * i / (frames - 1)));
    }

    /**
     * the frame closest to an instant, the first or the last one for an instant outside the range
     */
    static toFrame({ start, end, frames }: ISequence, instant: number): number {
        if (end <= start || frames < 2) {
            return 0;
        }
        return Math.round(Math.max(0, Math.min(1, (instant - start) / (end - start))) * (frames - 1));
    }

    /**
     * name of a file without its ending, i.e. moon_20270101-180000, local time
     */
    static toFileName(date: Date): string {
        const pad = (value: number) => value.toString().padStart(2, '0');
        return `moon_${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
    }

}
