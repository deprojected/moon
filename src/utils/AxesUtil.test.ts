import { PerspectiveCamera } from "three";
import { AxesUtil } from "./AxesUtil";

describe('AxesUtil', () => {

    const toAxes = (x: number, y: number, z: number) => {
        const camera = new PerspectiveCamera(2.5, 1, 0.1, 200);
        camera.position.set(x, y, z);
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        return AxesUtil.toAxes(camera, 1, 800, 800);
    };

    it('has the earth at the left when the view is turned to the right, and up at the top', () => {
        const [earth, up] = toAxes(0, 0, 100);
        // on both sides of the moon, through its center
        expect(earth.lines.length).toBe(2);
        earth.lines.flat().forEach(({ y }) => expect(y).toBeCloseTo(400));
        expect(earth.label!.x).toBeLessThan(100);
        expect(up.lines.length).toBe(1);
        up.lines.flat().forEach(({ x }) => expect(x).toBeCloseTo(400));
        // inside the picture
        up.lines.flat().forEach(({ y }) => expect(y).toBeGreaterThan(0));
    });

    it('hides the earth behind the moon', () => {
        const [earth] = toAxes(100, 0, 0);
        expect(earth.label).toBeUndefined();
        expect(earth.lines.length).toBe(1);
    });

});
