import { IControlsProps } from "./IControlsProps";
import { IGlobeProps } from "./IGlobeProps";
import { ISunProps } from "./ISunProps";

export interface IInstantProps {
  instant: number;
}

export interface ISceneProps extends IInstantProps {
  controls: IControlsProps;
  sun: ISunProps;
  globe: IGlobeProps;
}
