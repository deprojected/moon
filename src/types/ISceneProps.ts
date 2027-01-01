import { IMoonView } from "./IMoonView";
import { IControlsProps } from "./IControlsProps";
import { IGlobeProps } from "./IGlobeProps";
import { ISunProps } from "./ISunProps";

export interface IInstantProps {
  instant: number;
}

/**
 * the moon as seen at the instant, the globe and its light take the same one
 */
export interface IMoonViewProps {
  moonView: IMoonView;
}

export interface ISceneProps extends IInstantProps, IMoonViewProps {
  controls: IControlsProps;
  sun: ISunProps;
  globe: IGlobeProps;
}
