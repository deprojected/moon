import { invalidate, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { AmbientLight, DirectionalLight, Vector3 } from 'three';
import { IInstantProps } from '../types/ISceneProps';
import { ISunProps } from '../types/ISunProps';
import { MoonUtil2 } from '../utils/MoonUtil2';
import { ObjectUtil } from '../utils/ObjectUtil';

const SunCompoment = (props: ISunProps & IInstantProps) => {

  const { instant, handleSunPosition } = { ...props };
  const lightRef = useRef<DirectionalLight>(new DirectionalLight());
  const ambientLightRef = useRef<AmbientLight>(new AmbientLight());

  const { gl, camera } = useThree();

  const configureSun = (light: DirectionalLight, textureFraction: number) => {

    light.position.set(0, 0, 1);
    light.lookAt(0, 0, 0);
    // light.intensity = 0.90;
    light.castShadow = textureFraction > 0;
    light.shadow.autoUpdate = textureFraction > 0;

    if (textureFraction > 0) {

      const dist = 1.2 * 1.717;
      light.shadow.camera.top = dist;
      light.shadow.camera.bottom = -dist;
      light.shadow.camera.left = -dist;
      light.shadow.camera.right = dist;
      light.shadow.camera.near = 50 - dist;
      light.shadow.camera.far = 50 + dist;
      light.shadow.camera.lookAt(0, 0, 0);
      light.shadow.bias = -0.001;

      const maxTextureSize = gl.capabilities.maxTextureSize;
      light.shadow.mapSize.width = maxTextureSize / textureFraction;
      light.shadow.mapSize.height = maxTextureSize / textureFraction;

    }

    // console.log('texture dim', maxTextureSize / textureFraction);

  };



  useEffect(() => {

    console.log('✨ building sun component');

    configureSun(lightRef.current, 1);

    // scene.add(new DirectionalLightHelper(lightRef.current));
    // scene.add(new CameraHelper(lightRef.current.shadow.camera));

    // console.log('updating shadow');
    lightRef.current.shadow.needsUpdate = true;
    gl.shadowMap.needsUpdate = true;

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {

    console.log('⚙ updating sun component (instant)', instant);

    // const date = new Date(instant);
    // const moonIllumination = SunCalc.getMoonIllumination(date);

    const moon2Results = MoonUtil2.doCalcs({
      instant
    });
    const _librationLon = -moon2Results.librationLon * Math.PI / 180;
    const _librationLat = -moon2Results.librationLat * Math.PI / 180;
    const _poleAngle = moon2Results.poleAngle * Math.PI / 180;

    const axisLon = new Vector3(0, 1, 0);
    const axisLat = new Vector3(0, 0, 1);
    const axisDir = new Vector3(1, 0, 0);

    const pos = new Vector3(0, 0, 50);

    pos.applyAxisAngle(axisDir, _poleAngle);
    axisLat.applyAxisAngle(axisDir, _poleAngle);
    axisLon.applyAxisAngle(axisDir, _poleAngle);

    pos.applyAxisAngle(axisLon, _librationLon);
    axisLat.applyAxisAngle(axisLon, _librationLon);
    axisDir.applyAxisAngle(axisLon, _librationLon);

    pos.applyAxisAngle(axisLat, _librationLat);
    axisDir.applyAxisAngle(axisLat, _librationLat);
    axisLon.applyAxisAngle(axisLat, _librationLat);

    const phaseValue = -moon2Results.SelColongSun * Math.PI / 180; // Math.PI / 2 - moonIllumination.phaseValue * Math.PI * 2;
    pos.applyAxisAngle(axisLon, phaseValue);

    // console.log('phaseValue', phaseValue * 180 / Math.PI, -moon2Results.SelColongSun);

    const dotSC = -pos.clone().normalize().dot(camera.position.clone().normalize());
    // console.log('dotSC', dotSC);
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
    // console.log('lightRef.current.intensity', dotSC, lightRef.current.intensity);

    // const arrowHelper3 = new ArrowHelper(axisLon, new Vector3(0, 0, 0), 3, 0x00ff00);
    // scene.add(arrowHelper3);
    // const arrowHelper1 = new ArrowHelper(axisLat, new Vector3(0, 0, 0), 3, 0x0000ff);
    // scene.add(arrowHelper1);
    // const arrowHelper2 = new ArrowHelper(axisDir, new Vector3(0, 0, 0), 3, 0xffff00);
    // scene.add(arrowHelper2);

    lightRef.current.position.set(pos.x, pos.y, pos.z);
    lightRef.current.lookAt(0, 0, 0);

    // console.log('updating shadow');
    lightRef.current.shadow.needsUpdate = true;
    gl.shadowMap.needsUpdate = true;

    invalidate();

    handleSunPosition(pos);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instant]);

  return <>
    {/* <Environment preset="park" backgroundRotation={backgroundRotation} background={true} environmentIntensity={environmentIntensity} backgroundBlurriness={0.00} resolution={128} /> */}
    <directionalLight intensity={25} ref={lightRef} castShadow />
    <ambientLight intensity={0.03} ref={ambientLightRef} />
  </>;

};

export default SunCompoment;
