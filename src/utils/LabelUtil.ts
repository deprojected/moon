import { PerspectiveCamera, Vector3 } from "three";
import { IMoonView } from "../types/IMoonView";
import { FrameInfoUtil, ILabel, LABEL_GAP } from "./FrameInfoUtil";
import { MoonViewUtil } from "./MoonViewUtil";
import { ObjectUtil } from "./ObjectUtil";
import { PLACES } from "./PlaceUtil";
import { ReliefUtil } from "./ReliefUtil";

/**
 * length of the names' leader lines beyond the edge of the disc, as a share of its radius
 */
const LEADER_SHARE = 0.06;
/**
 * least distance between two names on the same side, as a share of their font size
 */
const LINE_HEIGHT = 1.3;
/**
 * width of a letter of the technical font as a share of its size, all are the same
 */
const LETTER_WIDTH = 0.65;
/**
 * names of places on the night side stay readable
 */
const NIGHT_OPACITY = 0.35;

/**
 * where the names of the maria go in the picture
 *
 * @author deprojected
 * @since 01.01.2027
 */
export class LabelUtil {

    /**
     * @param camera with the aspect and the field of view of the picture
     * @param width of the picture in layout units, as the height and the font size of the names
     * @param corner at the upper right that names keep out of, none if not given
     * @param cornerLeft the same at the upper left
     */
    static toLabels(camera: PerspectiveCamera, moonView: IMoonView, scale: number, width: number, height: number, fontSize: number, corner?: { left: number, bottom: number }, cornerLeft?: { right: number, bottom: number }): ILabel[] {

        camera.updateMatrixWorld();
        const toScreen = (position: Vector3) => {
            const { x, y } = position.clone().project(camera);
            return { x: (x + 1) / 2 * width, y: (1 - y) / 2 * height };
        };

        const center = toScreen(new Vector3());
        const distance = camera.position.length();
        // the edge of a ball seen from close by
        const discRadius = Math.tan(Math.asin(Math.min(1, ReliefUtil.RADIUS * scale / distance))) / Math.tan(camera.fov * Math.PI / 360) * height / 2;
        const toCamera = camera.position.clone().normalize();

        const labels = PLACES.filter(place => place.labelled).map(place => {
            const position = MoonViewUtil.toPosition(place.lat, place.lon, ReliefUtil.RADIUS * scale).applyMatrix4(moonView.rotation);
            const direction = position.clone().normalize();
            const facing = LabelUtil.toShare(direction.dot(toCamera), 0, 0.1);
            const lit = LabelUtil.toShare(direction.dot(moonView.sunDirection), -0.1, 0.1);
            const { x, y } = toScreen(position);
            const length = Math.hypot(x - center.x, y - center.y) || 1;
            const reach = discRadius * (1 + LEADER_SHARE) / length;
            return {
                name: place.name,
                x,
                y,
                endX: center.x + (x - center.x) * reach,
                endY: center.y + (y - center.y) * reach,
                opacity: facing * (NIGHT_OPACITY + (1 - NIGHT_OPACITY) * lit)
            };
        }).filter(label => label.opacity > 0);

        LabelUtil.spread(labels, center, fontSize * LINE_HEIGHT);
        LabelUtil.settle(labels, center, discRadius * (1 + LEADER_SHARE), width, height, fontSize, corner, cornerLeft);
        return labels;

    }

    /**
     * moves names down along the edge of the disc until their text is clear of the corners and of the names above
     * spread keeps the ends of the lines apart, but a name is written beside or above the end of its line, depending on the room there
     */
    private static settle(labels: ILabel[], center: { x: number, y: number }, reach: number, width: number, height: number, fontSize: number, corner?: { left: number, bottom: number }, cornerLeft?: { right: number, bottom: number }): void {
        [-1, 1].forEach(side => {
            const placed: { left: number, right: number, y: number }[] = [];
            labels.filter(({ endX }) => (endX >= width / 2 ? 1 : -1) === side).sort((a, b) => a.endY - b.endY).forEach(label => {
                const textWidth = label.name.length * LETTER_WIDTH * fontSize;
                const toText = () => {
                    const { x, y } = FrameInfoUtil.toTextPlace(label.endX, label.endY, textWidth, fontSize, width, height);
                    return { left: x, right: x + textWidth, y };
                };
                const isBlocked = ({ left, right, y }: { left: number, right: number, y: number }) =>
                    corner !== undefined && right > corner.left - LABEL_GAP && y - fontSize < corner.bottom + LABEL_GAP
                    || cornerLeft !== undefined && left < cornerLeft.right + LABEL_GAP && y - fontSize < cornerLeft.bottom + LABEL_GAP
                    || placed.some(other => Math.abs(other.y - y) < fontSize && left < other.right && other.left < right);
                let text = toText();
                while (isBlocked(text) && label.endY < height) {
                    label.endY += 1;
                    const edge = Math.sqrt(Math.max(0, reach ** 2 - (label.endY - center.y) ** 2));
                    label.endX = side * Math.max(side * label.endX, side * center.x + edge);
                    text = toText();
                }
                placed.push(text);
            });
        });
    }

    /**
     * moves names that would overlap apart, up in the upper half and down in the lower one, so they stay outside the disc
     */
    private static spread(labels: ILabel[], center: { x: number, y: number }, lineHeight: number): void {
        [-1, 1].forEach(side => [-1, 1].forEach(half => {
            const group = labels.filter(({ endX, endY }) => (endX >= center.x ? 1 : -1) === side && (endY >= center.y ? 1 : -1) === half);
            group.sort((a, b) => (a.endY - b.endY) * half);
            for (let i = 1; i < group.length; i++) {
                group[i].endY = half * Math.max(group[i].endY * half, group[i - 1].endY * half + lineHeight);
            }
        }));
    }

    private static toShare(value: number, min: number, max: number): number {
        return Math.max(0, Math.min(1, ObjectUtil.mapValues(value, { min, max }, { min: 0, max: 1 })));
    }

}
