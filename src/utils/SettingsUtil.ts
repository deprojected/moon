import { IObserver, TViewFrom, TViewUp } from "../types/IObserver";
import { CaptureFrameUtil } from "./CaptureFrameUtil";
import { ILabelStyle } from "./FrameInfoUtil";
import { ReliefUtil } from "./ReliefUtil";

/**
 * what is remembered in the browser, the instant is not: the app starts with the moon as it is now
 */
export interface ISettings {
    observer: IObserver;
    viewUp: TViewUp;
    viewFrom: TViewFrom;
    exaggeration: number;
    /**
     * whether the maria are named
     */
    names: boolean;
    labelStyle: ILabelStyle;
    /**
     * whether the diagram of earth, moon and sunlight is shown
     */
    orbit: boolean;
    /**
     * whether the edges of the earth's shadow are drawn while it is near the moon
     */
    shadowOutline: boolean;
    /**
     * size of captured frames, see CaptureFrameUtil.SIZES
     */
    size: string;
}

export const LABEL_SIZE_MIN = 9;
export const LABEL_SIZE_MAX = 28;

/**
 * vienna
 */
export const DEFAULT_SETTINGS: ISettings = {
    observer: { lat: 48.21, lon: 16.36, height: 170 },
    viewUp: 'north',
    viewFrom: 'place',
    exaggeration: ReliefUtil.EXAGGERATION_DEFAULT,
    names: false,
    labelStyle: { size: 13, color: 0xe6e6e6, opacity: 0.9 },
    orbit: false,
    shadowOutline: false,
    size: CaptureFrameUtil.DEFAULT_SIZE.id
};

/**
 * the settings in local storage, under keys moon.<name>.v1 as in the globe app
 *
 * @author deprojected
 * @since 01.01.2027
 */
export class SettingsUtil {

    private static readonly KEY = 'moon.settings.v1';

    static load(): ISettings {
        try {
            return SettingsUtil.sanitize(JSON.parse(window.localStorage.getItem(SettingsUtil.KEY) ?? 'null'));
        } catch {
            return DEFAULT_SETTINGS;
        }
    }

    static save(settings: ISettings): void {
        try {
            window.localStorage.setItem(SettingsUtil.KEY, JSON.stringify(settings));
        } catch (error) {
            console.warn('the settings could not be stored', error);
        }
    }

    /**
     * anything unusable is replaced by its default
     */
    static sanitize(stored: unknown): ISettings {
        const { observer, viewUp, viewFrom, exaggeration, names, labelStyle, orbit, shadowOutline, size } = (stored ?? {}) as { [K in keyof ISettings]?: unknown };
        const { lat, lon, height } = (observer ?? {}) as { [K in keyof IObserver]?: unknown };
        const label = (labelStyle ?? {}) as { [K in keyof ILabelStyle]?: unknown };
        const inRange = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && value >= min && value <= max;
        return {
            observer: inRange(lat, -90, 90) && inRange(lon, -180, 180) ? { lat, lon, height: inRange(height, -500, 9000) ? height : 0 } : DEFAULT_SETTINGS.observer,
            viewUp: viewUp === 'north' || viewUp === 'sky' ? viewUp : DEFAULT_SETTINGS.viewUp,
            viewFrom: viewFrom === 'center' ? viewFrom : DEFAULT_SETTINGS.viewFrom,
            exaggeration: inRange(exaggeration, ReliefUtil.EXAGGERATION_MIN, ReliefUtil.EXAGGERATION_MAX) ? exaggeration : DEFAULT_SETTINGS.exaggeration,
            names: names === true,
            labelStyle: {
                size: inRange(label.size, LABEL_SIZE_MIN, LABEL_SIZE_MAX) ? label.size : DEFAULT_SETTINGS.labelStyle.size,
                color: inRange(label.color, 0, 0xffffff) ? Math.round(label.color) : DEFAULT_SETTINGS.labelStyle.color,
                opacity: inRange(label.opacity, 0, 1) ? label.opacity : DEFAULT_SETTINGS.labelStyle.opacity
            },
            orbit: orbit === true,
            shadowOutline: shadowOutline === true,
            size: CaptureFrameUtil.toSize(typeof size === 'string' ? size : undefined).id
        };
    }

}
