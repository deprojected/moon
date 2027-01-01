import { HUD_FONT_FAMILY } from "./FontUtil";

/**
 * information drawn onto the picture
 */
export interface IFrameInfo {
    instant: number;
    /**
     * where the moon is seen from, i.e. 48.21° N, 16.36° E
     */
    place: string;
    labels: ILabel[];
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
const PLACE_RISE = 42;
const LABEL_GAP = 6;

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
 * date, time and place in the lower left corner and the signature in the lower right one, set as the instruments of the globe app, and the names of places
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

        info.labels.forEach(label => FrameInfoUtil.drawLabel(context, label, width, height));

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
        setLetterSpacing(context, 2);
        context.fillText(info.place, MARGIN, y - PLACE_RISE);
        context.textAlign = 'right';
        context.fillText(`${SIGNATURE}, ${CREDIT}`, width - MARGIN, y);
        setLetterSpacing(context, 0);

        context.restore();

    }

    private static drawLabel(context: CanvasRenderingContext2D, label: ILabel, width: number, height: number): void {
        const { name, x, y, endX, endY, opacity } = label;
        if (opacity <= 0) {
            return;
        }
        context.globalAlpha = DIM_ALPHA * opacity;
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(endX, endY);
        context.stroke();

        context.font = `${CAPTION_FONT_SIZE}px ${HUD_FONT_FAMILY}`;
        context.globalAlpha = ALPHA * opacity;
        const right = endX >= width / 2;
        context.textAlign = right ? 'left' : 'right';
        const textW = context.measureText(name).width;
        const room = right ? width - endX : endX;
        if (room >= textW + 2 * LABEL_GAP) {
            context.fillText(name, endX + (right ? LABEL_GAP : -LABEL_GAP), endY + CAPTION_FONT_SIZE / 3);
        } else {
            // on a square or upright frame long names reach over the disc, on the side of the line's end the line does not run to
            context.fillText(name, right ? width - LABEL_GAP - textW : LABEL_GAP + textW, endY < height / 2 ? endY - LABEL_GAP : endY + LABEL_GAP + CAPTION_FONT_SIZE * 0.7);
        }
    }

}
