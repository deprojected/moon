import { PerspectiveCamera } from "three";
import { LabelUtil } from "./LabelUtil";
import { MoonViewUtil } from "./MoonViewUtil";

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

});
