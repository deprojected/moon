import type { BufferTarget, CanvasSource, Mp4OutputFormat, Output, VideoCodec } from "mediabunny";

// only needed for video export, loaded on demand so it does not add to the initial download
const loadMediabunny = () => import('mediabunny');

interface IEncoderChoice {
    codec: VideoCodec;
    hardwareAcceleration: HardwareAcceleration;
}

/**
 * an mp4 video encoded in the browser (WebCodecs, via mediabunny), after the globe app's ScreenshotUtil
 *
 * @author deprojected
 * @since 01.01.2027
 */
export class VideoUtil {

    /**
     * in order of preference (h.264 plays everywhere)
     */
    private static readonly CODECS: VideoCodec[] = ['avc', 'hevc', 'vp9', 'av1'];
    /**
     * the software encoder first: hardware encoders wrote h.264 with damaged blocks now and then in the globe app
     */
    private static readonly ACCELERATIONS: HardwareAcceleration[] = ['prefer-software', 'no-preference'];
    /**
     * constant quality per codec, lower is better (h.264 18 is close to visually lossless)
     */
    private static readonly QUANTIZERS: Partial<Record<VideoCodec, number>> = { avc: 18, hevc: 20, vp9: 72, av1: 72 };
    /**
     * bitrate for encoders without constant quality, 30 Mbit/s at 1280 x 800, an upper limit: a dark sky takes far less
     */
    private static readonly BITS_PER_PIXEL = 30_000_000 / (1280 * 800);
    /**
     * seconds, 0 makes every frame a key frame: between key frames the software encoder leaves bits of moved or changed text behind on the black sky
     */
    private static readonly KEY_FRAME_INTERVAL = 0;

    private frameIndex = 0;

    private constructor(private readonly output: Output<Mp4OutputFormat, BufferTarget>, private readonly source: CanvasSource, private readonly fps: number) {
    }

    private static async toChoice(width: number, height: number): Promise<IEncoderChoice> {
        if (typeof VideoEncoder !== 'undefined') {
            const { canEncodeVideo, QUALITY_HIGH } = await loadMediabunny();
            for (const codec of VideoUtil.CODECS) {
                for (const hardwareAcceleration of VideoUtil.ACCELERATIONS) {
                    if (await canEncodeVideo(codec, { width, height, quality: QUALITY_HIGH, hardwareAcceleration })) {
                        return { codec, hardwareAcceleration };
                    }
                }
            }
        }
        throw new Error('this browser can not encode video');
    }

    /**
     * @param canvas holds the frame to be added next, always of the same size
     */
    static async start(canvas: HTMLCanvasElement, fps: number): Promise<VideoUtil> {

        const { codec, hardwareAcceleration } = await VideoUtil.toChoice(canvas.width, canvas.height);
        const { BufferTarget, CanvasSource, Mp4OutputFormat, Output, Quality } = await loadMediabunny();

        const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
        const source = new CanvasSource(canvas, {
            codec,
            hardwareAcceleration,
            quality: new Quality({ quantizer: VideoUtil.QUANTIZERS[codec], bitrate: Math.round(canvas.width * canvas.height * VideoUtil.BITS_PER_PIXEL) }),
            keyFrameInterval: VideoUtil.KEY_FRAME_INTERVAL,
            latencyMode: 'quality'
        });
        output.addVideoTrack(source, { frameRate: fps });
        await output.start();
        return new VideoUtil(output, source, fps);

    }

    /**
     * encodes what the canvas shows, resolves once the encoder is ready for the next frame
     */
    async addFrame(): Promise<void> {
        await this.source.add(this.frameIndex / this.fps, 1 / this.fps);
        this.frameIndex++;
    }

    async finish(): Promise<Blob> {
        await this.output.finalize();
        const { buffer } = this.output.target;
        if (!buffer) {
            throw new Error('the video is empty');
        }
        return new Blob([buffer], { type: 'video/mp4' });
    }

    async cancel(): Promise<void> {
        if (this.output.state !== 'finalized' && this.output.state !== 'canceled') {
            await this.output.cancel().catch(error => console.warn('the video could not be discarded', error));
        }
    }

    static download(blob: Blob, fileName: string): void {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = fileName;
        anchor.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    }

}
