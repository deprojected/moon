import { DataUtils } from "three";
import { PngUtil } from "./PngUtil";
import { IRelief, ReliefUtil } from "./ReliefUtil";

const slopeAt = (relief: IRelief, x: number, row: number) => {
    const i = (row * relief.width + x) * 2;
    return { east: DataUtils.fromHalfFloat(relief.slopes[i]), north: DataUtils.fromHalfFloat(relief.slopes[i + 1]) };
};

describe('ReliefUtil', () => {

    it('the reference radius stays where it is at any exaggeration, heights grow with it', () => {
        [1, 3, 10].forEach(exaggeration => {
            const { scale, bias } = ReliefUtil.toDisplacement(exaggeration);
            const toOffset = (sample: number) => sample / ReliefUtil.MAX_SAMPLE * scale + bias;
            expect(toOffset(ReliefUtil.ZERO_SAMPLE)).toBeCloseTo(0, 12);
            // 1000 m are 0.001 units
            expect(toOffset(ReliefUtil.ZERO_SAMPLE + 2000)).toBeCloseTo(0.001 * exaggeration, 12);
        });
    });

    it('measures slopes in meters per meter, also close to the poles', () => {
        const width = 360;
        const height = 180;
        const degree = Math.PI / 180;
        // a smooth hill and valley around the moon, 5 km high, growing towards the north
        const amplitude = 10000;
        const data = Uint16Array.from({ length: width * height }, (_, i) => {
            const lon = (i % width + 0.5 - 180) * degree;
            const lat = (90 - Math.floor(i / width) - 0.5) * degree;
            return Math.round(ReliefUtil.ZERO_SAMPLE + amplitude * Math.cos(lat) * Math.sin(lon) + 5000 * Math.sin(lat));
        });
        const relief = ReliefUtil.toRelief({ width, height, data });
        const radius = ReliefUtil.RADIUS * ReliefUtil.METERS_PER_UNIT;
        [[180, 90], [30, 120], [200, 20], [100, 175]].forEach(([x, row]) => {
            const lon = (x + 0.5 - 180) * degree;
            const lat = (row + 0.5 - 90) * degree;
            const slope = slopeAt(relief, x, row);
            expect(slope.east).toBeCloseTo(amplitude / 2 * Math.cos(lon) / radius, 4);
            expect(slope.north).toBeCloseTo((-amplitude / 2 * Math.sin(lat) * Math.sin(lon) + 2500 * Math.cos(lat)) / radius, 4);
        });
    });

    it('reads the heightmap of the moon: its highest and lowest places are where they are known to be', async () => {
        const fs: { readFileSync: (path: string) => Uint8Array } = await import(/* @vite-ignore */ ['node', 'fs'].join(':'));
        const file = fs.readFileSync('public/images/map_bump_land.png');
        const { width, height, data } = await PngUtil.decodeGray(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
        let low = 0;
        let high = 0;
        data.forEach((sample, i) => {
            low = sample < data[low] ? i : low;
            high = sample > data[high] ? i : high;
        });
        const toPlace = (i: number) => ({ lon: (i % width + 0.5) / width * 360 - 180, lat: 90 - (Math.floor(i / width) + 0.5) / height * 180 });
        expect(ReliefUtil.toMeters(data[high])).toBeCloseTo(10685.5, 1);
        expect(toPlace(high).lat).toBeCloseTo(5.4, 1);
        expect(toPlace(high).lon).toBeCloseTo(-158.7, 1);
        expect(ReliefUtil.toMeters(data[low])).toBeCloseTo(-8981.5, 1);
        expect(toPlace(low).lat).toBeCloseTo(-70.3, 1);
        expect(ReliefUtil.toMeters(data[high])).toBeLessThan(ReliefUtil.TOP_M);
    });

});
