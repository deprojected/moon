import { PerspectiveCamera, Vector3 } from "three";
import { IMoonView } from "../types/IMoonView";
import { ILabel } from "./FrameInfoUtil";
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
     */
    static toLabels(camera: PerspectiveCamera, moonView: IMoonView, scale: number, width: number, height: number, fontSize: number): ILabel[] {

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
        return labels;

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
