import { Camera, Vector3 } from "three";
import { HUD_FONT_FAMILY } from "./FontUtil";
import { ACCENT } from "./ThemeUtil";

/**
 * a direction in the picture: x to the right, y down, depth towards the viewer, together 1 long
 */
export interface IDirection {
    x: number;
    y: number;
    depth: number;
}

/**
 * of the turned view
 */
export interface IDirections {
    /**
     * what is up in the view from earth
     */
    up: IDirection;
    /**
     * where the moon is seen from otherwise, the location or the center of the earth
     */
    earth: IDirection;
}

const LIGHT = 'rgb(230, 230, 230)';
const MARGIN = 28;
const FONT_SIZE = 13;
/**
 * of the ball that stands for the moon, and from its middle to the ends of the lines, in layout units
 */
const BALL = 16;
const REACH = 34;
const DOT = 3.5;
const TEXT_GAP = 8;
/**
 * of the word earth
 */
const TEXT_WIDTH = 43;
const CENTER_X = MARGIN + TEXT_WIDTH + TEXT_GAP + REACH;
const CENTER_Y = MARGIN + FONT_SIZE + TEXT_GAP + REACH;

/**
 * a small ball with lines to what was up and to the earth, in the upper left corner of the picture once the view is turned around the moon
 *
 * @author deprojected
 * @since 02.01.2027
 */
export class DirectionUtil {

    static toDirections(camera: Camera): IDirections {
        camera.updateMatrixWorld();
        const [right, top, back] = [0, 1, 2].map(column => new Vector3().setFromMatrixColumn(camera.matrixWorld, column));
        const toDirection = (v: Vector3): IDirection => ({ x: v.dot(right), y: -v.dot(top), depth: v.dot(back) });
        // see MoonViewUtil: the observer is on the negative x axis, y is up
        return { up: toDirection(new Vector3(0, 1, 0)), earth: toDirection(new Vector3(-1, 0, 0)) };
    }

    /**
     * the corner it takes, from the upper left corner of the frame to its right and lower edge, in layout units
     */
    static toCorner(): { right: number, bottom: number } {
        return { right: CENTER_X + REACH + TEXT_GAP + TEXT_WIDTH, bottom: CENTER_Y + REACH + DOT };
    }

    static draw(context: CanvasRenderingContext2D, { up, earth }: IDirections): void {

        context.save();
        context.translate(CENTER_X, CENTER_Y);
        context.font = `${FONT_SIZE}px ${HUD_FONT_FAMILY}`;
        context.textAlign = 'center';

        context.strokeStyle = context.fillStyle = LIGHT;
        context.lineWidth = 1;
        context.globalAlpha = 0.4;
        context.beginPath();
        context.arc(0, 0, BALL, 0, 2 * Math.PI);
        context.stroke();

        DirectionUtil.drawLine(context, up, 0.6);
        // above the dot of the earth too, if that is in its place
        const top = Math.abs(earth.x) * REACH < BALL ? earth.y * REACH - DOT : 0;
        context.fillText('up', up.x * REACH, Math.min(up.y * REACH, -BALL, top) - TEXT_GAP);

        context.strokeStyle = context.fillStyle = ACCENT;
        DirectionUtil.drawLine(context, earth, 0.9);
        const x = earth.x * REACH;
        const y = earth.y * REACH;
        context.beginPath();
        context.arc(x, y, DOT, 0, 2 * Math.PI);
        context.fill();
        context.fillStyle = LIGHT;
        context.globalAlpha = 0.6;
        // beside the ball also while the line points at the viewer, clear of the other word
        const right = x >= 0;
        context.textAlign = right ? 'left' : 'right';
        context.fillText('earth', right ? Math.max(x, BALL) + TEXT_GAP : Math.min(x, -BALL) - TEXT_GAP, y + FONT_SIZE / 3);

        context.restore();

    }

    /**
     * from the ground of the ball outwards, dotted where it points away from the viewer, as the line to a moon below the horizon in the orbit diagram
     */
    private static drawLine(context: CanvasRenderingContext2D, { x, y, depth }: IDirection, alpha: number): void {
        const length = Math.hypot(x, y);
        // the ball hides the beginning of a line behind it
        const from = depth >= 0 ? BALL : Math.min(REACH, length > 0 ? BALL / length : REACH);
        context.globalAlpha = alpha;
        context.setLineDash(depth < -0.05 ? [1.5, 4] : []);
        context.beginPath();
        context.moveTo(x * from, y * from);
        context.lineTo(x * REACH, y * REACH);
        context.stroke();
        context.setLineDash([]);
    }

}
