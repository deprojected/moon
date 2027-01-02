import { Canvas } from '@react-three/fiber';
import { createRef, useEffect } from 'react';
import { PCFSoftShadowMap } from 'three';

import { ISceneProps } from '../types/ISceneProps';
import { DISTANCE_MAX } from '../utils/CameraView';
import ControlsComponent from './ControlsComponent';
import MoonComponent from './MoonComponent';
import RenderComponent, { FOV } from './RenderComponent';


export const ID_CANVAS = 'dashcanvas';


const SceneComponent = (props: ISceneProps) => {

  const { cameraView, loadProgress, render, instant, moonView, exaggeration, inset } = { ...props };
  const canvasRef = createRef<HTMLCanvasElement>();

  useEffect(() => {

    console.debug('✨ building scene component', props, canvasRef.current);

    if (canvasRef.current) {
      canvasRef.current.id = ID_CANVAS;
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Canvas
      ref={canvasRef}
      style={{ position: 'absolute', left: inset.left, top: 0, height: `calc(100% - ${inset.bottom}px)`, width: `calc(100% - ${inset.left}px)` }}
      gl={{
        preserveDrawingBuffer: true,
        /**
         * https://github.com/pmndrs/postprocessing
         */
        powerPreference: "high-performance",
        antialias: false,
        stencil: false,
        depth: false
      }}
      frameloop="demand" // demand
      shadows={{ type: PCFSoftShadowMap, enabled: true, autoUpdate: true }}
      // camera={{ fov: 2.50, near: 80, far: 120 }}
      camera={{ fov: FOV, near: 0.1, far: 2 * DISTANCE_MAX }}
    >

      <MoonComponent moonView={moonView} exaggeration={exaggeration} loadProgress={loadProgress} />
      <ControlsComponent cameraView={cameraView} />
      <RenderComponent {...render} instant={instant} moonView={moonView} />

      {/* <axesHelper /> */}
      {/* <gridHelper scale={3} /> */}

    </Canvas>
  );
};

export default SceneComponent;
