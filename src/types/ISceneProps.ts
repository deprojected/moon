import { IMoonMaps } from "../utils/useMoonMaps";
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

export interface IReliefProps {
  /**
   * how many times higher than in reality the elevation is drawn
   */
  exaggeration: number;
}

export interface IMapsProps {
  /**
   * undefined until they are loaded
   */
  maps: IMoonMaps | undefined;
}

export interface ISceneProps extends IInstantProps, IMoonViewProps, IReliefProps {
  /**
   * pixels left free for the panel
   */
  left: number;
  controls: IControlsProps;
  sun: ISunProps;
  globe: IGlobeProps;
}
