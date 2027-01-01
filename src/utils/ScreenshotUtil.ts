import { Camera, Object3D, Vector2, Vector3, WebGLRenderer } from 'three';
import { IScreenshot } from '../types/IScreenshot';
import { FONT_FAMILY } from './FontUtil';
import { ObjectUtil } from './ObjectUtil';

/**
 * utility type for taking snapshots of the current scene and exporting it to either PNG or GIF
 *
 * @author deprojected
 * @since 13.01.2021
 */
export class ScreenshotUtil {

    // static readonly OUTPUT_DIM_X = 1280;
    // static readonly OUTPUT_DIM_Y = 800;

    static readonly OUTPUT_DIM_X = 1600 * 1;
    static readonly OUTPUT_DIM_Y = 1024 * 1;

    static getInstance(): ScreenshotUtil {
        if (!this.instance) {
            this.instance = new ScreenshotUtil();
        }
        return this.instance;
    }

    private static instance: ScreenshotUtil;

    // private screenshotOptions: IScreenshotOptions | undefined;
    private readonly frames: IScreenshot[];
    private counter: number;

    private constructor() {
        this.frames = [];
        this.counter = 0;
    }

    setDelay(frameIndex: number, delay: number): void {
        this.frames[frameIndex].delay = delay;
    }

    getFrameCount(): number {
        return this.frames.length;
    }

    getFrame(frameIndex: number): IScreenshot {
        return this.frames[frameIndex];
    }

    removeFrame(frameIndex: number): void {
        this.frames.splice(frameIndex, 1);
    }

    renderToFrame(gl: WebGLRenderer, camera: Camera, labelAnchors: Object3D[], sunPosition: Vector3, instant: number) {

        // console.warn('renderToFrame');
        this.frames.push({
            canvas: this.renderToCanvas(gl, camera, labelAnchors, sunPosition, instant), // , scene, camera, instant
            delay: 50
        });

        // console.log('frames', this.frames);

    }

    // exportToGif() {

    //     const gifEncoder = new GIFEncoder(ScreenshotUtil.OUTPUT_DIM_X, ScreenshotUtil.OUTPUT_DIM_Y, 'neuquant', false);
    //     gifEncoder.setDelay(50);

    //     gifEncoder.start();
    //     this.frames.forEach(gifFrame => {
    //         gifEncoder.setDelay(gifFrame.delay);
    //         gifEncoder.addFrame(gifFrame.canvas.getContext('2d'));
    //     });
    //     gifEncoder.finish();

    //     const data = gifEncoder.out.data;
    //     // console.log('data', data);
    //     const blob = new Blob([new Uint8Array(data)], {
    //         type: 'image/gif'
    //     });

    //     const anchor = document.createElement('a');
    //     anchor.href = URL.createObjectURL(blob);
    //     anchor.download = `canvas_3d_${Date.now()}.gif`;
    //     anchor.click();

    // }

    exportToPng() {

        this.frames[0].canvas.toBlob(
            blob => {
                const a = document.createElement('a');
                const url = URL.createObjectURL(blob!);
                a.href = url;
                a.download = `canvas_3d_${this.counter.toString().padStart(4, '0')}`;
                a.click();
                this.counter++;
            },
            'image/png',
            1.0
        )

    }

    renderToCanvas(gl: WebGLRenderer, camera: Camera, labelAnchors: Object3D[], sunPosition: Vector3, instant: number): HTMLCanvasElement { // , scene: Scene, camera: Camera, instant: number

        // gl.render(scene, camera);

        console.log('window.devicePixelRatio', window.devicePixelRatio);

        const outputCanvas = document.createElement('canvas');
        outputCanvas.width = ScreenshotUtil.OUTPUT_DIM_X;
        outputCanvas.height = ScreenshotUtil.OUTPUT_DIM_Y;
        outputCanvas.style.width = 'inherit'; // for correct width in the preview window
        const outputContext = outputCanvas.getContext('2d')!;

        outputContext.lineCap = 'round';
        outputContext.lineJoin = 'round';

        outputContext.fillStyle = '#000001';
        // console.log('document.body.style.backgroundColor', document.body.style.backgroundColor);
        outputContext.fillRect(0, 0, outputCanvas.width, outputCanvas.height);

        outputContext.fillStyle = 'rgba(153, 153, 153, 1)';
        outputContext.strokeStyle = '#666666AA';
        outputContext.lineWidth = 2;
        outputContext.font = `24px ${FONT_FAMILY}`;


        const scaleY = outputCanvas.height / gl.domElement.height;
        const dimX = gl.domElement.width * scaleY;
        const dimY = gl.domElement.height * scaleY;
        const offX = (ScreenshotUtil.OUTPUT_DIM_X - dimX) / 2;
        const offY = (ScreenshotUtil.OUTPUT_DIM_Y - dimY) / 2;

        // console.log('offX', offX, 'offY', offY, 'scaleY', scaleY);
        const yOff = -5;
        const yOffText = 5;

        outputContext.drawImage(gl.domElement, offX, offY + yOff, dimX, dimY);

        const drawLabel = (object: Object3D) => {

            const worldPositionB: Vector3 = new Vector3();
            object.getWorldPosition(worldPositionB);
            // console.log('worldPositionB', worldPositionB);

            let transparencyC = 1; // camera
            let transparencyS = 1; // sun

            const cd = camera.position.clone().normalize().dot(worldPositionB.clone().normalize());
            if (cd < 0.1) {
                if (cd > 0) {
                    transparencyC = ObjectUtil.mapValues(cd, {
                        min: 0.0,
                        max: 0.1
                    }, {
                        min: 0.0,
                        max: 1.0
                    });
                } else {
                    transparencyC = 0;
                }
            }

            const ld = sunPosition.clone().normalize().dot(worldPositionB.clone().normalize());
            if (ld < 0.1) {
                if (ld > -0.1) {
                    transparencyS = ObjectUtil.mapValues(ld, {
                        min: -0.1,
                        max: 0.1
                    }, {
                        min: 0.2,
                        max: 1
                    });
                } else {
                    transparencyS = 0.2;
                }
            }
            outputContext.fillStyle = `rgba(153, 153, 153, ${transparencyS * transparencyC})`;
            outputContext.strokeStyle = `rgba(204, 204, 204, ${transparencyS * transparencyC * 0.67})`;

            // console.log('ld', ld, 'cd', cd, object.name, transparencyL);

            const projected = worldPositionB.project(camera);
            // console.log('projected', projected);

            const relPosX = - gl.domElement.width / 2 * projected.x * scaleY;
            const relPosY = gl.domElement.height / 2 * projected.y * scaleY;
            const relPosL = Math.sqrt(relPosX ** 2 + relPosY ** 2);
            const relPosXU = relPosX / relPosL;
            const relPosYU = relPosY / relPosL;
            // console.log('relPosXU', relPosXU, 'relPosYU', relPosYU, 'relPosL', relPosL);

            const labelLine1X = ScreenshotUtil.OUTPUT_DIM_X / 2 - relPosXU * 438;
            const labelLine1Y = ScreenshotUtil.OUTPUT_DIM_Y / 2 - relPosYU * 438;

            const leaderV = new Vector2(relPosXU, relPosYU); // leader line vector
            const horizoV = new Vector2(1, 0);

            const labelD = leaderV.dot(horizoV);
            console.log(object.name, labelD);

            // labelD positive value are left, negative values are right
            const threshold = 0.05;
            if (Math.abs(labelD) < threshold) { // close to vertical, draw both
                const transparencyL = ObjectUtil.mapValues(labelD, {
                    min: -threshold,
                    max: threshold
                }, {
                    min: 0,
                    max: 1
                });
                const transparencyR = 1 - transparencyL;

                // console.log('left', transparencyL);
                // console.log('right', transparencyR);

                outputContext.fillStyle = `rgba(153, 153, 153, ${transparencyS * transparencyC * transparencyL})`;
                const textMetrics = outputContext.measureText(object.name);
                outputContext.fillText(object.name, labelLine1X - textMetrics.width - 6, labelLine1Y + yOffText + yOff);

                outputContext.fillStyle = `rgba(153, 153, 153, ${transparencyS * transparencyC * transparencyR})`;
                outputContext.fillText(object.name, labelLine1X + 6, labelLine1Y + yOffText + yOff);

            } else if (Math.sign(labelD) === 1) { // left
                outputContext.fillStyle = `rgba(153, 153, 153, ${transparencyS * transparencyC})`;
                const textMetrics = outputContext.measureText(object.name);
                console.log('left', 1, labelLine1X - textMetrics.width - 6, labelLine1Y + yOffText + yOff, transparencyS * transparencyC);
                outputContext.fillText(object.name, labelLine1X - textMetrics.width - 6, labelLine1Y + yOffText + yOff);
            } else { // right
                outputContext.fillStyle = `rgba(153, 153, 153, ${transparencyS * transparencyC})`;
                console.log('right', 1);
                outputContext.fillText(object.name, labelLine1X + 6, labelLine1Y + yOffText + yOff);
            }

            outputContext.beginPath();

            outputContext.moveTo(ScreenshotUtil.OUTPUT_DIM_X / 2 - relPosX, ScreenshotUtil.OUTPUT_DIM_Y / 2 - relPosY + yOff);
            outputContext.lineTo(labelLine1X, labelLine1Y + yOff);

            outputContext.stroke();
            outputContext.closePath();

            // const textMetrics = outputContext.measureText(object.name);
            // outputContext.fillText(object.name, relPosX > 0 ? labelLine1X - textMetrics.width - 4 : labelLine1X + 4, labelLine1Y + 4 + yOff);

        };

        labelAnchors.forEach(labelAnchor => drawLabel(labelAnchor));

        // // eslint-disable-next-line @typescript-eslint/no-explicit-any
        // for (const label in (gl as any)['mpositions']) {
        //     // eslint-disable-next-line @typescript-eslint/no-explicit-any
        //     drawLabel(label, (gl as any)['mpositions'][label]);
        // }

        outputContext.fillStyle = '#999999FF';

        // outputContext.fillText(`vertical exaggeration: 2`, 20, toY(lowestElevation) + yOffText);

        outputContext.font = `36px ${FONT_FAMILY}`;

        outputContext.fillText(new Date(instant).toISOString(), 20, 38);

        // outputContext.beginPath();

        // const y0 = toY(-5000)
        // const drawProfile = (ex: number) => {
        //     outputContext.beginPath();
        //     outputContext.moveTo(20, y0 - 12 * ex);
        //     outputContext.lineTo(75, y0 - 12 * ex);
        //     outputContext.lineTo(95, y0 - 16 * ex);
        //     outputContext.lineTo(105, y0 - 16 * ex);
        //     outputContext.lineTo(125, y0 - 8 * ex);
        //     outputContext.lineTo(155, y0 - 8 * ex);
        //     outputContext.lineTo(175, y0 - 16 * ex);
        //     outputContext.lineTo(185, y0 - 16 * ex);
        //     outputContext.lineTo(205, y0 - 12 * ex);
        //     outputContext.lineTo(333, y0 - 12 * ex);
        //     outputContext.stroke();
        //     outputContext.closePath();
        // };
        // outputContext.setLineDash([2, 5]);
        // drawProfile(1);
        // outputContext.setLineDash([]);
        // drawProfile(2);


        return outputCanvas;

    }

}