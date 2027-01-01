import { invalidate, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { AmbientLight, DirectionalLight } from 'three';
import { IMapsProps, IMoonViewProps, IReliefProps } from '../types/ISceneProps';
import { ObjectUtil } from '../utils/ObjectUtil';
import { ReliefUtil } from '../utils/ReliefUtil';

const SUN_DISTANCE = 50;
/**
 * side of the shadow map, a texel is less than 500 m of ground, 8 times finer than the mesh that casts the shadow
 */
const SHADOW_MAP_SIZE = 8192;

const SunCompoment = (props: IMoonViewProps & IReliefProps & IMapsProps) => {

  const { moonView, exaggeration, maps } = { ...props };
  const lightRef = useRef<DirectionalLight>(new DirectionalLight());
  const ambientLightRef = useRef<AmbientLight>(new AmbientLight());

  const { gl, camera } = useThree();

  /**
   * the light fades where the sun stands behind the moon as seen by the camera
   */
  const updateIntensity = () => {
    const dotSC = -moonView.sunDirection.clone().normalize().dot(camera.position.clone().normalize());
    const threshold = 0.97;
    if (dotSC < threshold) {
      lightRef.current.intensity = 5;
    } else {
      lightRef.current.intensity = ObjectUtil.mapValues(1 - dotSC, {
        min: 0.00,
        max: 1 - threshold
      }, {
        min: 0.00,
        max: 5.00
      });
    }
  };

  // the view may have been turned since the last frame
  useFrame(updateIntensity);

  useEffect(() => {

    const { shadow } = lightRef.current;
    const size = Math.min(SHADOW_MAP_SIZE, gl.capabilities.maxTextureSize);
    shadow.mapSize.set(size, size);
    // the shadow does not change with the camera, it is drawn again on request only
    shadow.autoUpdate = false;
    /**
     * both in units of 1000 km. the offset along the ground's normal keeps the ground from shading itself where the sun is low,
     * the bias along the light is a part of the shadow camera's depth: 0.00002 are less than 100 m, a larger one swallows the shadows of crater walls
     */
    shadow.normalBias = 0.001;
    shadow.bias = -0.00002;

  }, [gl]);

  useEffect(() => {

    console.log('⚙ updating sun component (moonView)');

    const pos = moonView.sunDirection.clone().multiplyScalar(SUN_DISTANCE);

    updateIntensity();

    lightRef.current.position.set(pos.x, pos.y, pos.z);
    lightRef.current.lookAt(0, 0, 0);

    // the shadow camera just encloses the terrain, the moon is drawn up to 10 percent larger or smaller by its distance
    const { shadow } = lightRef.current;
    const radius = ReliefUtil.toOuterRadius(exaggeration) * 1.1;
    shadow.camera.top = radius;
    shadow.camera.bottom = -radius;
    shadow.camera.left = -radius;
    shadow.camera.right = radius;
    shadow.camera.near = SUN_DISTANCE - radius;
    shadow.camera.far = SUN_DISTANCE + radius;
    shadow.camera.updateProjectionMatrix();
    shadow.needsUpdate = true;

    invalidate();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moonView, exaggeration, maps]);

  return <>
    {/* <Environment preset="park" backgroundRotation={backgroundRotation} background={true} environmentIntensity={environmentIntensity} backgroundBlurriness={0.00} resolution={128} /> */}
    <directionalLight intensity={25} ref={lightRef} castShadow />
    <ambientLight intensity={0.03} ref={ambientLightRef} />
  </>;

};

export default SunCompoment;
