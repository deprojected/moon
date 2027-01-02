import { IMoonView } from "../types/IMoonView";
import { HUD_FONT_FAMILY } from "./FontUtil";
import { ACCENT, SHADOW_COLOR } from "./ThemeUtil";

const DEG = Math.PI / 180;
const LIGHT = 'rgb(230, 230, 230)';
/**
 * longer than the dots of the line to a moon below the horizon
 */
const ORBIT_DASH = [5, 4];
/**
 * earth and moon are drawn as the moon's disc beside the elevation scale of the globe app (MoonPhaseUtil.drawDisc): the lit part outlined and filled lightly, the limb of the dark part fainter
 */
const BODY_LINE_WIDTH = 1.5;
const LIT_LINE_ALPHA = 0.63;
const LIT_FILL_ALPHA = 0.225;
const DARK_LINE_ALPHA = 0.27;
const MARGIN = 28;
const FONT_SIZE = 13;
/**
 * between the caption and the orbit below it
 */
const CAPTION_GAP = 12;
/**
 * of the longest caption, waxing gibbous · 100 %
 */
const CAPTION_WIDTH = 188;
/**
 * the moon is named new, full or a quarter within half a day of it, it moves 12.2° a day against the sun
 */
const PHASE_TOLERANCE = 6.1;

/**
 * from the middle of the orbit to about the outer edge of the moon, in layout units
 */
const RADIUS = 84;
/**
 * the corners of a square frame are closer to the moon in its middle
 */
const RADIUS_SQUARE = 56;

/**
 * sizes as parts of the radius, nothing is to scale: the moon is 30 earth diameters away
 */
const EARTH = 0.2;
const MOON = 0.09;
/**
 * half the length of the orbit
 */
const ORBIT = 0.84;
/**
 * how far the earth is from the middle of the orbit as a share of its half length, in nature 0.055 on average, which would hardly be seen
 */
const ECCENTRICITY = 0.125;
/**
 * outer end of the tick at the closest point of the orbit
 */
const TICK_END = 1.05;
/**
 * the shadow of the earth: where it ends at the right of the diagram, and half the width of the full and the half shadow there,
 * the full one still wider than the moon, they get narrower and wider on the way by more than in nature
 */
const SHADOW_END = 1.1;
const UMBRA_END = 0.12;
const PENUMBRA_END = 0.3;
const SHADOW_DASH = [4, 3];
const UMBRA_ALPHA = 0.9;
const PENUMBRA_ALPHA = 0.5;
/**
 * where the arrows of the sunlight begin
 */
const SUN_TAIL = -1.5;

interface IPoint {
    x: number;
    y: number;
}

/**
 * around the middle of the orbit, y is down
 */
export interface IOrbit {
    earth: IPoint;
    moon: IPoint;
    /**
     * the closest point of the orbit
     */
    perigee: IPoint;
    halfWidth: number;
}

/**
 * schematic drawing of the earth, the moon and the sunlight, seen from above the north pole of the earth, the sun always at the left
 * in the upper right corner of the picture, in layout units like the rest of the frame info
 *
 * @author deprojected
 * @since 01.01.2027
 */
export class OrbitDiagramUtil {

    /**
     * the phase and the lit part, which means nothing during an eclipse
     */
    static toCaption({ phaseAngle, litPart, shadow }: Pick<IMoonView, 'phaseAngle' | 'litPart' | 'shadow'>): string {
        return shadow?.eclipse ? `${shadow.eclipse} eclipse` : `${OrbitDiagramUtil.toPhaseName(phaseAngle)} · ${Math.round(litPart * 100)} %`;
    }

    /**
     * @param phaseAngle of the moon, see IMoonView
     */
    static toPhaseName(phaseAngle: number): string {
        const quarter = Math.round(phaseAngle / 90);
        if (Math.abs(phaseAngle - quarter * 90) <= PHASE_TOLERANCE) {
            return ['new moon', 'first quarter', 'full moon', 'last quarter'][quarter % 4];
        }
        return ['waxing crescent', 'waxing gibbous', 'waning gibbous', 'waning crescent'][Math.floor(phaseAngle / 90)];
    }

    /**
     * place on a circle around the earth, 0° is towards the sun at the left, counterclockwise, y is down
     */
    static toPoint(angle: number, radius: number): { x: number, y: number } {
        return { x: -Math.cos(angle * DEG) * radius, y: Math.sin(angle * DEG) * radius };
    }

    /**
     * the orbit around the middle of the diagram, an ellipse with the earth in one of its foci, towards the closest point
     */
    static toOrbit(phaseAngle: number, perigeeAngle: number, halfLength: number): IOrbit {
        const angle = (phaseAngle - perigeeAngle) * DEG;
        const earth = OrbitDiagramUtil.toPoint(perigeeAngle, ECCENTRICITY * halfLength);
        const distance = halfLength * (1 - ECCENTRICITY ** 2) / (1 + ECCENTRICITY * Math.cos(angle));
        const fromEarth = OrbitDiagramUtil.toPoint(phaseAngle, distance);
        return { earth, moon: { x: earth.x + fromEarth.x, y: earth.y + fromEarth.y }, perigee: OrbitDiagramUtil.toPoint(perigeeAngle, halfLength), halfWidth: halfLength * Math.sqrt(1 - ECCENTRICITY ** 2) };
    }

    /**
     * the upper and the lower edge of the full and the half shadow, from the edge of the earth away from the sun
     */
    static toShadowEdges(earth: IPoint, radius: number): { umbra: [IPoint, IPoint][], penumbra: [IPoint, IPoint][] } {
        const toEdges = (halfWidth: number) => [-1, 1].map((side): [IPoint, IPoint] => [
            { x: earth.x, y: earth.y + side * EARTH * radius },
            { x: SHADOW_END * radius, y: earth.y + side * halfWidth * radius }
        ]);
        return { umbra: toEdges(UMBRA_END), penumbra: toEdges(PENUMBRA_END) };
    }

    static toRadius(width: number, height: number): number {
        return width === height ? RADIUS_SQUARE : RADIUS;
    }

    /**
     * the corner the diagram takes, from its left and lower edge to the upper right corner of the frame, in layout units
     */
    static toCorner(width: number, height: number): { left: number, bottom: number } {
        const radius = OrbitDiagramUtil.toRadius(width, height);
        return {
            left: width - MARGIN - Math.max(CAPTION_WIDTH, (1 - SUN_TAIL) * radius),
            bottom: MARGIN + FONT_SIZE * 0.75 + CAPTION_GAP + (1 + TICK_END) * radius
        };
    }

    /**
     * @param width of the frame in layout units
     */
    static draw(context: CanvasRenderingContext2D, moonView: IMoonView, width: number, height: number): void {

        const { phaseAngle, perigeeAngle, placeAngle, altitude, fromCenter, shadow } = moonView;
        const visible = fromCenter || altitude >= 0;
        const radius = OrbitDiagramUtil.toRadius(width, height);
        const halfLength = ORBIT * radius;
        const moonRadius = MOON * radius;
        const { earth, moon, perigee, halfWidth } = OrbitDiagramUtil.toOrbit(phaseAngle, perigeeAngle, halfLength);
        const onEarth = OrbitDiagramUtil.toPoint(placeAngle, EARTH * radius);
        const place = fromCenter ? earth : { x: earth.x + onEarth.x, y: earth.y + onEarth.y };

        context.save();
        context.fillStyle = context.strokeStyle = LIGHT;
        context.font = `${FONT_SIZE}px ${HUD_FONT_FAMILY}`;
        context.lineWidth = 1;

        context.globalAlpha = 0.6;
        context.textAlign = 'right';
        context.fillText(OrbitDiagramUtil.toCaption(moonView), width - MARGIN, MARGIN + FONT_SIZE * 0.75);

        context.translate(width - MARGIN - radius, MARGIN + FONT_SIZE * 0.75 + CAPTION_GAP + radius);

        // the sunlight
        const tip = -1.14 * radius;
        const tail = SUN_TAIL * radius;
        [-0.34, 0, 0.34].forEach(row => {
            const y = row * radius;
            context.beginPath();
            context.moveTo(tail, y);
            context.lineTo(tip, y);
            context.moveTo(tip - 5, y - 3.5);
            context.lineTo(tip, y);
            context.lineTo(tip - 5, y + 3.5);
            context.stroke();
        });
        context.textAlign = 'center';
        context.fillText('sun', (tip + tail) / 2, -0.34 * radius - 9);

        context.globalAlpha = 0.4;
        context.beginPath();
        // open where the moon is, which is see-through
        const gap = 2 * Math.asin(MOON / ORBIT / 2);
        const turn = Math.atan2(perigee.y, perigee.x);
        const moonAngle = Math.atan2((moon.y * Math.cos(turn) - moon.x * Math.sin(turn)) / halfWidth, (moon.x * Math.cos(turn) + moon.y * Math.sin(turn)) / halfLength);
        context.ellipse(0, 0, halfLength, halfWidth, turn, moonAngle + gap, moonAngle - gap + 2 * Math.PI);
        context.setLineDash(ORBIT_DASH);
        context.stroke();
        context.setLineDash([]);

        // the closest point, from the edge of the moon while it is there
        const aside = Math.hypot(moon.x - perigee.x, moon.y - perigee.y);
        const from = halfLength + Math.sqrt(Math.max(0, moonRadius ** 2 - aside ** 2));
        context.globalAlpha = 0.9;
        context.beginPath();
        context.moveTo(Math.cos(turn) * from, Math.sin(turn) * from);
        context.lineTo(Math.cos(turn) * TICK_END * radius, Math.sin(turn) * TICK_END * radius);
        context.stroke();

        // from above every full moon seems to be in the shadow, most pass above or below it: it is drawn only during an eclipse, as strong as that is seen: the half shadow hardly is at first, so squared
        if (shadow) {
            context.save();
            context.strokeStyle = SHADOW_COLOR;
            context.setLineDash(SHADOW_DASH);
            const { umbra, penumbra } = OrbitDiagramUtil.toShadowEdges(earth, radius);
            ([[umbra, UMBRA_ALPHA], [penumbra, PENUMBRA_ALPHA]] as const).forEach(([edges, alpha]) => edges.forEach(([start, end]) => {
                context.globalAlpha = alpha * shadow.depth ** 2;
                context.beginPath();
                context.moveTo(start.x, start.y);
                context.lineTo(end.x, end.y);
                context.stroke();
            }));
            context.restore();
        }

        OrbitDiagramUtil.drawBody(context, earth.x, earth.y, EARTH * radius);
        OrbitDiagramUtil.drawBody(context, moon.x, moon.y, moonRadius);

        // dotted while the earth is in the way, the moon is drawn too close for the line itself to show it
        context.strokeStyle = context.fillStyle = ACCENT;
        context.globalAlpha = visible ? 0.9 : 0.6;
        context.setLineDash(visible ? [] : [1.5, 4]);
        context.beginPath();
        context.moveTo(place.x, place.y);
        // up to the edge of the moon
        const share = 1 - moonRadius / Math.hypot(moon.x - place.x, moon.y - place.y);
        context.lineTo(place.x + (moon.x - place.x) * share, place.y + (moon.y - place.y) * share);
        context.stroke();
        context.setLineDash([]);

        context.globalAlpha = 1;
        context.beginPath();
        context.arc(place.x, place.y, 3.5, 0, 2 * Math.PI);
        context.fill();

        context.restore();

    }

    /**
     * a disc whose left half is in the sun
     */
    private static drawBody(context: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
        context.save();
        context.lineWidth = BODY_LINE_WIDTH;
        context.lineJoin = 'round';
        context.fillStyle = context.strokeStyle = LIGHT;
        // the lit half, closed by the line between day and night
        context.beginPath();
        context.arc(x, y, radius, Math.PI / 2, Math.PI * 3 / 2);
        context.closePath();
        context.globalAlpha = LIT_FILL_ALPHA;
        context.fill();
        context.globalAlpha = LIT_LINE_ALPHA;
        context.stroke();
        context.beginPath();
        context.arc(x, y, radius, -Math.PI / 2, Math.PI / 2);
        context.globalAlpha = DARK_LINE_ALPHA;
        context.stroke();
        context.restore();
    }

}
