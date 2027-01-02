import { PerspectiveCamera } from "three";
import { DirectionUtil } from "./DirectionUtil";

describe('DirectionUtil', () => {

    const toDirections = (x: number, y: number, z: number) => {
        const camera = new PerspectiveCamera();
        camera.position.set(x, y, z);
        camera.lookAt(0, 0, 0);
        return DirectionUtil.toDirections(camera);
    };

    it('points at the viewer in the view from earth', () => {
        const { up, earth } = toDirections(-100, 0, 0);
        expect(up.y).toBeCloseTo(-1);
        expect(earth.depth).toBeCloseTo(1);
    });

    it('has the earth at the left when the view is turned to the right', () => {
        const { up, earth } = toDirections(0, 0, 100);
        expect(up.y).toBeCloseTo(-1);
        expect(earth.x).toBeCloseTo(-1);
    });

    it('has the earth behind the moon on its far side', () => {
        expect(toDirections(100, 0, 0).earth.depth).toBeCloseTo(-1);
    });

    it('has up towards the viewer above the moon, with the earth below', () => {
        const { up, earth } = toDirections(-1, 100, 0);
        expect(up.depth).toBeCloseTo(1, 1);
        expect(earth.y).toBeCloseTo(1, 1);
    });

});
