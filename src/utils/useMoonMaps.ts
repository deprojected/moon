import { useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { ClampToEdgeWrapping, DataTexture, FloatType, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, NearestFilter, PixelFormat, RedFormat, RepeatWrapping, RGFormat, SRGBColorSpace, Texture, TextureDataType, TextureLoader, WebGLRenderer } from "three";
import { AssetUtil } from "./AssetUtil";
import { IRelief } from "./ReliefUtil";

/**
 * the textures of the moon
 */
export interface IMoonMaps {
    color: Texture;
    heights: Texture;
    slopes: Texture;
}

const loadRelief = (url: string): Promise<IRelief> => new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./ReliefWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ relief?: IRelief, error?: string }>) => {
        worker.terminate();
        if (e.data.relief) {
            resolve(e.data.relief);
        } else {
            reject(new Error(e.data.error));
        }
    };
    worker.onerror = e => {
        worker.terminate();
        reject(new Error(e.message));
    };
    worker.postMessage(new URL(url, window.location.href).href);
});

const createTexture = (data: Float32Array | Uint16Array, relief: IRelief, format: PixelFormat, type: TextureDataType): DataTexture => {
    const texture = new DataTexture(data, relief.width, relief.height, format, type);
    texture.wrapS = RepeatWrapping;
    texture.wrapT = ClampToEdgeWrapping;
    texture.needsUpdate = true;
    return texture;
};

const loadMaps = async (gl: WebGLRenderer): Promise<IMoonMaps> => {

    const [relief, color] = await Promise.all([
        loadRelief(AssetUtil.url('images/map_bump_land.png')),
        new TextureLoader().loadAsync(AssetUtil.url('images/color_land.jpg'))
    ]);

    const heights = createTexture(relief.heights, relief, RedFormat, FloatType);
    const filter = gl.extensions.has('OES_texture_float_linear') ? LinearFilter : NearestFilter;
    heights.minFilter = filter;
    heights.magFilter = filter;

    const anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    const slopes = createTexture(relief.slopes, relief, RGFormat, HalfFloatType);
    slopes.magFilter = LinearFilter;
    slopes.minFilter = LinearMipmapLinearFilter;
    slopes.generateMipmaps = true;
    slopes.anisotropy = anisotropy;

    color.colorSpace = SRGBColorSpace;
    color.wrapS = RepeatWrapping;
    color.anisotropy = anisotropy;

    return { color, heights, slopes };

};

/**
 * the textures of the moon, undefined until all of them are loaded
 */
export const useMoonMaps = (): IMoonMaps | undefined => {

    const { gl } = useThree();
    const [maps, setMaps] = useState<IMoonMaps>();

    useEffect(() => {
        let active = true;
        loadMaps(gl)
            .then(loaded => active && setMaps(loaded))
            .catch(error => console.error('the maps of the moon could not be loaded', error));
        return () => {
            active = false;
        };
    }, [gl]);

    return maps;

};
