import { PerspectiveCamera, Vector3 } from "three";
import { ReliefUtil } from "./ReliefUtil";

/**
 * a line in the picture, in layout units
 */
export type TLine = { x: number, y: number }[];

/**
 * a little smaller than the moon, so a line on its ground is not hidden by the ground itself
 */
const HIDING_RADIUS = ReliefUtil.RADIUS * 0.995;

/**
 * lines around the moon, drawn over the picture, as seen by the camera
 *
 * @author deprojected
 * @since 02.01.2027
 */
export class LineUtil {

    /**
     * the parts of a line that are not hidden by the moon
     * @param points in the scene, for a moon at its own size
     * @param camera with the aspect and the field of view of the picture
     * @param scale of the moon in the scene
     * @param width of the picture in layout units
     */
    static toVisible(points: Vector3[], camera: PerspectiveCamera, scale: number, width: number, height: number): TLine[] {
        camera.updateMatrixWorld();
        const eye = camera.position.clone().divideScalar(scale);
        const lines: TLine[] = [];
        let line: TLine | undefined;
        points.forEach(point => {
            const { x, y, z } = point.clone().multiplyScalar(scale).project(camera);
            if (Math.abs(z) > 1 || LineUtil.isHidden(point, eye)) {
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
