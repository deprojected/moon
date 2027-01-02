import { Vector3 } from "three";

const DEG = Math.PI / 180;
/**
 * closer to the poles than about 84° a drag turns no faster, the globe would spin there
 */
const MIN_COS_LAT = 0.1;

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
     * where the camera has to go for the ground to follow the pointer sideways: its turn around the axis is widened as the circles of latitude get narrower
     * @param from position of the camera before it was turned
     * @param to position after it
     */
    static toFollowing(from: Vector3, to: Vector3): Vector3 {
        const radius = to.length();
        const cosLat = Math.max(MIN_COS_LAT, Math.hypot(to.x, to.z) / radius);
        // the shorter way around
        const turn = Math.atan2(from.z * to.x - from.x * to.z, from.x * to.x + from.z * to.z);
        return to.clone().applyAxisAngle(new Vector3(0, 1, 0), turn * (1 / cosLat - 1));
    }

    /**
     * i.e. 48.21°N, 16.36°E
     */
    static toText(lat: number, lon: number): string {
        return `${Math.abs(lat).toFixed(2)}°${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(2)}°${lon < 0 ? 'W' : 'E'}`;
    }

}
