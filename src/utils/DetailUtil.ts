/**
 * how finely the moon is drawn
 */
export interface IDetail {
    /**
     * in public/images/
     */
    colorMap: string;
    heightMap: string;
    /**
     * columns and rows of the mesh, one for every second sample of the heightmap
     * it only makes the outline and the shadows cast, the shading has the full detail of the heightmap
     */
    segments: [number, number];
    /**
     * side of the shadow map, a texel is much finer than the mesh that casts the shadow
     */
    shadowMapSize: number;
}

const FULL: IDetail = {
    colorMap: 'color_land.jpg',
    heightMap: 'map_bump_land.png',
    segments: [2880, 1440],
    shadowMapSize: 8192
};

/**
 * maps of half the width and height, about a quarter of the memory and of the download
 * a shadow map of 2048 would let light through to the night side along its edge
 */
const LIGHT: IDetail = {
    colorMap: 'color_land_small.jpg',
    heightMap: 'map_bump_land_small.png',
    segments: [1440, 720],
    shadowMapSize: 4096
};

/**
 * gigabytes up to which a device gets the light version
 */
const LOW_MEMORY = 4;

/**
 * the full detail takes more than a gigabyte, browsers on tablets and phones end the page for it
 *
 * @author deprojected
 * @since 01.01.2027
 */
export class DetailUtil {

    /**
     * @param touch whether the main pointer is a finger, which tells tablets and phones from laptops with a touch screen
     * @param memory of the device in gigabytes, undefined where the browser does not tell (safari, firefox)
     */
    static toDetail(touch: boolean, memory?: number): IDetail {
        return touch || memory !== undefined && memory <= LOW_MEMORY ? LIGHT : FULL;
    }

    private static detail?: IDetail;

    /**
     * stays the same while the page is open
     */
    static getDetail(): IDetail {
        return DetailUtil.detail ??= DetailUtil.toDetail(window.matchMedia('(pointer: coarse)').matches, (navigator as Navigator & { deviceMemory?: number }).deviceMemory);
    }

}
