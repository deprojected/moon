import { DataUtils } from "three";
import { IGrayImage } from "./PngUtil";

/**
 * elevation of the moon, ready for the graphics card, rows from south to north
 */
export interface IRelief {
    width: number;
    height: number;
    /**
     * samples scaled to 0..1, see ReliefUtil.toMeters
     */
    heights: Float32Array;
    /**
     * slope towards east and north (meters per meter) in turns, as half floats
     */
    slopes: Uint16Array;
}

/**
 * the relief of the moon from the heightmap of NASA's CGI Moon Kit (ldem_16_uint, measured by LOLA):
 * half meters above a radius of 1727.4 km, so sample 20000 is the reference radius of 1737.4 km
 * the scene's unit is 1000 km
 *
 * @author deprojected
 * @since 01.01.2027
 */
export class ReliefUtil {

    static readonly RADIUS = 1.7374;
    static readonly MAX_SAMPLE = 65535;
    static readonly ZERO_SAMPLE = 20000;
    static readonly METERS_PER_SAMPLE = 0.5;
    static readonly METERS_PER_UNIT = 1_000_000;
    /**
     * a bit above the highest place (10786 m)
     */
    static readonly TOP_M = 11000;

    static readonly EXAGGERATION_MIN = 1;
    static readonly EXAGGERATION_MAX = 10;
    static readonly EXAGGERATION_DEFAULT = 3;

    static toMeters(sample: number): number {
        return (sample - ReliefUtil.ZERO_SAMPLE) * ReliefUtil.METERS_PER_SAMPLE;
    }

    /**
     * scale and bias of the displacement on a sphere of RADIUS: elevations are exaggerated from the reference radius, so the moon keeps its size
     */
    static toDisplacement(exaggeration: number): { scale: number, bias: number } {
        const unitsPerSample = ReliefUtil.METERS_PER_SAMPLE / ReliefUtil.METERS_PER_UNIT * exaggeration;
        return { scale: ReliefUtil.MAX_SAMPLE * unitsPerSample, bias: -ReliefUtil.ZERO_SAMPLE * unitsPerSample };
    }

    /**
     * radius of a sphere around the whole terrain
     */
    static toOuterRadius(exaggeration: number): number {
        return ReliefUtil.RADIUS + ReliefUtil.TOP_M / ReliefUtil.METERS_PER_UNIT * exaggeration;
    }

    static toRelief(image: IGrayImage): IRelief {

        const { width, height, data } = image;
        const heights = new Float32Array(width * height);
        const slopes = new Uint16Array(width * height * 2);
        // ground between two samples along a meridian, and along the equator
        const metersPerRow = Math.PI * ReliefUtil.RADIUS * ReliefUtil.METERS_PER_UNIT / height;
        const metersPerColumn = 2 * Math.PI * ReliefUtil.RADIUS * ReliefUtil.METERS_PER_UNIT / width;
        const maxStep = Math.floor(width / 8);

        for (let y = 0; y < height; y++) {

            const source = y * width;
            const target = (height - 1 - y) * width;
            const north = Math.max(0, y - 1) * width;
            const south = Math.min(height - 1, y + 1) * width;
            const toNorth = ReliefUtil.METERS_PER_SAMPLE / ((south - north) / width * metersPerRow);
            // columns get narrow towards the poles, more of them are spanned there to measure over about the same distance
            const cosLat = Math.cos(Math.PI * ((y + 0.5) / height - 0.5));
            const step = Math.min(maxStep, Math.max(1, Math.round(1 / cosLat)));
            const toEast = ReliefUtil.METERS_PER_SAMPLE / (2 * step * metersPerColumn * cosLat);

            for (let x = 0; x < width; x++) {
                const east = data[source + (x + step) % width] - data[source + (x - step + width) % width];
                const up = data[north + x] - data[south + x];
                const i = target + x;
                heights[i] = data[source + x] / ReliefUtil.MAX_SAMPLE;
                slopes[i * 2] = DataUtils.toHalfFloat(east * toEast);
                slopes[i * 2 + 1] = DataUtils.toHalfFloat(up * toNorth);
            }

        }

        return { width, height, heights, slopes };

    }

}
