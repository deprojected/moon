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
   * from the observer to the center of the moon
   */
  distanceKm: number;
  /**
   * the moon's north pole against the up direction of the view, degrees, counterclockwise (towards celestial east with north up)
   */
  poleAngle: number;
  /**
   * altitude of the moon's center above the horizon without refraction, degrees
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
}
