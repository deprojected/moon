import { PerspectiveCamera, Vector3 } from "three";
import { MoonViewUtil } from "./MoonViewUtil";
import { ReliefUtil } from "./ReliefUtil";
import { ShadowOutlineUtil } from "./ShadowOutlineUtil";

describe('ShadowOutlineUtil', () => {

    const view = MoonViewUtil.toView(Date.parse('2028-12-31T15:30:00Z'), { lat: 48.21, lon: 16.36, height: 0 }, 'north');
    const shadow = view.shadow!;

    const toOutline = (position: Vector3) => {
        const camera = new PerspectiveCamera(20, 1, 0.1, 200);
        camera.position.copy(position);
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        return ShadowOutlineUtil.toOutline(camera, shadow, MoonViewUtil.toScale(view), 800, 800);
    };

    it('runs at the edge of the shadow, never below the ground', () => {
        const points = ShadowOutlineUtil.toCircle(shadow, shadow.umbra);
        points.forEach(point => {
            expect(point.clone().sub(shadow.center).cross(shadow.axis).length()).toBeCloseTo(shadow.umbra);
            expect(point.length()).toBeGreaterThan(ReliefUtil.RADIUS - 1e-6);
        });
        // during the partial phase the edge crosses the moon
        expect(points.some(point => point.length() < ReliefUtil.RADIUS + 1e-6)).toBe(true);
    });

    it('is whole as seen from the earth, and about 2.7 times as wide as the moon', () => {
        const { umbra, penumbra } = toOutline(new Vector3(-100, 0, 0));
        expect(umbra.length).toBe(1);
        expect(penumbra.length).toBe(1);
        expect(shadow.umbra / ReliefUtil.RADIUS).toBeCloseTo(2.7, 0);
    });

    it('is hidden behind the moon from the other side', () => {
        const count = (lines: { length: number }[]) => lines.reduce((sum, { length }) => sum + length, 0);
        expect(count(toOutline(new Vector3(100, 0, 0)).umbra)).toBeLessThan(count(toOutline(new Vector3(-100, 0, 0)).umbra) - 20);
    });

});
