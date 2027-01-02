import { IMoonView } from "../types/IMoonView";
import { DirectionUtil, IDirections } from "./DirectionUtil";
import { HUD_FONT_FAMILY } from "./FontUtil";
import { OrbitDiagramUtil } from "./OrbitDiagramUtil";
import { IShadowOutline } from "./ShadowOutlineUtil";

/**
 * information drawn onto the picture
 */
export interface IFrameInfo {
    instant: number;
    /**
     * where the moon is seen from, i.e. 48.21°N, 16.36°E, or a notice
     */
    place: string;
    labels: ILabel[];
    labelStyle: ILabelStyle;
    /**
     * drawn as a diagram of earth, moon and sunlight, undefined for none
     */
    orbit?: IMoonView;
    /**
     * edges of the earth's shadow, undefined for none
     */
    shadow?: IShadowOutline;
    /**
     * where up and the earth are in a turned view, undefined in the view from earth
     */
    directions?: IDirections;
}

/**
 * the look of the names
 */
export interface ILabelStyle {
    /**
     * of the text, in layout units
     */
    size: number;
    /**
     * i.e. 0xe6e6e6
     */
    color: number;
    /**
     * 0 to 1, names on the night side are fainter
     */
    opacity: number;
}

/**
 * the name of a place on the moon, in layout units
 */
export interface ILabel {
    name: string;
    /**
     * the place, and the end of its leader line outside the disc, where the name is written
     */
    x: number;
    y: number;
    endX: number;
    endY: number;
    opacity: number;
}

/**
 * the look of the instruments in the globe app: light lines and text with a soft dark shadow, sizes in layout units, for a frame with a shorter side of 800 (see CaptureFrameUtil.toLayout)
 */
const COLOR = 'rgb(230, 230, 230)';
const ALPHA = 0.9;
const DIM_ALPHA = 0.6;
const MARGIN = 28;
const DATE_FONT_SIZE = 20;
const TIME_FONT_SIZE = 34;
const ZONE_FONT_SIZE = 18;
const CAPTION_FONT_SIZE = 13;
/**
 * baseline of the place above that of the time
 */
const PLACE_RISE = 36;
/**
 * narrow and low enough to stay clear of the moon on a square frame, also of the closest moon
 */
const PLACE_LETTER_SPACING = 0.5;
export const LABEL_GAP = 6;

/**
 * the edges of the earth's shadow, longer than those of the orbit diagram
 */
const SHADOW_DASH = [8, 6];
/**
 * the copper red of the eclipsed moon, light enough to be seen on it
 */
const SHADOW_COLOR = 'rgb(240, 138, 92)';
const PENUMBRA_ALPHA = 0.5;

const SIGNATURE = '@deprojected';
const CREDIT = 'NASA SVS, LRO';

/**
 * space between letters, ignored by browsers without canvas letter spacing
 */
const setLetterSpacing = (context: CanvasRenderingContext2D, spacing: number): void => {
    if ('letterSpacing' in context) {
        context.letterSpacing = `${spacing}px`;
    }
};

/**
 * date, time and place in the lower left corner and the signature in the lower right one, the orbit diagram in the upper right one, set as the instruments of the globe app, and the names of places
 * the same function draws over the scene and onto captured frames, so the screen shows what gets into the video
 *
 * @author deprojected
 * @since 01.01.2027
 */
export class FrameInfoUtil {

    /**
     * date and time (utc) to the minute, i.e. 2026-12-10 and 14:30
     */
    static toTime(instant: number): { date: string, time: string } {
        const iso = new Date(instant).toISOString();
        return { date: iso.substring(0, 10), time: iso.substring(11, 16) };
    }

    /**
     * @param width of the frame in layout units, the context is scaled to the output
     */
    static draw(context: CanvasRenderingContext2D, info: IFrameInfo, width: number, height: number): void {

        context.save();
        context.shadowColor = 'rgba(0, 0, 0, 0.8)';
        context.shadowBlur = 4;
        context.fillStyle = COLOR;
        context.strokeStyle = COLOR;
        context.textBaseline = 'alphabetic';

        if (info.shadow) {
            FrameInfoUtil.drawShadow(context, info, info.shadow, width, height);
        }
        info.labels.forEach(label => FrameInfoUtil.drawLabel(context, label, info.labelStyle, width, height));
        if (info.orbit) {
            OrbitDiagramUtil.draw(context, info.orbit, width, height);
        }

        if (info.directions) {
            DirectionUtil.draw(context, info.directions);
        }

        const { date, time } = FrameInfoUtil.toTime(info.instant);
        const y = height - MARGIN;
        let x = MARGIN;

        context.textAlign = 'left';
        context.font = `${DATE_FONT_SIZE}px ${HUD_FONT_FAMILY}`;
        context.globalAlpha = DIM_ALPHA;
        context.fillText(date, x, y);
        x += context.measureText(date).width + 14;

        context.font = `bold ${TIME_FONT_SIZE}px ${HUD_FONT_FAMILY}`;
        context.globalAlpha = ALPHA;
        context.fillText(time, x, y);
        x += context.measureText(time).width + 8;

        context.font = `${ZONE_FONT_SIZE}px ${HUD_FONT_FAMILY}`;
        context.globalAlpha = DIM_ALPHA;
        context.fillText('UTC', x, y);

        context.font = `${CAPTION_FONT_SIZE}px ${HUD_FONT_FAMILY}`;
        setLetterSpacing(context, PLACE_LETTER_SPACING);
        context.fillText(info.place, MARGIN, y - PLACE_RISE);
        setLetterSpacing(context, 2);
        context.textAlign = 'right';
        context.fillText(`${SIGNATURE}, ${CREDIT}`, width - MARGIN, y);
        setLetterSpacing(context, 0);

        context.restore();

    }

    private static drawShadow(context: CanvasRenderingContext2D, { orbit, directions }: IFrameInfo, { umbra, penumbra }: IShadowOutline, width: number, height: number): void {
        context.save();
        // the diagrams have lines of their own, all but their corners is drawn on
        context.beginPath();
        context.rect(0, 0, width, height);
        if (orbit) {
            const { left, bottom } = OrbitDiagramUtil.toCorner(width, height);
            context.rect(left - LABEL_GAP, 0, width - left + LABEL_GAP, bottom + LABEL_GAP);
        }
        if (directions) {
            const { right, bottom } = DirectionUtil.toCorner();
            context.rect(0, 0, right + LABEL_GAP, bottom + LABEL_GAP);
        }
        context.clip('evenodd');
        context.strokeStyle = SHADOW_COLOR;
        context.lineWidth = 1.5;
        context.setLineDash(SHADOW_DASH);
        ([[umbra, ALPHA], [penumbra, PENUMBRA_ALPHA]] as const).forEach(([lines, alpha]) => {
            context.globalAlpha = alpha;
            lines.forEach(line => {
                context.beginPath();
                line.forEach(({ x, y }) => context.lineTo(x, y));
                context.stroke();
            });
        });
        context.restore();
    }

    private static drawLabel(context: CanvasRenderingContext2D, label: ILabel, style: ILabelStyle, width: number, height: number): void {
        const { name, x, y, endX, endY, opacity } = label;
        if (opacity <= 0) {
            return;
        }
        context.save();
        context.fillStyle = context.strokeStyle = `#${style.color.toString(16).padStart(6, '0')}`;
        context.globalAlpha = style.opacity * opacity * DIM_ALPHA / ALPHA;
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(endX, endY);
        context.stroke();

        context.font = `${style.size}px ${HUD_FONT_FAMILY}`;
        context.globalAlpha = style.opacity * opacity;
        context.textAlign = 'left';
        const place = FrameInfoUtil.toTextPlace(endX, endY, context.measureText(name).width, style.size, width, height);
        context.fillText(name, place.x, place.y);
        context.restore();
    }

    /**
     * where a name is written at the end of its line: its left edge and its baseline
     */
    static toTextPlace(endX: number, endY: number, textWidth: number, size: number, width: number, height: number): { x: number, y: number } {
        const right = endX >= width / 2;
        const room = right ? width - endX : endX;
        if (room >= textWidth + 2 * LABEL_GAP) {
            return { x: right ? endX + LABEL_GAP : endX - LABEL_GAP - textWidth, y: endY + size / 3 };
        }
        // on a square or upright frame long names reach over the disc, on the side of the line's end the line does not run to
        return { x: right ? width - LABEL_GAP - textWidth : LABEL_GAP, y: endY < height / 2 ? endY - LABEL_GAP : endY + LABEL_GAP + size * 0.7 };
    }

}
