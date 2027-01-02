import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, EffectPass, RenderPass, SMAAEffect, SMAAPreset } from 'postprocessing';
import { MutableRefObject, useEffect, useRef } from 'react';
import { HalfFloatType, PerspectiveCamera } from 'three';
import { ICaptureApi, ICaptureJob } from '../types/ICaptureApi';
import { IInstantProps, IMoonViewProps } from '../types/ISceneProps';
import { CaptureFrameUtil, ICaptureSize } from '../utils/CaptureFrameUtil';
import { DirectionUtil } from '../utils/DirectionUtil';
import { loadFont } from '../utils/FontUtil';
import { FrameInfoUtil, ILabelStyle } from '../utils/FrameInfoUtil';
import { LabelUtil } from '../utils/LabelUtil';
import { MoonViewUtil } from '../utils/MoonViewUtil';
import { OrbitDiagramUtil } from '../utils/OrbitDiagramUtil';
import { SequenceUtil } from '../utils/SequenceUtil';
import { ShadowOutlineUtil } from '../utils/ShadowOutlineUtil';
import { VideoUtil } from '../utils/VideoUtil';

export interface IRenderProps {
  /**
   * shown on the picture, i.e. 48.21°N, 16.36°E, or a notice while the moon is not shown as seen from there
   */
  place: string;
  /**
   * whether the moon is seen from another side than from earth, the directions of up and of the earth are shown then
   */
  turned: boolean;
  /**
   * whether the maria are named
   */
  names: boolean;
  labelStyle: ILabelStyle;
  /**
   * whether the diagram of earth, moon and sunlight is shown
   */
  orbit: boolean;
  /**
   * whether the edges of the earth's shadow are shown while it is near the moon
   */
  shadowOutline: boolean;
  /**
   * size of the captured frames, their shape is marked on screen
   */
  frame: ICaptureSize;
  captureRef: MutableRefObject<ICaptureApi | undefined>;
  handleInstant: (instant: number) => void;
}

/**
 * field of view across the shorter side of the picture, degrees
 */
export const FOV = 2.5;
/**
 * captured frames are drawn with this many pixels per pixel of the output and side, and scaled down
 */
const SUPERSAMPLING = 2;

/**
 * longest wait for the browser to paint, it does not while the window is covered
 */
const PAINT_TIMEOUT = 100;

/**
 * resolves once the browser has shown what was drawn, so the page keeps up with a render; at once in a hidden tab, which is never painted
 */
const nextPaint = () => new Promise<void>(resolve => {
  if (document.hidden) {
    resolve();
    return;
  }
  const timeout = window.setTimeout(resolve, PAINT_TIMEOUT);
  requestAnimationFrame(() => {
    window.clearTimeout(timeout);
    // the callback itself still runs before the paint
    window.setTimeout(resolve);
  });
});

/**
 * draws the scene, with the frame info over it, on screen and into captured frames
 * has to come after everything that changes the scene, so a new instant has reached all of it when it is reported here
 */
const RenderComponent = (props: IRenderProps & IInstantProps & IMoonViewProps) => {

  const { instant, moonView, place, turned, names, labelStyle, orbit, shadowOutline, frame, captureRef, handleInstant } = props;
  const { camera, gl, scene, size, viewport, invalidate } = useThree();

  const composerRef = useRef<EffectComposer | undefined>(undefined);
  const overlayRef = useRef<HTMLCanvasElement | undefined>(undefined);
  const capturingRef = useRef<boolean>(false);
  // counts up when a render is stopped
  const generationRef = useRef<number>(0);
  const waitingRef = useRef<{ instant: number, resolve: () => void } | undefined>(undefined);
  // the functions handed out run over many renders and need the props of the current one
  const propsRef = useRef(props);
  propsRef.current = props;

  const drawInfo = (context: CanvasRenderingContext2D, output: ICaptureSize) => {
    const current = propsRef.current;
    const { width, height, scale } = CaptureFrameUtil.toLayout(output);
    const aspect = output.width / output.height;
    const view = camera.clone() as PerspectiveCamera;
    view.aspect = aspect;
    view.fov = CaptureFrameUtil.toCameraFov(FOV, aspect, output);
    view.updateProjectionMatrix();
    const { shadow } = current.moonView;
    context.save();
    context.scale(scale, scale);
    FrameInfoUtil.draw(context, {
      instant: current.instant,
      place: current.place,
      labels: current.names ? LabelUtil.toLabels(view, current.moonView, MoonViewUtil.toScale(current.moonView), width, height, current.labelStyle.size, current.orbit ? OrbitDiagramUtil.toCorner(width, height) : undefined, current.turned ? DirectionUtil.toCorner() : undefined) : [],
      labelStyle: current.labelStyle,
      orbit: current.orbit ? current.moonView : undefined,
      directions: current.turned ? DirectionUtil.toDirections(view) : undefined,
      shadow: current.shadowOutline && shadow ? ShadowOutlineUtil.toOutline(view, shadow, MoonViewUtil.toScale(current.moonView), width, height) : undefined
    }, width, height);
    context.restore();
  };

  /**
   * the camera and the buffers for the view on screen, or for the output while capturing
   */
  const applySize = (output?: ICaptureSize) => {
    const perspective = camera as PerspectiveCamera;
    const { width, height } = output ?? size;
    const { frame: shape } = propsRef.current;
    perspective.aspect = width / height;
    perspective.fov = CaptureFrameUtil.toCameraFov(FOV, perspective.aspect, output ?? shape);
    perspective.updateProjectionMatrix();
    const pixelRatio = output ? SUPERSAMPLING : viewport.dpr;
    if (gl.getPixelRatio() !== pixelRatio) {
      gl.setPixelRatio(pixelRatio);
    }
    // the canvas keeps its place on screen and shows the frame as a whole while capturing
    gl.domElement.style.objectFit = output ? 'contain' : '';
    composerRef.current?.setSize(width, height, false);
  };

  const renderFrame = (canvas: HTMLCanvasElement, output: ICaptureSize) => {
    // every time, as the view's size is set again when the window changes
    applySize(output);
    composerRef.current!.render();
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#000000';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(gl.domElement, 0, 0, canvas.width, canvas.height);
    drawInfo(context, output);
  };

  /**
   * the frame info on screen, over the part of the view that is captured
   */
  const drawOverlay = () => {
    const overlay = overlayRef.current;
    if (!overlay) {
      return;
    }
    const rect = CaptureFrameUtil.getCaptureRect(size.width, size.height, frame);
    const width = Math.round(rect.w * viewport.dpr);
    const height = Math.round(rect.h * viewport.dpr);
    if (overlay.width !== width || overlay.height !== height) {
      overlay.width = width;
      overlay.height = height;
    }
    Object.assign(overlay.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px`, outline: '1px dashed rgba(230, 200, 74, 0.6)', outlineOffset: '-1px', boxShadow: '0 0 0 100vmax rgba(0, 0, 0, 0.35)' });
    const context = overlay.getContext('2d')!;
    context.clearRect(0, 0, width, height);
    drawInfo(context, { id: frame.id, width, height });
  };

  const createCanvas = (output: ICaptureSize) => {
    const canvas = document.createElement('canvas');
    canvas.width = output.width;
    canvas.height = output.height;
    return canvas;
  };

  const startCapture = () => {
    capturingRef.current = true;
    gl.domElement.style.pointerEvents = 'none';
  };

  const endCapture = () => {
    capturingRef.current = false;
    gl.domElement.style.pointerEvents = '';
    applySizeRef.current();
    invalidate();
  };

  /**
   * resolves once the scene shows the instant
   */
  const showInstant = (next: number) => new Promise<void>(resolve => {
    if (propsRef.current.instant === next) {
      resolve();
    } else {
      waitingRef.current = { instant: next, resolve };
      propsRef.current.handleInstant(next);
    }
  });

  const renderVideo = async (job: ICaptureJob, onProgress: (frame: number) => void): Promise<string | undefined> => {

    const generation = ++generationRef.current;
    const isCurrent = () => generation === generationRef.current;
    const before = propsRef.current.instant;
    const fileName = `${SequenceUtil.toFileName(new Date())}.mp4`;
    const canvas = createCanvas(job.size);
    let video: VideoUtil | undefined;

    startCapture();
    try {
      await loadFont();
      video = await VideoUtil.start(canvas, job.fps);
      for (let i = 0; i < job.instants.length && isCurrent(); i++) {
        await showInstant(job.instants[i]);
        if (!isCurrent()) {
          break;
        }
        renderFrame(canvas, job.size);
        drawOverlayRef.current();
        await video.addFrame();
        onProgress(i + 1);
        await nextPaint();
      }
      if (!isCurrent()) {
        return undefined;
      }
      VideoUtil.download(await video.finish(), fileName);
      return fileName;
    } finally {
      await video?.cancel();
      endCapture();
      handleInstant(before);
    }

  };

  const stop = () => {
    generationRef.current++;
    waitingRef.current?.resolve();
    waitingRef.current = undefined;
  };

  const savePicture = async (output: ICaptureSize) => {
    await loadFont();
    const canvas = createCanvas(output);
    startCapture();
    try {
      renderFrame(canvas, output);
    } finally {
      endCapture();
    }
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) {
      throw new Error('the picture could not be created');
    }
    VideoUtil.download(blob, `${SequenceUtil.toFileName(new Date())}.png`);
  };

  // the view may have another size when a render ends than when it began
  const applySizeRef = useRef(applySize);
  applySizeRef.current = applySize;
  const drawOverlayRef = useRef(drawOverlay);
  drawOverlayRef.current = drawOverlay;

  useEffect(() => {

    const composer = new EffectComposer(gl, {
      // 8 bits show steps in the dark ground along the edge of the shadow
      frameBufferType: HalfFloatType
    });
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new EffectPass(camera, new SMAAEffect({ preset: SMAAPreset.ULTRA })));
    composerRef.current = composer;

    const overlay = document.createElement('canvas');
    overlay.style.cssText = 'position: absolute; pointer-events: none; box-sizing: border-box;';
    gl.domElement.parentElement!.appendChild(overlay);
    overlayRef.current = overlay;

    // canvas text does not wait for the font, draw again once it is there
    loadFont().then(() => invalidate());

    return () => {
      composer.dispose();
      overlay.remove();
    };

  }, [gl, scene, camera, invalidate]);

  useEffect(() => {
    captureRef.current = { renderVideo, stop, savePicture };
    // they read everything that changes through refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera]);

  useEffect(() => {
    if (!capturingRef.current) {
      applySizeRef.current();
      invalidate();
    }
  }, [size, frame, viewport.dpr, invalidate]);

  useEffect(() => {
    if (waitingRef.current?.instant === instant) {
      waitingRef.current.resolve();
      waitingRef.current = undefined;
    }
    invalidate();
  }, [instant, moonView, place, turned, names, labelStyle, orbit, shadowOutline, invalidate]);

  useFrame(() => {

    if (capturingRef.current || !composerRef.current || !overlayRef.current) {
      return;
    }
    composerRef.current.render();

    drawOverlay();

  }, 2);

  return null;

};

export default RenderComponent;
