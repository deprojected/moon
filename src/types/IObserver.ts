/**
 * a place on earth the moon is observed from
 */
export interface IObserver {
  /**
   * geodetic latitude in degrees, north positive
   */
  lat: number;
  /**
   * longitude in degrees, east positive
   */
  lon: number;
  /**
   * meters above sea level
   */
  height: number;
}

/**
 * what is up in the picture: the observer's zenith (sky, the moon as it is seen from the place), or celestial north
 */
export type TViewUp = 'sky' | 'north';
