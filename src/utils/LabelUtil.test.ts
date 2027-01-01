import { PerspectiveCamera } from "three";
import { CaptureFrameUtil } from "./CaptureFrameUtil";
import { FrameInfoUtil } from "./FrameInfoUtil";
import { LabelUtil } from "./LabelUtil";
import { MoonViewUtil } from "./MoonViewUtil";
import { OrbitDiagramUtil } from "./OrbitDiagramUtil";

describe('LabelUtil', () => {

    // full moon in london, north up
    const view = MoonViewUtil.toView(Date.parse('2026-11-24T14:00:00Z'), { lat: 51.48, lon: 0, height: 0 }, 'north');
    const camera = new PerspectiveCamera(2.5, 1.6, 0.1, 200);
    camera.position.set(-100, 0, 0);
    camera.lookAt(0, 0, 0);
    const labels = LabelUtil.toLabels(camera, view, 1, 1280, 800, 13);
    const find = (name: string) => labels.find(label => label.name === name)!;

    it('mare crisium is on the right, oceanus procellarum on the left, mare nubium in the lower half', () => {
        expect(find('mare crisium').x).toBeGreaterThan(800);
        expect(find('oceanus procellarum').x).toBeLessThan(480);
        expect(find('mare nubium').y).toBeGreaterThan(400);
    });

    it('names on the same side keep their distance at any time', () => {
        for (let hour = 0; hour < 30 * 24; hour += 5) {
            const at = MoonViewUtil.toView(Date.parse('2026-12-01T00:00:00Z') + hour * 3600000, { lat: 48.21, lon: 16.36, height: 0 }, 'sky');
            const all = LabelUtil.toLabels(camera, at, 1, 1280, 800, 13);
            all.forEach((a, i) => all.slice(i + 1).forEach(b => {
                if (a.endX >= 640 === b.endX >= 640 && a.endY >= 400 === b.endY >= 400) {
                    expect(Math.abs(a.endY - b.endY)).toBeGreaterThanOrEqual(16.899);
                }
            }));
        }
    });

    it('leader lines end just outside the disc', () => {
        const radius = 1.7374 / 100 / Math.tan(1.25 * Math.PI / 180) * 400;
        labels.forEach(label => expect(Math.hypot(label.endX - 640, label.endY - 400) / radius).toBeGreaterThan(1.055));
        labels.forEach(label => expect(Math.hypot(label.x - 640, label.y - 400)).toBeLessThan(radius));
    });

    it.each(CaptureFrameUtil.SIZES.flatMap(size => [13, 28].map(fontSize => [size.id, fontSize, size] as const)))('names keep out of the orbit diagram and apart, %s, size %d', (_, fontSize, size) => {
        const { width, height } = CaptureFrameUtil.toLayout(size);
        const corner = OrbitDiagramUtil.toCorner(width, height);
        const shaped = new PerspectiveCamera(CaptureFrameUtil.toCameraFov(2.5, width / height, size), width / height, 0.1, 200);
        shaped.position.set(-100, 0, 0);
        shaped.lookAt(0, 0, 0);
        (['north', 'sky'] as const).forEach(up => {
            for (let hour = 0; hour < 30 * 24; hour += 7) {
                const at = MoonViewUtil.toView(Date.parse('2026-12-01T00:00:00Z') + hour * 3600000, { lat: 48.21, lon: 16.36, height: 0 }, up);
                const texts = LabelUtil.toLabels(shaped, at, MoonViewUtil.toScale(at), width, height, fontSize, corner).map(({ name, endX, endY }) => {
                    const textWidth = name.length * 0.65 * fontSize;
                    return { ...FrameInfoUtil.toTextPlace(endX, endY, textWidth, fontSize, width, height), textWidth };
                });
                texts.forEach(({ x, y, textWidth }, i) => {
                    expect(x + textWidth <= corner.left || y - fontSize * 0.8 >= corner.bottom).toBe(true);
                    texts.slice(i + 1).forEach(other => expect(Math.abs(y - other.y) >= fontSize * 0.8 || x + textWidth <= other.x || other.x + other.textWidth <= x).toBe(true));
                });
            }
        });
    });

});
