import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { PerspectiveCamera } from 'three';
import { OrbitControls } from 'three/examples/jsm/Addons.js';
import { CameraView, DISTANCE_MAX } from '../utils/CameraView';

const ControlsComponent = ({ cameraView }: { cameraView: CameraView }) => {

  const { camera, gl, invalidate } = useThree();

  useEffect(() => {

    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableDamping = false;
    controls.maxDistance = DISTANCE_MAX;
    controls.addEventListener('change', () => {
      cameraView.update();
      invalidate();
    });
    // also turns the camera towards the moon, otherwise nothing is seen until the first drag
    cameraView.attach(camera as PerspectiveCamera, controls);
    return () => controls.dispose();

  }, [camera, gl, invalidate, cameraView]);

  return null;

};

export default ControlsComponent;
