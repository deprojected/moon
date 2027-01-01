import { useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { ClampToEdgeWrapping, DataTexture, FloatType, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, NearestFilter, PixelFormat, RedFormat, RepeatWrapping, RGFormat, SRGBColorSpace, Texture, TextureDataType, TextureLoader, WebGLRenderer } from "three";
import { AssetUtil } from "./AssetUtil";
import { DetailUtil } from "./DetailUtil";
import { FetchUtil } from "./FetchUtil";
import { LoadProgress } from "./LoadProgress";
import { IRelief } from "./ReliefUtil";

/**
 * the textures of the moon
 */
export interface IMoonMaps {
    color: Texture;
    /**
     * undefined until the relief is loaded, the moon is a smooth ball until then
     */
    heights?: Texture;
    slopes?: Texture;
}

const loadRelief = (url: string, onProgress: (loaded: number, total: number) => void): Promise<IRelief> => new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./ReliefWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ relief?: IRelief, error?: string, loaded?: number, total?: number }>) => {
        if (e.data.loaded !== undefined) {
            onProgress(e.data.loaded, e.data.total ?? 0);
            return;
        }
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

const loadColor = async (gl: WebGLRenderer, onProgress: (loaded: number, total: number) => void): Promise<Texture> => {
    const url = URL.createObjectURL(await FetchUtil.fetchBlob(AssetUtil.url(`images/${DetailUtil.getDetail().colorMap}`), onProgress));
    try {
        const color = await new TextureLoader().loadAsync(url);
        color.colorSpace = SRGBColorSpace;
        color.wrapS = RepeatWrapping;
        color.anisotropy = toAnisotropy(gl);
        return color;
    } finally {
        URL.revokeObjectURL(url);
    }
};

const toAnisotropy = (gl: WebGLRenderer): number => Math.min(8, gl.capabilities.getMaxAnisotropy());

const toReliefMaps = (gl: WebGLRenderer, relief: IRelief): Pick<IMoonMaps, 'heights' | 'slopes'> => {

    const heights = createTexture(relief.heights, relief, RedFormat, FloatType);
    const filter = gl.extensions.has('OES_texture_float_linear') ? LinearFilter : NearestFilter;
    heights.minFilter = filter;
    heights.magFilter = filter;

    const slopes = createTexture(relief.slopes, relief, RGFormat, HalfFloatType);
    slopes.magFilter = LinearFilter;
    slopes.minFilter = LinearMipmapLinearFilter;
    slopes.generateMipmaps = true;
    slopes.anisotropy = toAnisotropy(gl);

    return { heights, slopes };

};

/**
 * the textures of the moon, undefined until the color map is loaded
 * the relief, more than twice as large, is only asked for then: side by side both would take as long, and the moon be seen later
 */
export const useMoonMaps = (loadProgress: LoadProgress): IMoonMaps | undefined => {

    const { gl } = useThree();
    const [maps, setMaps] = useState<IMoonMaps>();

    useEffect(() => {
        let active = true;
        const reliefUrl = AssetUtil.url(`images/${DetailUtil.getDetail().heightMap}`);
        // both downloads are shown as one
        let colorSize = 0;
        let reliefSize = 0;
        FetchUtil.fetchSize(reliefUrl).then(size => reliefSize = size);
        const load = async () => {
            const color = await loadColor(gl, (loaded, total) => {
                colorSize = loaded;
                if (active) {
                    loadProgress.setBytes(loaded, total && reliefSize ? total + reliefSize : 0);
                }
            });
            if (!active) {
                return;
            }
            setMaps({ color });
            loadProgress.setStage('relief');
            const relief = await loadRelief(reliefUrl, (loaded, total) => active && loadProgress.setBytes(colorSize + loaded, total && colorSize + total));
            if (active) {
                setMaps({ color, ...toReliefMaps(gl, relief) });
                loadProgress.setStage('complete');
            }
        };
        load().catch(error => {
            console.error('the maps of the moon could not be loaded', error);
            if (active) {
                loadProgress.setStage('failed', error instanceof Error ? error.message : String(error));
            }
        });
        return () => {
            active = false;
        };
    }, [gl, loadProgress]);

    return maps;

};
