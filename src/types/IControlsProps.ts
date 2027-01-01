import { Object3D, Vector3 } from "three";

export interface IControlsProps {
  instant: number;
  labelAnchors: Object3D[];
  sunPosition: Vector3;
  handleStepForward: (millis: number) => void;
}
