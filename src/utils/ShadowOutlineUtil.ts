import { PerspectiveCamera, Vector3 } from "three";
import { IEarthShadow } from "../types/IMoonView";
import { ReliefUtil } from "./ReliefUtil";

/**
 * a line in the picture, in layout units
 */
export type TLine = { x: number, y: number }[];

/**
 * the visible parts of the edges of the earth's shadow
 */
export interface IShadowOutline {
    umbra: TLine[];
    penumbra: TLine[];
}

const POINTS = 720;
/**
 * a little smaller than the moon, so the line on its ground is not hidden by the ground itself
 */
const HIDING_RADIUS = ReliefUtil.RADIUS * 0.995;

/**
 * the edges of the earth's shadow as lines in the picture: two circles around the middle of the shadow at the distance of the moon, which lie on its ground where they meet it,
 * so they fit the shading from all sides
 *
 * @author deprojected
 * @since 02.01.2027
 */
export class ShadowOutlineUtil {

    /**
     * the edge of the shadow in the scene, for a moon at its own size
     */
    static toCircle({ center, axis }: IEarthShadow, radius: number): Vector3[] {
        // any two directions across the shadow
        const a = new Vector3(0, 1, 0).cross(axis).normalize();
        const b = axis.clone().cross(a);
        return Array.from({ length: POINTS + 1 }, (_, i) => {
            const angle = 2 * Math.PI * i / POINTS;
            const point = center.clone().addScaledVector(a, Math.cos(angle) * radius).addScaledVector(b, Math.sin(angle) * radius);
            // onto the sunny side of the ground
            const height = Math.sqrt(Math.max(0, ReliefUtil.RADIUS ** 2 - point.lengthSq()));
            return point.addScaledVector(axis, -height);
        });
    }

    /**
     * @param camera with the aspect and the field of view of the picture
     * @param scale of the moon in the scene
     * @param width of the picture in layout units
     */
    static toOutline(camera: PerspectiveCamera, shadow: IEarthShadow, scale: number, width: number, height: number): IShadowOutline {
        camera.updateMatrixWorld();
        const eye = camera.position.clone().divideScalar(scale);
        const toLines = (radius: number) => {
            const lines: TLine[] = [];
            let line: TLine | undefined;
            ShadowOutlineUtil.toCircle(shadow, radius).forEach(point => {
                const { x, y, z } = point.clone().multiplyScalar(scale).project(camera);
                if (Math.abs(z) > 1 || ShadowOutlineUtil.isHidden(point, eye)) {
                    line = undefined;
                    return;
                }
                if (!line) {
                    line = [];
                    lines.push(line);
                }
                line.push({ x: (x + 1) / 2 * width, y: (1 - y) / 2 * height });
            });
            return lines;
        };
        return { umbra: toLines(shadow.umbra), penumbra: toLines(shadow.penumbra) };
    }

    /**
     * whether the moon is between the eye and a point
     */
    private static isHidden(point: Vector3, eye: Vector3): boolean {
        const toPoint = point.clone().sub(eye);
        const share = -eye.dot(toPoint) / toPoint.lengthSq();
        return share > 0 && share < 1 && eye.clone().addScaledVector(toPoint, share).length() < HIDING_RADIUS;
    }

}
