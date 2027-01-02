import { Matrix4, Vector3 } from "three";

/**
 * the moon as seen by an observer at an instant
 */
export interface IMoonView {
  /**
   * selenographic place in the middle of the disc (libration), degrees, east and north positive
   */
  subObserver: { lat: number, lon: number };
  /**
   * selenographic place where the sun is in the zenith, degrees, east and north positive
   */
  subSolar: { lat: number, lon: number };
  /**
   * from the observer, or the center of the earth if seen from there, to the center of the moon
   */
  distanceKm: number;
  /**
   * seen from the center of the earth instead of the place
   */
  fromCenter: boolean;
  /**
   * the moon's north pole against the up direction of the view, degrees, counterclockwise (towards celestial east with north up)
   */
  poleAngle: number;
  /**
   * altitude of the moon's center above the horizon of the place, also if it is seen from the center of the earth, without refraction, degrees
   */
  altitude: number;
  /**
   * turns the moon into the scene, where the observer is on the negative x axis and y is up
   */
  rotation: Matrix4;
  /**
   * unit vector from the moon to the sun in the scene
   */
  sunDirection: Vector3;
  /**
   * how far the moon is ahead of the sun as seen from the earth, degrees, 0 is new, 90 first quarter, 180 full moon
   */
  phaseAngle: number;
  /**
   * where the orbit comes closest to the earth, as the phase angle the moon has there, degrees, 0 to 360
   */
  perigeeAngle: number;
  /**
   * how far the place has turned on since the sun was in its south (or north), degrees, 0 is noon, 180 midnight
   */
  placeAngle: number;
  /**
   * lit part of the disc the observer sees, 0 to 1
   */
  litPart: number;
}
