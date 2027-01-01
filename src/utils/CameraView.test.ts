import { PerspectiveCamera, Vector3 } from "three";
import { CameraView } from "./CameraView";

describe('CameraView', () => {

    const create = () => {
        const camera = new PerspectiveCamera();
        const controls = { target: new Vector3(), update: () => camera.lookAt(controls.target) };
        const view = new CameraView();
        view.attach(camera, controls);
        return { camera, controls, view };
    };

    it('starts at the observer', () => {
        const { camera, view } = create();
        expect(camera.position.toArray()).toEqual([-100, 0, 0]);
        expect(view.getState()).toEqual({ azimuth: 0, elevation: 0, home: true, turned: false });
    });

    it.each([[30, 20], [-120, -60], [180, 0], [90, 89]])('reports the angles set, %d and %d', (azimuth, elevation) => {
        const { camera, view } = create();
        view.setAngles({ azimuth, elevation });
        expect(view.getState()).toEqual({ azimuth, elevation, home: false, turned: true });
        expect(camera.position.length()).toBeCloseTo(100, 6);
    });

    it('returns to the observer after the view was turned, moved and zoomed', () => {
        const { camera, controls, view } = create();
        controls.target.set(0, 1, 0.5);
        camera.position.set(10, 40, 20);
        view.update();
        expect(view.getState().home).toBe(false);
        view.reset();
        expect(camera.position.toArray()).toEqual([-100, 0, 0]);
        expect(controls.target.length()).toBe(0);
        expect(view.getState().home).toBe(true);
    });

    it('is not at the observer when only zoomed', () => {
        const { camera, view } = create();
        camera.position.set(-60, 0, 0);
        view.update();
        expect(view.getState()).toEqual({ azimuth: 0, elevation: 0, home: false, turned: false });
    });

    it('tells its listeners about changes only', () => {
        const { view } = create();
        const listener = vi.fn();
        const unsubscribe = view.subscribe(listener);
        view.reset();
        expect(listener).not.toHaveBeenCalled();
        view.setAngles({ azimuth: 10 });
        expect(listener).toHaveBeenCalledTimes(1);
        unsubscribe();
        view.reset();
        expect(listener).toHaveBeenCalledTimes(1);
    });

});
