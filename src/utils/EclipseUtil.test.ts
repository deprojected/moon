import { EclipseUtil } from "./EclipseUtil";
import { MoonViewUtil } from "./MoonViewUtil";

/**
 * NASA's decade table of lunar eclipses (https://eclipse.gsfc.nasa.gov/LEdecade/LEdecade2021.html)
 * greatest eclipse in terrestrial time, kind, minutes of the partial and the total phase
 */
const NASA: [string, string, number, number][] = [
    ['2025-03-14T06:59:56Z', 'total', 218, 65],
    ['2025-09-07T18:12:58Z', 'total', 209, 82],
    ['2026-03-03T11:34:52Z', 'total', 207, 58],
    ['2026-08-28T04:14:04Z', 'partial', 198, 0],
    ['2027-02-20T23:14:06Z', 'penumbral', 0, 0],
    ['2027-07-18T16:04:09Z', 'penumbral', 0, 0],
    ['2027-08-17T07:14:59Z', 'penumbral', 0, 0],
    ['2028-01-12T04:14:13Z', 'partial', 56, 0],
    ['2028-07-06T18:20:57Z', 'partial', 141, 0],
    ['2028-12-31T16:53:15Z', 'total', 209, 71],
    ['2029-06-26T03:23:22Z', 'total', 220, 102],
    ['2029-12-20T22:43:12Z', 'total', 213, 54]
];
const MINUTE = 60000;
/**
 * terrestrial time is ahead of utc
 */
const TERRESTRIAL_MILLIS = 69000;
const PLACE = { lat: 48.21, lon: 16.36, height: 0 };

describe('EclipseUtil', () => {

    const eclipses = EclipseUtil.toEclipses(Date.parse('2025-01-01T00:00:00Z'), Date.parse('2030-01-01T00:00:00Z'));

    it('finds the eclipses of the table of NASA, at the same time and as long', () => {
        expect(eclipses.map(({ kind }) => kind)).toEqual(NASA.map(([, kind]) => kind));
        eclipses.forEach(({ maximum, partial, total }, i) => {
            const [greatest, , partialMinutes, totalMinutes] = NASA[i];
            expect(Math.abs(maximum - Date.parse(greatest) + TERRESTRIAL_MILLIS)).toBeLessThanOrEqual(1.5 * MINUTE);
            expect(Math.abs((partial ? partial.end - partial.start : 0) / MINUTE - partialMinutes)).toBeLessThanOrEqual(3);
            expect(Math.abs((total ? total.end - total.start : 0) / MINUTE - totalMinutes)).toBeLessThanOrEqual(3);
        });
    });

    it('goes with the shadow on the moon', () => {
        const toPhase = (instant: number) => MoonViewUtil.toView(instant, PLACE, 'north').shadow?.eclipse;
        eclipses.forEach(({ start, end, partial, total, maximum, kind }) => {
            expect(toPhase(maximum)).toBe(kind);
            ([[{ start, end }, undefined, 'penumbral'], [partial, 'penumbral', 'partial'], [total, 'partial', 'total']] as const).forEach(([period, outside, inside]) => {
                if (period) {
                    expect(toPhase(period.start - 4 * MINUTE)).toBe(outside);
                    expect(toPhase(period.start + 4 * MINUTE)).toBe(inside);
                    expect(toPhase(period.end - 4 * MINUTE)).toBe(inside);
                    expect(toPhase(period.end + 4 * MINUTE)).toBe(outside);
                }
            });
        });
    });

    it('knows the eclipse going on, from an hour before to an hour after it', () => {
        eclipses.forEach(eclipse => {
            [eclipse.start - 60 * MINUTE, eclipse.start, eclipse.maximum, eclipse.end, eclipse.end + 60 * MINUTE].forEach(instant => expect(EclipseUtil.toEclipseAt(instant, eclipses)).toBe(eclipse));
            // the panel only searches while the shadow is near
            [eclipse.start - 60 * MINUTE, eclipse.end + 60 * MINUTE].forEach(instant => expect(MoonViewUtil.toView(instant, PLACE, 'north').shadow).toBeDefined());
            expect(Math.abs(EclipseUtil.toEclipseAt(eclipse.maximum)!.maximum - eclipse.maximum)).toBeLessThanOrEqual(MINUTE);
            expect(EclipseUtil.toEclipseAt(eclipse.start - 62 * MINUTE, eclipses)).toBeUndefined();
            expect(EclipseUtil.toEclipseAt(eclipse.end + 62 * MINUTE, eclipses)).toBeUndefined();
        });
    });

    it('is written with its day and kind', () => {
        expect(eclipses.slice(-5, -2).map(EclipseUtil.toText)).toEqual(['2028-01-12 · partial, 3 %', '2028-07-06 · partial, 33 %', '2028-12-31 · total']);
    });

});
