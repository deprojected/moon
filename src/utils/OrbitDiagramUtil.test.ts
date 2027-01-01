import { OrbitDiagramUtil } from "./OrbitDiagramUtil";

describe('OrbitDiagramUtil', () => {

    it.each([[0, 'new moon'], [359, 'new moon'], [45, 'waxing crescent'], [88, 'first quarter'], [120, 'waxing gibbous'], [180, 'full moon'], [200, 'waning gibbous'], [270, 'last quarter'], [300, 'waning crescent']])('names the phase at %d°', (angle, name) => {
        expect(OrbitDiagramUtil.toPhaseName(angle)).toBe(name);
    });

    it.each([[0, -1, 0], [90, 0, 1], [180, 1, 0], [270, 0, -1]])('goes counterclockwise from the sun at the left, %d°', (angle, x, y) => {
        const point = OrbitDiagramUtil.toPoint(angle, 1);
        expect(point.x).toBeCloseTo(x);
        expect(point.y).toBeCloseTo(y);
    });

});
