import { Canvas } from '@react-three/fiber';
import { createRef, useEffect } from 'react';
import { PCFSoftShadowMap } from 'three';

import { ISceneProps } from '../types/ISceneProps';
import ControlsComponent from './ControlsComponent';
import GlobeComponent from './GlobeComponent';
import SunCompoment from './SunCompoment';


export const ID_CANVAS = 'dashcanvas';

const SceneComponent = (props: ISceneProps) => {

  const { controls, globe, sun, moonView } = { ...props };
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
      style={{ position: 'absolute', height: '100%', width: '100%' }}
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
      camera={{ fov: 2.50, near: 0.1, far: 200 }}
    >

      <GlobeComponent {...globe} moonView={moonView} />
      <ControlsComponent {...controls} />
      <SunCompoment {...sun} moonView={moonView} />

      {/* <axesHelper /> */}
      {/* <gridHelper scale={3} /> */}

    </Canvas>
  );
};

export default SceneComponent;
