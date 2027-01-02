import { PerspectiveCamera, Vector3 } from "three";
import { HUD_FONT_FAMILY } from "./FontUtil";
import { LineUtil, TLine } from "./LineUtil";
import { ReliefUtil } from "./ReliefUtil";

/**
 * a direction from the center of the moon, drawn outside of it
 */
export interface IAxis {
    name: string;
    lines: TLine[];
    /**
     * the place on the line where the name is written along it, and its angle, clockwise in radians, undefined while that is behind the moon
     */
    label?: { x: number, y: number, angle: number };
}

/**
 * see MoonViewUtil: the observer is on the negative x axis of the scene, y is up
 */
const EARTH = new Vector3(-1, 0, 0);
const UP = new Vector3(0, 1, 0);
/**
 * from the center of the moon in radii: up and the far side of the line to the earth end inside the picture, the line to the earth leaves it
 */
const END = 1.16;
const EARTH_END = 8;
const LABEL_AT = 1.13;
/**
 * names are written this far from the middle of the disc, in its radii, if the line gets there inside the picture
 */
const LABEL_CLEAR = 1.25;
const LABEL_MARGIN = 30;
const STEP = 0.02;

const COLOR = 'rgb(230, 230, 230)';
const ALPHA = 0.45;
const DASH = [5, 5];
const FONT_SIZE = 13;
const TEXT_GAP = 6;

/**
 * two lines through the center of the moon for a sense of direction once the view is turned: to the earth, where the observer is, and to what is up there
 *
 * @author deprojected
 * @since 02.01.2027
 */
export class AxesUtil {

    /**
     * @param camera with the aspect and the field of view of the picture
     * @param scale of the moon in the scene
     * @param width of the picture in layout units
     */
    static toAxes(camera: PerspectiveCamera, scale: number, width: number, height: number): IAxis[] {
        camera.updateMatrixWorld();
        const toPoint = (direction: Vector3, radii: number) => direction.clone().multiplyScalar(radii * ReliefUtil.RADIUS);
        const center = new Vector3().project(camera);
        const middle = { x: (center.x + 1) / 2 * width, y: (1 - center.y) / 2 * height };
        const discRadius = ReliefUtil.RADIUS * scale / camera.position.length() / Math.tan(camera.fov * Math.PI / 360) * height / 2;
        const toLabel = (ahead: TLine[], tip?: TLine[number]): IAxis['label'] => {
            const clear = ahead.flat().find(({ x, y }) => Math.hypot(x - middle.x, y - middle.y) >= LABEL_CLEAR * discRadius);
            const isInside = clear && clear.x > LABEL_MARGIN && clear.x < width - LABEL_MARGIN && clear.y > LABEL_MARGIN && clear.y < height - LABEL_MARGIN;
            const at = isInside ? clear : tip;
            return at && { ...at, angle: AxesUtil.toTextAngle(at.x - middle.x, at.y - middle.y) };
        };
        const toAxis = (name: string, direction: Vector3, from: number, to: number): IAxis => {
            // the part inside the moon is hidden by it, as what is behind it
            const points = Array.from({ length: Math.round((to - from) / STEP) + 1 }, (_, i) => from + i * STEP).filter(radii => Math.abs(radii) >= 1).map(radii => toPoint(direction, radii));
            const toLines = (some: Vector3[]) => LineUtil.toVisible(some, camera, scale, width, height);
            const isAhead = (point: Vector3) => point.dot(direction) > 0;
            const ahead = toLines(points.filter(isAhead));
            return {
                name,
                lines: [...toLines(points.filter(point => !isAhead(point))), ...ahead],
                label: toLabel(ahead, toLines([toPoint(direction, LABEL_AT)])[0]?.[0])
            };
        };
        return [toAxis('earth', EARTH, -END, EARTH_END), toAxis('up', UP, 1, END)];
    }

    /**
     * the angle of a text along a line, never upside down, upwards on an upright line
     */
    static toTextAngle(x: number, y: number): number {
        const angle = Math.atan2(y, x);
        // a little beyond upright, so the text does not turn over with the last digit
        const limit = Math.PI / 2 - 0.02;
        return angle > limit ? angle - Math.PI : angle < limit - Math.PI ? angle + Math.PI : angle;
    }

    static draw(context: CanvasRenderingContext2D, axes: IAxis[]): void {
        context.save();
        context.strokeStyle = context.fillStyle = COLOR;
        context.globalAlpha = ALPHA;
        context.lineWidth = 1;
        context.setLineDash(DASH);
        context.font = `${FONT_SIZE}px ${HUD_FONT_FAMILY}`;
        context.textAlign = 'center';
        axes.forEach(({ name, lines, label }) => {
            lines.forEach(line => {
                context.beginPath();
                line.forEach(({ x, y }) => context.lineTo(x, y));
                context.stroke();
            });
            if (label) {
                context.save();
                context.translate(label.x, label.y);
                context.rotate(label.angle);
                context.fillText(name, 0, -TEXT_GAP);
                context.restore();
            }
        });
        context.restore();
    }

}
