import { Vector3 } from "three";
import { IMoonView } from "../types/IMoonView";
import { IObserver } from "../types/IObserver";
import { MoonViewUtil } from "./MoonViewUtil";

/**
 * reference values of JPL Horizons (https://ssd.jpl.nasa.gov/horizons/), moon seen from a place on earth
 * instant, altitude, sub observer lon, lat, sub solar lon, lat, position angle of the north pole, distance in km
 */
type TReference = [string, number, number, number, number, number, number, number];

const GREENWICH: IObserver = { lat: 51.4779, lon: 0, height: 50 };
const SYDNEY: IObserver = { lat: -33.8688, lon: 151.2093, height: 50 };

const REFERENCE_GREENWICH: TReference[] = [
    ['2026-03-01T20:00:00Z', 39.73736, 4.8461, -1.669539, 24.805, 0.079903, 17.3109, 372781],
    ['2026-03-30T20:00:00Z', 34.862628, 5.451, 1.125503, 31.5457, 0.856841, 21.0597, 382241],
    ['2026-04-28T20:00:00Z', 28.483107, 5.5922, 3.829495, 37.8352, 1.399123, 22.0669, 390858],
    ['2026-05-27T20:00:00Z', 21.362206, 5.1889, 5.985201, 43.7241, 1.574429, 20.424, 397683],
    ['2026-06-25T20:00:00Z', 14.891811, 4.1986, 7.27996, 49.3463, 1.350055, 16.081, 402120],
    ['2026-07-24T20:00:00Z', 10.614557, 2.6238, 7.568601, 54.8909, 0.788162, 9.2747, 403961],
    ['2026-08-22T20:00:00Z', 9.590044, 0.534, 6.852332, 60.5687, 0.027049, 1.0045, 403408],
    ['2026-09-20T20:00:00Z', 11.910011, -1.9044, 5.244067, 66.5707, -0.74533, -7.1589, 401024],
    ['2026-10-19T20:00:00Z', 16.683152, -4.4076, 2.944143, 73.0218, -1.327267, -13.9432, 397533],
];
const REFERENCE_SYDNEY: TReference[] = [
    ['2026-03-01T20:00:00Z', -24.000205, 3.3971, -2.326575, 24.805, 0.079903, 17.0175, 379436],
    ['2026-03-30T20:00:00Z', -24.881511, 4.0389, 0.41262, 31.5457, 0.856841, 20.9283, 388568],
    ['2026-04-28T20:00:00Z', -25.394839, 4.2583, 2.956707, 37.8352, 1.399123, 22.061, 396648],
    ['2026-05-27T20:00:00Z', -24.770201, 3.9876, 4.892498, 43.7241, 1.574429, 20.5002, 402704],
    ['2026-06-25T20:00:00Z', -23.306678, 3.2041, 5.957488, 49.3463, 1.350055, 16.2041, 406316],
    ['2026-07-24T20:00:00Z', -22.430787, 1.9177, 6.052568, 54.8909, 0.788162, 9.4182, 407606],
    ['2026-08-22T20:00:00Z', -23.8148, 0.1809, 5.218514, 60.5687, 0.027049, 1.1386, 407085],
    ['2026-09-20T20:00:00Z', -28.407907, -1.8798, 3.599699, 66.5707, -0.74533, -7.0716, 405415],
    ['2026-10-19T20:00:00Z', -35.99037, -4.029, 1.411661, 73.0218, -1.327267, -13.9281, 403153],
];

const toDifference = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

describe('MoonViewUtil', () => {

    describe.each([
        ['greenwich', GREENWICH, REFERENCE_GREENWICH],
        ['sydney', SYDNEY, REFERENCE_SYDNEY]
    ] as [string, IObserver, TReference[]][])('matches JPL Horizons in %s', (_name, observer, references) => {

        it.each(references)('%s', (time, altitude, lon, lat, sunLon, sunLat, poleAngle, distanceKm) => {
            const view = MoonViewUtil.toView(Date.parse(time), observer, 'north');
            expect(toDifference(view.subObserver.lon, lon)).toBeLessThan(0.05);
            expect(toDifference(view.subObserver.lat, lat)).toBeLessThan(0.05);
            expect(toDifference(view.subSolar.lon, sunLon)).toBeLessThan(0.05);
            expect(toDifference(view.subSolar.lat, sunLat)).toBeLessThan(0.05);
            expect(toDifference(view.poleAngle, poleAngle)).toBeLessThan(0.05);
            expect(toDifference(view.altitude, altitude)).toBeLessThan(0.05);
            // horizons gives the distance to where the moon was when its light left, which differs by up to about 40 km, 0.01 percent of the size of the disc
            expect(Math.abs(view.distanceKm - distanceKm)).toBeLessThan(80);
        });

    });

    describe.each(['sky', 'north'] as const)('in the scene, %s up', up => {

        const view = MoonViewUtil.toView(Date.parse('2026-08-22T20:00:00Z'), SYDNEY, up);

        it('the place in the middle of the disc faces the observer', () => {
            const middle = MoonViewUtil.toPosition(view.subObserver.lat, view.subObserver.lon, 1).applyMatrix4(view.rotation);
            expect(middle.distanceTo(new Vector3(-1, 0, 0))).toBeLessThan(1e-9);
        });

        it('the sub solar place faces the light', () => {
            const lit = MoonViewUtil.toPosition(view.subSolar.lat, view.subSolar.lon, 1).applyMatrix4(view.rotation);
            expect(lit.distanceTo(view.sunDirection)).toBeLessThan(1e-9);
        });

        it('turns without mirroring', () => {
            expect(view.rotation.determinant()).toBeCloseTo(1, 9);
        });

    });

    it('the moon stands upright in london and upside down in sydney', () => {
        // around the highest point of the moon at each place
        const highest = (observer: IObserver) => Array.from({ length: 24 * 6 }, (_, i) => MoonViewUtil.toView(Date.parse('2026-08-22T00:00:00Z') + i * 600000, observer, 'sky'))
            .reduce((a, b) => b.altitude > a.altitude ? b : a);
        expect(Math.abs(highest(GREENWICH).poleAngle)).toBeLessThan(30);
        expect(Math.abs(highest(SYDNEY).poleAngle)).toBeGreaterThan(150);
    });

    it('in the northern hemisphere the rising moon leans to the left and the setting one to the right', () => {
        const tilts = Array.from({ length: 24 * 6 }, (_, i) => Date.parse('2026-08-22T00:00:00Z') + i * 600000)
            .map(instant => ({ now: MoonViewUtil.toView(instant, GREENWICH, 'sky'), next: MoonViewUtil.toView(instant + 600000, GREENWICH, 'sky'), north: MoonViewUtil.toView(instant, GREENWICH, 'north') }))
            .filter(({ now }) => now.altitude > 0 && now.altitude < 5)
            .map(({ now, next, north }) => ({ rising: next.altitude > now.altitude, tilt: ((now.poleAngle - north.poleAngle + 540) % 360) - 180 }));
        expect(tilts.some(t => t.rising)).toBe(true);
        expect(tilts.some(t => !t.rising)).toBe(true);
        tilts.forEach(t => expect(t.rising ? t.tilt : -t.tilt).toBeGreaterThan(10));
    });

    // instants of the phases from the almanac, to the minute
    it.each([['2026-12-17T05:43Z', 90], ['2026-12-24T01:28Z', 180]])('knows the phase at %s', (time, angle) => {
        expect(MoonViewUtil.toView(Date.parse(time), { lat: 0, lon: 0, height: 0 }, 'north').phaseAngle).toBeCloseTo(angle, 0);
    });

    it('turns the place from noon to the evening', () => {
        const toAngle = (time: string) => MoonViewUtil.toView(Date.parse(time), { lat: 51.48, lon: 0, height: 0 }, 'north').placeAngle;
        // the sun is up to 4° ahead of or behind the clock
        expect(Math.abs((toAngle('2026-12-17T12:00Z') + 180) % 360 - 180)).toBeLessThan(4.2);
        expect(Math.abs(toAngle('2026-12-17T18:00Z') - 90)).toBeLessThan(4.2);
    });

    it('sees half of the disc lit at first quarter and all of it at full moon', () => {
        const toLit = (time: string) => MoonViewUtil.toView(Date.parse(time), { lat: 0, lon: 0, height: 0 }, 'north').litPart;
        expect(toLit('2026-12-17T05:43Z')).toBeCloseTo(0.5, 1);
        expect(toLit('2026-12-24T01:28Z')).toBeGreaterThan(0.99);
    });

    describe('from the center of the earth', () => {

        const toViews = (observer: IObserver, from: 'place' | 'center') => Array.from({ length: 49 }, (_, i) => MoonViewUtil.toView(Date.parse('2026-12-10T00:00:00Z') + i * 3600000, observer, 'sky', from));
        /** how often a value turns from growing to shrinking or back */
        const countTurns = (values: number[]) => values.slice(2).filter((value, i) => (value - values[i + 1]) * (values[i + 1] - values[i]) < 0).length;

        it('has no daily wobble in distance and libration, the place has', () => {
            [(v: IMoonView) => v.distanceKm, (v: IMoonView) => v.subObserver.lon].forEach(get => {
                // one turn may be that of the month
                expect(countTurns(toViews(GREENWICH, 'center').map(get))).toBeLessThanOrEqual(1);
                expect(countTurns(toViews(GREENWICH, 'place').map(get))).toBeGreaterThanOrEqual(3);
            });
        });

        it('looks the same for all places, but for their horizon', () => {
            const [a, b] = [GREENWICH, SYDNEY].map(observer => toViews(observer, 'center')[0]);
            expect(a.subObserver).toEqual(b.subObserver);
            expect(a.poleAngle).toBe(b.poleAngle);
            expect(a.altitude).not.toBeCloseTo(b.altitude, 0);
            expect(a.altitude).toBe(toViews(GREENWICH, 'place')[0].altitude);
        });

    });

    it('has the moon go into the shadow of the earth from the half to the full shadow', () => {
        const toDepth = (time: string) => MoonViewUtil.toView(Date.parse(`2028-12-31T${time}:00Z`), GREENWICH, 'north').shadow?.depth;
        expect(toDepth('10:00')).toBeUndefined();
        // the half shadow touches the moon at 14:03, the full one at 15:07
        expect(toDepth('13:55')).toBe(0);
        expect(toDepth('14:35')).toBeCloseTo(0.5, 1);
        expect(toDepth('15:12')).toBe(1);
        expect(toDepth('16:52')).toBe(1);
        expect(toDepth('19:10')).toBeCloseTo(0.5, 1);
        expect(toDepth('19:50')).toBe(0);
    });

    describe('the closest point of the orbit', () => {

        const HOUR = 3600000;
        const views = Array.from({ length: 24 * 90 }, (_, i) => MoonViewUtil.toView(Date.parse('2026-12-01T00:00:00Z') + i * HOUR, GREENWICH, 'north', 'center'));
        const toDifference = (a: number, b: number) => Math.abs((a - b + 540) % 360 - 180);

        it('is where the moon is when it is closest', () => {
            const closest = views.filter((view, i) => i > 0 && i < views.length - 1 && view.distanceKm < views[i - 1].distanceKm && view.distanceKm <= views[i + 1].distanceKm);
            expect(closest.length).toBe(3);
            closest.forEach(view => expect(toDifference(view.phaseAngle, view.perigeeAngle)).toBeLessThan(1));
        });

        it('moves on slowly, without a jump from one orbit to the next', () => {
            views.slice(1).forEach((view, i) => expect(toDifference(view.perigeeAngle, views[i].perigeeAngle)).toBeLessThan(0.2));
        });

        it('is the same whichever instant was asked for before', () => {
            const instant = Date.parse('2026-12-15T00:00:00Z');
            const angle = MoonViewUtil.toPerigeeAngle(instant);
            MoonViewUtil.toPerigeeAngle(Date.parse('1950-06-01T00:00:00Z'));
            expect(MoonViewUtil.toPerigeeAngle(instant)).toBeCloseTo(angle, 3);
        });

    });

});
