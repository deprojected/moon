import { Apsis, ApsisKind, Body, EclipticGeoMoon, GeoMoon, GeoVector, HourAngle, MoonPhase, NextLunarApsis, Observer, ObserverVector, RotateVector, RotationAxis, SearchLunarApsis, Rotation_EQD_EQJ, Rotation_HOR_EQJ, KM_PER_AU, Vector } from "astronomy-engine";
import { Matrix4, Vector3 } from "three";
import { IEarthShadow, IMoonView } from "../types/IMoonView";
import { IObserver, TViewFrom, TViewUp } from "../types/IObserver";

const DEG = Math.PI / 180;
/**
 * the moon is drawn at its own size at this distance, in the middle between the closest and the farthest
 */
const MEAN_DISTANCE_KM = 381762;
const DAY_MILLIS = 86400000;
/**
 * longer than any time between two perigees
 */
const MAX_PERIGEE_DAYS = 30;

const SUN_RADIUS_KM = 695700;
/**
 * with the part of the atmosphere that lets no light through, as astronomy-engine has it for the times of eclipses
 */
const EARTH_SHADOW_RADIUS_KM = 6459;
const MOON_RADIUS_KM = 1737.4;
/**
 * the shadow is known from this distance to the edge of the moon on, about two hours before they meet
 */
const SHADOW_NEAR_KM = 7000;

/**
 * the moon at its closest to the earth
 */
interface IPerigee {
    instant: number;
    /**
     * ecliptic longitude in degrees
     */
    lon: number;
}

/**
 * orientation and light of the moon for a place on earth and an instant (astronomy-engine)
 * everything is computed in one frame (J2000 equator), then turned into the scene, so the moon and its light always fit together
 *
 * @author deprojected
 * @since 01.01.2027
 */
export class MoonViewUtil {

    /**
     * the perigees before and after the last instant asked for, searching them takes longer than all the rest
     */
    private static perigees?: [IPerigee, IPerigee];

    /**
     * @param from the center of the earth has no zenith, north is up there
     */
    static toView(instant: number, observer: IObserver, up: TViewUp, from: TViewFrom = 'place'): IMoonView {

        const date = new Date(instant);
        const place = new Observer(observer.lat, observer.lon, observer.height);

        // from the center of the earth, then from the observer and from the moon
        const moon = MoonViewUtil.toVector3(GeoMoon(date));
        const sun = MoonViewUtil.toVector3(GeoVector(Body.Sun, date, true));
        const fromObserver = moon.clone().sub(MoonViewUtil.toVector3(ObserverVector(date, place, false)));
        const fromCenter = from === 'center';
        const seen = fromCenter ? moon : fromObserver;
        const toObserver = seen.clone().negate().normalize();
        const toSun = sun.clone().sub(moon).normalize();

        // axes of the moon: x through the middle of the near side, z through the north pole
        const axis = RotationAxis(Body.Moon, date);
        const ra = axis.ra * 15 * DEG;
        const spin = axis.spin * DEG;
        const moonZ = MoonViewUtil.toVector3(axis.north).normalize();
        const node = new Vector3(-Math.sin(ra), Math.cos(ra), 0);
        const moonX = node.clone().multiplyScalar(Math.cos(spin)).addScaledVector(moonZ.clone().cross(node), Math.sin(spin));
        const moonY = moonZ.clone().cross(moonX);

        // axes of the picture
        const zenith = MoonViewUtil.toVector3(RotateVector(Rotation_HOR_EQJ(date, place), new Vector(0, 0, 1, GeoMoon(date).t))).normalize();
        const north = MoonViewUtil.toVector3(RotateVector(Rotation_EQD_EQJ(date), new Vector(0, 0, 1, GeoMoon(date).t))).normalize();
        let upward = MoonViewUtil.toPerpendicular(up === 'sky' && !fromCenter ? zenith : north, toObserver);
        if (upward.lengthSq() < 1e-12) {
            // the moon is exactly in the zenith, where no direction is up
            upward = MoonViewUtil.toPerpendicular(north, toObserver);
        }
        upward.normalize();
        const right = upward.clone().cross(toObserver);

        const toScene = (v: Vector3) => new Vector3(-v.dot(toObserver), v.dot(upward), v.dot(right));
        const toPlace = (v: Vector3) => ({ lat: Math.asin(v.dot(moonZ)) / DEG, lon: Math.atan2(v.dot(moonY), v.dot(moonX)) / DEG });

        const poleInScene = toScene(moonZ);

        return {
            subObserver: toPlace(toObserver),
            subSolar: toPlace(toSun),
            distanceKm: seen.length() * KM_PER_AU,
            fromCenter,
            poleAngle: Math.atan2(-poleInScene.z, poleInScene.y) / DEG,
            altitude: 90 - fromObserver.angleTo(zenith) / DEG,
            // the unturned moon has its near side at -x, north at y and east at z (see toPosition)
            rotation: new Matrix4().makeBasis(toScene(moonX).negate(), poleInScene, toScene(moonY)),
            sunDirection: toScene(toSun),
            phaseAngle: MoonPhase(date),
            perigeeAngle: MoonViewUtil.toPerigeeAngle(instant),
            placeAngle: HourAngle(Body.Sun, date, place) * 15,
            litPart: (1 + toSun.dot(toObserver)) / 2,
            shadow: MoonViewUtil.toShadow(sun, moon, toScene)
        };

    }

    /**
     * the cones of the earth's shadow cut where the moon is
     * @param sun and moon from the center of the earth, in astronomical units
     */
    private static toShadow(sun: Vector3, moon: Vector3, toScene: (v: Vector3) => Vector3): IEarthShadow | undefined {
        const axis = sun.clone().negate().normalize();
        const behindEarth = moon.dot(axis);
        if (behindEarth <= 0) {
            return undefined;
        }
        const center = axis.clone().multiplyScalar(behindEarth).sub(moon).multiplyScalar(KM_PER_AU);
        const length = 1 + behindEarth / sun.length();
        const umbra = SUN_RADIUS_KM - length * (SUN_RADIUS_KM - EARTH_SHADOW_RADIUS_KM);
        const penumbra = length * (SUN_RADIUS_KM + EARTH_SHADOW_RADIUS_KM) - SUN_RADIUS_KM;
        const distance = center.length();
        if (distance > penumbra + MOON_RADIUS_KM + SHADOW_NEAR_KM) {
            return undefined;
        }
        return {
            center: toScene(center).divideScalar(1000),
            axis: toScene(axis),
            umbra: umbra / 1000,
            penumbra: penumbra / 1000,
            depth: Math.max(0, Math.min(1, (penumbra + MOON_RADIUS_KM - distance) / (penumbra - umbra))),
            eclipse: distance < umbra - MOON_RADIUS_KM ? 'total' : distance < umbra + MOON_RADIUS_KM ? 'partial' : distance < penumbra + MOON_RADIUS_KM ? 'penumbral' : undefined
        };
    }

    /**
     * the closest point of the orbit as a phase angle, see IMoonView
     * its longitude goes evenly from one perigee to the next, so the moon is there just when it is closest; the sun pulls it back and forth in between
     */
    static toPerigeeAngle(instant: number): number {
        if (!MoonViewUtil.perigees || instant < MoonViewUtil.perigees[0].instant || instant > MoonViewUtil.perigees[1].instant) {
            MoonViewUtil.perigees = MoonViewUtil.toPerigees(instant);
        }
        const [before, after] = MoonViewUtil.perigees;
        const turn = ((after.lon - before.lon + 540) % 360) - 180;
        const lon = before.lon + turn * (instant - before.instant) / (after.instant - before.instant);
        const date = new Date(instant);
        const sunLon = EclipticGeoMoon(date).lon - MoonPhase(date);
        return ((lon - sunLon) % 360 + 360) % 360;
    }

    private static toPerigees(instant: number): [IPerigee, IPerigee] {
        const toPerigee = (apsis: Apsis): IPerigee => ({ instant: apsis.time.date.getTime(), lon: EclipticGeoMoon(apsis.time).lon });
        let apsis = SearchLunarApsis(new Date(instant - MAX_PERIGEE_DAYS * DAY_MILLIS));
        let before: IPerigee | undefined;
        for (; ;) {
            if (apsis.kind === ApsisKind.Pericenter) {
                const perigee = toPerigee(apsis);
                if (before && perigee.instant >= instant) {
                    return [before, perigee];
                }
                before = perigee;
            }
            apsis = NextLunarApsis(apsis);
        }
    }

    /**
     * size of the moon in the scene, where the camera stays at the same distance, the same from all sides, so the moon keeps its size while the view is turned
     */
    static toScale(moonView: IMoonView): number {
        return MEAN_DISTANCE_KM / moonView.distanceKm;
    }

    /**
     * position of a selenographic place (degrees, east and north positive) on the unturned moon
     */
    static toPosition(lat: number, lon: number, radius: number): Vector3 {
        const cosLat = Math.cos(lat * DEG);
        return new Vector3(-cosLat * Math.cos(lon * DEG), Math.sin(lat * DEG), cosLat * Math.sin(lon * DEG)).multiplyScalar(radius);
    }

    private static toVector3(v: { x: number, y: number, z: number }): Vector3 {
        return new Vector3(v.x, v.y, v.z);
    }

    private static toPerpendicular(v: Vector3, normal: Vector3): Vector3 {
        return v.clone().addScaledVector(normal, -v.dot(normal));
    }

}
