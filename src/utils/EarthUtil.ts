import { Vector3 } from "three";

const DEG = Math.PI / 180;

/**
 * places on the small globe of the location picker: a three.js sphere with a map centered on greenwich, unturned, north at y
 *
 * @author deprojected
 * @since 01.01.2027
 */
export class EarthUtil {

    static toPosition(lat: number, lon: number, radius: number): Vector3 {
        const cosLat = Math.cos(lat * DEG);
        return new Vector3(cosLat * Math.cos(lon * DEG), Math.sin(lat * DEG), -cosLat * Math.sin(lon * DEG)).multiplyScalar(radius);
    }

    /**
     * the place at a point of the globe, rounded to 0.01 degrees (about a kilometer)
     */
    static toPlace(point: Vector3): { lat: number, lon: number } {
        const { x, y, z } = point.clone().normalize();
        const round = (value: number) => Math.round(value * 100) / 100 + 0; // + 0 turns -0 into 0
        return { lat: round(Math.asin(Math.max(-1, Math.min(1, y))) / DEG), lon: round(Math.atan2(-z, x) / DEG) };
    }

    /**
     * i.e. 48.21° N, 16.36° E
     */
    static toText(lat: number, lon: number): string {
        return `${Math.abs(lat).toFixed(2)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(2)}° ${lon < 0 ? 'W' : 'E'}`;
    }

}
