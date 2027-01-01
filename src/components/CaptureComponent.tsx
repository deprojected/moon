import { Button, Checkbox, FormControlLabel, LinearProgress } from '@mui/material';
import { MutableRefObject, useMemo, useState } from 'react';
import { ICaptureApi } from '../types/ICaptureApi';
import { CaptureFrameUtil } from '../utils/CaptureFrameUtil';
import { ISequence, SequenceUtil } from '../utils/SequenceUtil';
import { ISettings } from '../utils/SettingsUtil';
import { PaneInstantField, PaneLabel, PaneNote, PaneNumberField, PaneRow, PaneSelect } from './PaneUi';

interface ICaptureProps {
  sequence: ISequence;
  settings: ISettings;
  captureRef: MutableRefObject<ICaptureApi | undefined>;
  /**
   * undefined while nothing is rendered
   */
  progress: number | undefined;
  handleProgress: (progress: number | undefined) => void;
  handleSequence: (changes: Partial<ISequence>) => void;
  handleSettings: (changes: Partial<ISettings>) => void;
}

const FPS = [24, 30, 60];

/**
 * the range of time, the shape and the speed of a video, and its render
 */
const CaptureComponent = (props: ICaptureProps) => {

  const { sequence, settings, captureRef, progress, handleProgress, handleSequence, handleSettings } = props;
  const { start, end, stepMinutes, skipBelow } = sequence;
  const [fps, setFps] = useState<number>(30);
  const [message, setMessage] = useState<string>();

  const instants = useMemo(() => SequenceUtil.toInstants(sequence, settings.observer), [sequence, settings.observer]);
  const size = CaptureFrameUtil.toSize(settings.size);
  const active = progress !== undefined;
  const count = instants?.length ?? 0;

  const run = async (action: (api: ICaptureApi) => Promise<string | undefined>) => {
    if (!captureRef.current) {
      return;
    }
    setMessage(undefined);
    try {
      setMessage(await action(captureRef.current));
    } catch (error) {
      console.error(error);
      setMessage(`failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const handleRender = async () => {
    handleProgress(0);
    await run(async api => {
      const fileName = await api.renderVideo({ instants: instants!, fps, size }, handleProgress);
      return fileName ? `saved as ${fileName}` : 'stopped';
    });
    handleProgress(undefined);
  };

  if (active) {
    return <>
      <PaneRow><LinearProgress variant="determinate" value={count ? progress / count * 100 : 0} aria-label="render progress" sx={{ flex: 1 }} /></PaneRow>
      <PaneNote>frame {progress} of {count}</PaneNote>
      <PaneRow><Button fullWidth onClick={() => captureRef.current?.stop()}>stop</Button></PaneRow>
    </>;
  }

  return <>
    <PaneRow><PaneLabel>start</PaneLabel><PaneInstantField label="start of the video in UTC" value={start} onChange={value => handleSequence({ start: value })} /></PaneRow>
    <PaneRow><PaneLabel>end</PaneLabel><PaneInstantField label="end of the video in UTC" value={end} onChange={value => handleSequence({ end: value })} /></PaneRow>
    <PaneRow>
      <PaneLabel>step</PaneLabel>
      <PaneNumberField label="minutes between two frames" value={stepMinutes} min={0.1} max={1440} decimals={1} onChange={value => handleSequence({ stepMinutes: value })} />
      <span>min</span>
    </PaneRow>
    <PaneRow>
      <PaneLabel>frame</PaneLabel>
      <PaneSelect aria-label="size of the video" value={size.id} onChange={e => handleSettings({ size: e.target.value })}>
        {CaptureFrameUtil.SIZES.map(s => <option key={s.id} value={s.id}>{s.id} · {s.width}×{s.height}</option>)}
      </PaneSelect>
    </PaneRow>
    <PaneRow>
      <PaneLabel>speed</PaneLabel>
      <PaneSelect aria-label="frames per second" value={fps} onChange={e => setFps(Number(e.target.value))}>
        {FPS.map(f => <option key={f} value={f}>{f} frames/s</option>)}
      </PaneSelect>
    </PaneRow>
    <FormControlLabel control={<Checkbox checked={skipBelow} onChange={e => handleSequence({ skipBelow: e.target.checked })} />} label="only while above the horizon" slotProps={{ typography: { fontSize: '14px' } }} />
    <PaneNote>
      {instants === undefined
        ? `more than ${SequenceUtil.MAX_FRAMES.toLocaleString('en-US')} frames, choose a longer step`
        : count > 0 ? `${count.toLocaleString('en-US')} frames, ${(count / fps).toFixed(1)} s` : 'no frames in this range'}
    </PaneNote>
    <PaneRow>
      <Button sx={{ flex: 1 }} disabled={count < 2} onClick={handleRender}>render mp4</Button>
      <Button title="save the current view as png" onClick={() => run(async api => {
        await api.savePicture(size);
        return undefined;
      })}>picture</Button>
    </PaneRow>
    {message ? <div role="status"><PaneNote>{message}</PaneNote></div> : null}
  </>;

};

export default CaptureComponent;
