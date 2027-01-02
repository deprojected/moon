import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { BufferGeometry, Group, SRGBColorSpace, Texture, TextureLoader, Vector3 } from 'three';
import { OrbitControls } from 'three/examples/jsm/Addons.js';
import { IObserver } from '../types/IObserver';
import { AssetUtil } from '../utils/AssetUtil';
import { EarthUtil } from '../utils/EarthUtil';
import { ACCENT } from '../utils/ThemeUtil';

interface IEarthProps {
  observer: IObserver;
  /**
   * counts up when the globe should turn to the observer, a place clicked on it is visible already
   */
  centerCount: number;
  handlePlace: (lat: number, lon: number) => void;
}

const DISTANCE = 5.6;
const MIN_DISTANCE = 1.5;
const FOV = 24;
/**
 * a pointer that moved further than this (pixels) has turned the globe and does not pick a place
 */
const CLICK_TOLERANCE = 4;
/**
 * the gray of the sea on the map, shown until the map is loaded
 */
const SEA = '#303030';
/**
 * the circles lie just above the globe, whose flat faces reach 0.0005 below its radius
 */
const CIRCLE_RADIUS = 1.002;
/**
 * a circle around the axis, turned and scaled to the parallel and the meridian of the place
 */
const CIRCLE = new BufferGeometry().setFromPoints(Array.from({ length: 256 }, (_, i) => new Vector3(Math.cos(i / 128 * Math.PI), 0, Math.sin(i / 128 * Math.PI))));

const EarthScene = ({ observer, centerCount, handlePlace }: IEarthProps) => {

  const { camera, gl, invalidate } = useThree();
  const controlsRef = useRef<OrbitControls>(undefined);
  const markerRef = useRef<Group>(null);
  const [map, setMap] = useState<Texture>();
  const [distance, setDistance] = useState<number>(DISTANCE);

  useEffect(() => {
    new TextureLoader().load(AssetUtil.url('images/earth.jpg'), texture => {
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 8;
      setMap(texture);
    }, undefined, error => console.error('the map of the earth could not be loaded', error));
  }, []);

  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enablePan = false;
    controls.minDistance = MIN_DISTANCE;
    controls.maxDistance = DISTANCE;
    let dragging = false;
    const before = camera.position.clone();
    const handleChange = () => {
      if (dragging) {
        // the controls turn by the same angle at any latitude, which is hardly any ground near the poles
        camera.position.copy(EarthUtil.toFollowing(before, camera.position));
        camera.lookAt(0, 0, 0);
      }
      before.copy(camera.position);
      const current = camera.position.length();
      // the ground follows the pointer, also close by
      controls.rotateSpeed = (current - 1) * Math.tan(FOV * Math.PI / 360) / Math.PI;
      setDistance(current);
      invalidate();
    };
    controls.addEventListener('start', () => dragging = true);
    controls.addEventListener('end', () => dragging = false);
    controls.addEventListener('change', handleChange);
    controlsRef.current = controls;
    handleChange();
    return () => controls.dispose();
  }, [camera, gl, invalidate]);

  useEffect(() => {
    camera.position.copy(EarthUtil.toPosition(observer.lat, observer.lon, camera.position.length()));
    controlsRef.current?.update();
    invalidate();
    // the place alone does not turn the globe
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerCount]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta <= CLICK_TOLERANCE) {
      const { lat, lon } = EarthUtil.toPlace(e.point);
      handlePlace(lat, lon);
    }
  };

  // a new vector each time, one changed in place would look unchanged to react three fiber and leave its mesh behind
  const marker = EarthUtil.toPosition(observer.lat, observer.lon, 1);
  // the same size on screen at any distance
  const markerSize = 0.008 * (distance - 1);
  const lat = observer.lat * Math.PI / 180;
  const parallelRadius = CIRCLE_RADIUS * Math.cos(lat);

  useFrame(() => {
    // drawn over the globe, it has to be hidden on the far side
    if (markerRef.current) {
      markerRef.current.visible = camera.position.dot(marker) > 1;
    }
  });

  return <>
    <mesh onClick={handleClick}>
      <sphereGeometry args={[1, 96, 48]} />
      {map ? <meshBasicMaterial key="map" map={map} toneMapped={false} /> : <meshBasicMaterial key="plain" color={SEA} toneMapped={false} />}
    </mesh>
    <lineLoop geometry={CIRCLE} position={[0, CIRCLE_RADIUS * Math.sin(lat), 0]} scale={parallelRadius}>
      <lineBasicMaterial color={ACCENT} transparent opacity={0.85} toneMapped={false} />
    </lineLoop>
    <group rotation={[0, observer.lon * Math.PI / 180, 0]}>
      <lineLoop geometry={CIRCLE} rotation={[Math.PI / 2, 0, 0]} scale={CIRCLE_RADIUS}>
        <lineBasicMaterial color={ACCENT} transparent opacity={0.85} toneMapped={false} />
      </lineLoop>
    </group>
    {/* both around the same point and over everything else, so the ring is even from all sides */}
    <group ref={markerRef} position={marker} scale={markerSize}>
      <mesh renderOrder={1}>
        <sphereGeometry args={[1.7, 24, 12]} />
        <meshBasicMaterial color="#1a1a18" toneMapped={false} transparent depthTest={false} />
      </mesh>
      <mesh renderOrder={2}>
        <sphereGeometry args={[1.35, 24, 12]} />
        <meshBasicMaterial color={ACCENT} toneMapped={false} transparent depthTest={false} />
      </mesh>
    </group>
  </>;

};

/**
 * a small globe to pick the observer's place, with circles along its latitude and its meridian: drag to turn, scroll to get closer, click to pick
 */
const EarthComponent = (props: IEarthProps) => (
  <div title="drag to turn, scroll to zoom, click to pick a place" style={{ height: '240px', cursor: 'crosshair', touchAction: 'none' }}>
    <Canvas frameloop="demand" camera={{ fov: FOV, near: 0.1, far: 20, position: [DISTANCE, 0, 0] }}>
      <EarthScene {...props} />
    </Canvas>
  </div>
);

export default EarthComponent;
