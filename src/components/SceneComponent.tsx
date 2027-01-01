import { Canvas } from '@react-three/fiber';
import { createRef, useEffect } from 'react';
import { PCFSoftShadowMap } from 'three';

import { ISceneProps } from '../types/ISceneProps';
import ControlsComponent from './ControlsComponent';
import MoonComponent from './MoonComponent';


export const ID_CANVAS = 'dashcanvas';
/**
 * field of view across the shorter side of the view, degrees
 */
export const FOV = 2.5;

const SceneComponent = (props: ISceneProps) => {

  const { controls, globe, sun, moonView, exaggeration, left } = { ...props };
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
      style={{ position: 'absolute', left, top: 0, height: '100%', width: `calc(100% - ${left}px)` }}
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
      camera={{ fov: FOV, near: 0.1, far: 200 }}
    >

      <MoonComponent {...globe} {...sun} moonView={moonView} exaggeration={exaggeration} />
      <ControlsComponent {...controls} />

      {/* <axesHelper /> */}
      {/* <gridHelper scale={3} /> */}

    </Canvas>
  );
};

export default SceneComponent;
