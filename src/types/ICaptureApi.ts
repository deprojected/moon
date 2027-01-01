import { ICaptureSize } from "../utils/CaptureFrameUtil";

export interface ICaptureJob {
  instants: number[];
  fps: number;
  size: ICaptureSize;
}

/**
 * what the panel can ask of the scene
 */
export interface ICaptureApi {
  /**
   * renders a video and downloads it
   * @param onProgress called with the number of frames done
   * @returns the name of the file, undefined if it was stopped
   */
  renderVideo: (job: ICaptureJob, onProgress: (frame: number) => void) => Promise<string | undefined>;
  stop: () => void;
  /**
   * downloads the current view as png
   */
  savePicture: (size: ICaptureSize) => Promise<void>;
}
