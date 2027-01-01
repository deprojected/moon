import { useFrame, useThree } from '@react-three/fiber';
// // @ts-expect-error no declaration
// import { N8AOPostPass } from "n8ao";
import { EffectComposer, EffectPass, RenderPass, SMAAEffect, SMAAPreset } from "postprocessing";
import { useEffect, useRef } from 'react';
import { HalfFloatType, Object3D, PerspectiveCamera, Vector2, Vector3 } from 'three';
import { OrbitControls } from 'three/examples/jsm/Addons.js';
import { IControlsProps } from '../types/IControlsProps';
import { ScreenshotUtil } from '../utils/ScreenshotUtil';
import { FOV, ID_CANVAS } from './SceneComponent';
import { TimeUtil } from '../utils/TimeUtil';

const ControlsComponent = (props: IControlsProps) => {

  const { instant, labelAnchors, sunPosition, handleStepForward } = { ...props };

  const { camera, gl, scene, size, invalidate } = useThree();

  const instantRef = useRef<number>(0);
  const labelAnchorsRef = useRef<Object3D[]>([]);
  const sunPositionRef = useRef<Vector3>(new Vector3());
  const controlsRef = useRef<OrbitControls>();
  const pointerUpRef = useRef<Vector2>();
  const pointerDownRef = useRef<Vector2>();

  const effectComposerRef = useRef<EffectComposer>();

  const handlePointerDown = (e: MouseEvent) => {
    if (e.target && (e.target as HTMLElement).id === ID_CANVAS) {
      pointerDownRef.current = new Vector2(e.clientX, e.clientY);
    }
  };

  const handlePointerUp = (e: MouseEvent) => {
    if (e.target && (e.target as HTMLElement).id === ID_CANVAS) {
      pointerUpRef.current = new Vector2(e.clientX, e.clientY);
      // invalidate();
    }
  };

  const handleKeyUp = (e: KeyboardEvent) => {

    // letters typed into a field of the panel are no shortcuts, i.e. the p of pm in a time
    if (e.target instanceof HTMLInputElement) {
      return;
    }

    if (e.key === 'p') {

      handleKeyUpP();

    } else if (e.key === 'f') {

      handleStepForward(TimeUtil.MILLISECONDS_PER_HOUR * 1);

    } else if (e.key === 'u') {

      handleStepForward(1);

    }

  };

  const handleKeyUpP = () => {

    console.debug('⚙ handle key up "p"');

    ScreenshotUtil.getInstance().renderToFrame(gl, camera, labelAnchorsRef.current, sunPositionRef.current, instantRef.current); // , scene, camera, 0
    if (ScreenshotUtil.getInstance().getFrameCount() === 1) {
      ScreenshotUtil.getInstance().exportToPng();
    }
    ScreenshotUtil.getInstance().removeFrame(0);

    handleStepForward(TimeUtil.MILLISECONDS_PER_HOUR * 1.5);

    setTimeout(() => {
      handleKeyUpP();
    }, 2500); // 2500

  }

  useEffect(() => {

    console.log('✨ building controls component', props);

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('wheel', handlePointerUp);
    window.addEventListener('keyup', handleKeyUp);

    effectComposerRef.current = new EffectComposer(gl, {
      // 8 bits show steps in the dark ground along the edge of the shadow
      frameBufferType: HalfFloatType
    });

    effectComposerRef.current.addPass(new RenderPass(scene, camera));
    effectComposerRef.current.addPass(new EffectPass(camera, new SMAAEffect({
      preset: SMAAPreset.ULTRA
    })));

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {

    console.log('⚙ updating controls component (instant)', instant);
    instantRef.current = instant;

  }, [instant]);

  useEffect(() => {

    console.log('⚙ updating controls component (labelAnchors)', labelAnchors);
    labelAnchorsRef.current = labelAnchors;

  }, [labelAnchors]);

  useEffect(() => {

    console.log('⚙ updating controls component (sunPosition)', sunPosition);
    sunPositionRef.current = sunPosition;

  }, [sunPosition]);


  useEffect(() => {

    console.log('⚙ updating controls component (camera, gl)', camera, gl);

    controlsRef.current = new OrbitControls(camera, gl.domElement);
    // controlsRef.current.enablePan = false;
    // controls.screenSpacePanning = true; // default
    controlsRef.current.enableDamping = false;
    // controls.zoomToCursor = true;

    // camera.near = 1;
    const pos = new Vector3(-100, 0, 0);
    camera.position.set(pos.x, pos.y, pos.z);
    controlsRef.current!.target.set(0, 0, 0);
    // turns the camera towards the moon, otherwise nothing is seen until the first drag
    controlsRef.current.update();

    controlsRef.current.addEventListener('change', () => {
      invalidate();
    });

    // initial target eval
    window.setTimeout(() => {
      pointerUpRef.current = new Vector2(window.innerWidth / 2, window.innerHeight / 2);
      invalidate();
    }, 100);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, gl, scene]);


  useEffect(() => {

    // three's field of view spans the height, on an upright view it is widened so the moon fits the width
    const perspective = camera as PerspectiveCamera;
    const aspect = size.width / size.height;
    perspective.fov = aspect < 1 ? 2 * Math.atan(Math.tan(FOV * Math.PI / 360) / aspect) * 180 / Math.PI : FOV;
    perspective.updateProjectionMatrix();
    effectComposerRef.current?.setSize(size.width, size.height);
    invalidate();

  }, [camera, size, invalidate]);

  useFrame(() => { // { gl, scene, camera }

    if (pointerUpRef.current) {

      if (pointerDownRef.current) {

        // console.log('pos', camera.position.x, ',', camera.position.y, ',', camera.position.z);
        // console.log('tgt', controlsRef.current!.target.x, ',', controlsRef.current!.target.y, ',', controlsRef.current!.target.z);

        if (pointerUpRef.current.clone().sub(pointerDownRef.current).length() < 3) {
          // nothing
        }
        pointerDownRef.current = undefined;

      }

      pointerUpRef.current = undefined;
      invalidate();

    }

    effectComposerRef.current?.render();

    // console.log('frame complete');

  }, 2);

  return <></>;

};

export default ControlsComponent;
