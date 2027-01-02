import { SphereGeometry, Vector3 } from "three";
import { EarthUtil } from "./EarthUtil";

describe('EarthUtil', () => {

    it('places lie where the map is drawn on the sphere', () => {
        const { position, uv } = new SphereGeometry(1, 36, 18).attributes;
        for (let i = 0; i < position.count; i++) {
            const expected = EarthUtil.toPosition(uv.getY(i) * 180 - 90, uv.getX(i) * 360 - 180, 1);
            // at the poles three shifts the map by half a column, all longitudes are the same place there
            expect(expected.distanceTo(new Vector3().fromBufferAttribute(position, i))).toBeLessThan(1e-6);
        }
    });

    it.each([[48.21, 16.36], [-33.87, 151.21], [64.15, -21.94], [-54.8, -68.3], [0, 180]])('finds %s, %s again', (lat, lon) => {
        expect(EarthUtil.toPlace(EarthUtil.toPosition(lat, lon, 2.5))).toEqual({ lat, lon });
    });

    it('names the hemispheres', () => {
        expect(EarthUtil.toText(-33.87, 151.21)).toBe('33.87°S, 151.21°E');
        expect(EarthUtil.toText(64.15, -21.94)).toBe('64.15°N, 21.94°W');
    });

    it.each([[0, 1], [60, 2], [-60, 2], [89, 10]])('widens a turn at latitude %d by %d', (lat, factor) => {
        const turned = EarthUtil.toPlace(EarthUtil.toFollowing(EarthUtil.toPosition(lat, 178, 3), EarthUtil.toPosition(lat, 179, 3)));
        expect(turned.lat).toBeCloseTo(lat, 1);
        expect((turned.lon - 178 + 360) % 360).toBeCloseTo(factor, 1);
    });

});
