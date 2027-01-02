import { PerspectiveCamera, Vector3 } from "three";

const DEG = Math.PI / 180;
/**
 * where the observer is: the scene turns the moon as it is seen from there (see MoonViewUtil)
 */
const HOME = new Vector3(-100, 0, 0);
/**
 * zoomed out this far the whole shadow of the earth is in the picture; the camera has to see beyond it
 */
export const DISTANCE_MAX = 800;
/**
 * keeps the camera off the poles, where the azimuth is undefined
 */
const ELEVATION_MAX = 89.9;

export interface ICameraState {
    /**
     * degrees the camera is turned around the moon from the observer's place, to the right and up, both 0 as seen from there
     */
    azimuth: number;
    elevation: number;
    /**
     * whether this is the view from the observer's place, neither turned, moved nor zoomed
     */
    home: boolean;
    /**
     * whether the moon is seen from another side than from the observer's place, a view only zoomed or moved is not
     */
    turned: boolean;
}

/**
 * what is needed of the orbit controls
 */
interface IControls {
    target: Vector3;
    update: () => void;
}

/**
 * the camera for the panel, which lies outside the canvas: its angles, and the way back to the view from the observer's place
 * subscribe and getState fit react's useSyncExternalStore
 *
 * @author deprojected
 * @since 01.01.2027
 */
export class CameraView {

    private camera?: PerspectiveCamera;
    private controls?: IControls;
    private state: ICameraState = { azimuth: 0, elevation: 0, home: true, turned: false };
    private readonly listeners = new Set<() => void>();

    readonly subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };

    readonly getState = (): ICameraState => this.state;

    attach(camera: PerspectiveCamera, controls: IControls): void {
        this.camera = camera;
        this.controls = controls;
        this.reset();
    }

    /**
     * back to the view from the observer's place
     */
    readonly reset = (): void => {
        if (this.camera && this.controls) {
            this.controls.target.set(0, 0, 0);
            this.camera.position.copy(HOME);
            this.apply();
        }
    };

    /**
     * turns the camera around what it looks at, at the same distance
     */
    setAngles(change: { azimuth?: number, elevation?: number }): void {
        if (this.camera && this.controls) {
            const { target } = this.controls;
            const azimuth = (change.azimuth ?? this.state.azimuth) * DEG;
            const elevation = Math.max(-ELEVATION_MAX, Math.min(ELEVATION_MAX, change.elevation ?? this.state.elevation)) * DEG;
            const distance = this.camera.position.distanceTo(target);
            this.camera.position.set(-Math.cos(elevation) * Math.cos(azimuth), Math.sin(elevation), Math.cos(elevation) * Math.sin(azimuth)).multiplyScalar(distance).add(target);
            this.apply();
        }
    }

    /**
     * to be called when the controls moved the camera
     */
    readonly update = (): void => {
        if (!this.camera || !this.controls) {
            return;
        }
        const { target } = this.controls;
        const { x, y, z } = this.camera.position.clone().sub(target).normalize();
        const round = (value: number) => Math.round(value * 10) / 10 + 0; // + 0 turns -0 into 0
        const nextAzimuth = round(Math.atan2(z, -x) / DEG);
        const nextElevation = round(Math.asin(Math.max(-1, Math.min(1, y))) / DEG);
        const next = {
            azimuth: nextAzimuth,
            elevation: nextElevation,
            turned: nextAzimuth !== 0 || nextElevation !== 0,
            home: this.camera.position.distanceTo(HOME) < 0.01 && target.length() < 0.001
        };
        const { azimuth, elevation, home } = this.state;
        if (next.azimuth !== azimuth || next.elevation !== elevation || next.home !== home) {
            this.state = next;
            this.listeners.forEach(listener => listener());
        }
    };

    private apply(): void {
        // turns the camera towards its target and reports the change
        this.controls!.update();
        this.update();
    }

}
