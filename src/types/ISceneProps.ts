import { IRenderProps } from "../components/RenderComponent";
import { IMoonMaps } from "../utils/useMoonMaps";
import { IMoonView } from "./IMoonView";
import { CameraView } from "../utils/CameraView";
import { LoadProgress } from "../utils/LoadProgress";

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

export interface IInset {
  left: number;
  bottom: number;
}

export interface ISceneProps extends IInstantProps, IMoonViewProps, IReliefProps {
  /**
   * pixels left free for the panel
   */
  inset: IInset;
  cameraView: CameraView;
  loadProgress: LoadProgress;
  render: IRenderProps;
}
