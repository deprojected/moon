import { Vector3 } from "three";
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

    it('puts the moon on an ellipse with the earth in a focus, closest at the perigee', () => {
        [0, 77, 200].forEach(perigeeAngle => {
            const toDistance = (phaseAngle: number) => {
                const { earth, moon } = OrbitDiagramUtil.toOrbit(phaseAngle, perigeeAngle, 1);
                // the distances to both foci add up to the length of the ellipse
                const distance = Math.hypot(moon.x - earth.x, moon.y - earth.y);
                expect(distance + Math.hypot(moon.x + earth.x, moon.y + earth.y)).toBeCloseTo(2);
                return distance;
            };
            expect(toDistance(perigeeAngle)).toBeCloseTo(0.875);
            expect(toDistance(perigeeAngle + 180)).toBeCloseTo(1.125);
            expect(toDistance(perigeeAngle + 90)).toBeGreaterThan(0.875);
        });
    });

    it('has the moon at the tick at the perigee', () => {
        const { moon, perigee } = OrbitDiagramUtil.toOrbit(150, 150, 74);
        expect(Math.hypot(moon.x - perigee.x, moon.y - perigee.y)).toBeCloseTo(0);
    });

    it('has the eclipsed moon in the full shadow, whichever way the orbit lies', () => {
        [0, 90, 180, 270].forEach(perigeeAngle => {
            const { earth, moon } = OrbitDiagramUtil.toOrbit(180, perigeeAngle, 84);
            const { umbra, penumbra } = OrbitDiagramUtil.toShadowEdges(earth, 100);
            const toY = ([start, end]: { x: number, y: number }[]) => start.y + (end.y - start.y) * (moon.x - start.x) / (end.x - start.x);
            expect(toY(umbra[0])).toBeLessThan(moon.y - 9);
            expect(toY(umbra[1])).toBeGreaterThan(moon.y + 9);
            expect(toY(penumbra[0])).toBeLessThan(toY(umbra[0]));
            expect(toY(penumbra[1])).toBeGreaterThan(toY(umbra[1]));
        });
    });

    it('names the eclipse instead of the phase while there is one', () => {
        const shadow = { center: new Vector3(), axis: new Vector3(1, 0, 0), umbra: 4.6, penumbra: 8.2, nearness: 1 };
        expect(OrbitDiagramUtil.toCaption({ phaseAngle: 180, litPart: 1, shadow: { ...shadow, eclipse: 'total' } })).toBe('total eclipse');
        expect(OrbitDiagramUtil.toCaption({ phaseAngle: 180, litPart: 1, shadow })).toBe('full moon · 100 %');
    });

});
