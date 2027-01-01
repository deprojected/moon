import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { OrbitControls } from 'three/examples/jsm/Addons.js';
import { IControlsProps } from '../types/IControlsProps';
import { TimeUtil } from '../utils/TimeUtil';

const ControlsComponent = ({ handleStepForward }: IControlsProps) => {

  const { camera, gl, invalidate } = useThree();

  useEffect(() => {

    const handleKeyUp = (e: KeyboardEvent) => {
      // letters typed into a field of the panel are no shortcuts
      if (e.key === 'f' && !(e.target instanceof HTMLInputElement) && gl.domElement.style.pointerEvents !== 'none') {
        handleStepForward(TimeUtil.MILLISECONDS_PER_HOUR);
      }
    };
    window.addEventListener('keyup', handleKeyUp);
    return () => window.removeEventListener('keyup', handleKeyUp);

  }, [gl, handleStepForward]);

  useEffect(() => {

    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableDamping = false;
    camera.position.set(-100, 0, 0);
    // turns the camera towards the moon, otherwise nothing is seen until the first drag
    controls.update();
    controls.addEventListener('change', () => invalidate());
    return () => controls.dispose();

  }, [camera, gl, invalidate]);

  return null;

};

export default ControlsComponent;
