import { EclipseKind, LunarEclipseInfo, NextLunarEclipse, SearchLunarEclipse } from "astronomy-engine";
import { TEclipse } from "../types/IMoonView";
import { TimeUtil } from "./TimeUtil";

/**
 * a part of an eclipse, ms since epoch
 */
export interface IPeriod {
    start: number;
    end: number;
}

/**
 * an eclipse of the moon, the whole of it begins and ends with the half shadow
 */
export interface IEclipse extends IPeriod {
    kind: TEclipse;
    maximum: number;
    /**
     * part of the disc in the full shadow at the maximum, 0 to 1
     */
    covered: number;
    /**
     * while the full shadow is on the moon, undefined for a penumbral eclipse
     */
    partial?: IPeriod;
    /**
     * while the whole moon is in the full shadow
     */
    total?: IPeriod;
}

const AROUND = TimeUtil.MILLISECONDS_PER_HOUR;

const KINDS: Partial<Record<EclipseKind, TEclipse>> = {
    [EclipseKind.Penumbral]: 'penumbral',
    [EclipseKind.Partial]: 'partial',
    [EclipseKind.Total]: 'total'
};

/**
 * when the moon is eclipsed, the same for every place on earth; where its shadow is at an instant is in MoonViewUtil
 *
 * @author deprojected
 * @since 02.01.2027
 */
export class EclipseUtil {

    /**
     * the eclipses with their maximum in a range of time, in their order
     */
    static toEclipses(start: number, end: number): IEclipse[] {
        const eclipses: IEclipse[] = [];
        // the search finds full moons after an instant
        for (let info = SearchLunarEclipse(new Date(start)); info.peak.date.getTime() <= end; info = NextLunarEclipse(info.peak)) {
            eclipses.push(EclipseUtil.toEclipse(info));
        }
        return eclipses;
    }

    /**
     * the eclipse going on at an instant, or within an hour before and after it, so it stays chosen while the time is moved around it
     * @param known searched first, as the search ends a few ms earlier or later depending on where it begins, which may round to another minute
     */
    static toEclipseAt(instant: number, known: IEclipse[] = []): IEclipse | undefined {
        const isOn = ({ start, end }: IEclipse) => instant >= start - AROUND && instant <= end + AROUND;
        const eclipse = known.find(isOn) ?? EclipseUtil.toEclipse(SearchLunarEclipse(new Date(instant - TimeUtil.MILLISECONDS_PER__DAY)));
        return isOn(eclipse) ? eclipse : undefined;
    }

    /**
     * i.e. 2028-12-31 · total, or 2028-07-06 · partial, 33 %
     */
    static toText({ maximum, kind, covered }: IEclipse): string {
        const share = covered < 0.01 ? 'under 1' : Math.round(covered * 100);
        return `${new Date(maximum).toISOString().substring(0, 10)} · ${kind}${kind === 'partial' ? `, ${share} %` : ''}`;
    }

    private static toEclipse({ kind, obscuration, peak, sd_penum, sd_partial, sd_total }: LunarEclipseInfo): IEclipse {
        // full minutes, as the fields show them
        const toMinute = (instant: number) => Math.round(instant / TimeUtil.MILLISECONDS_PER_MINUTE) * TimeUtil.MILLISECONDS_PER_MINUTE;
        const toPeriod = (halfMinutes: number): IPeriod => {
            const half = halfMinutes * TimeUtil.MILLISECONDS_PER_MINUTE;
            return { start: toMinute(peak.date.getTime() - half), end: toMinute(peak.date.getTime() + half) };
        };
        return {
            ...toPeriod(sd_penum),
            kind: KINDS[kind]!,
            maximum: toMinute(peak.date.getTime()),
            covered: obscuration,
            partial: sd_partial > 0 ? toPeriod(sd_partial) : undefined,
            total: sd_total > 0 ? toPeriod(sd_total) : undefined
        };
    }

}
