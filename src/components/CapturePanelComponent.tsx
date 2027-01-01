import { Box, Button, IconButton, LinearProgress } from '@mui/material';
import { RefObject, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ICaptureApi } from '../types/ICaptureApi';
import { CaptureFrameUtil } from '../utils/CaptureFrameUtil';
import { FONT_FAMILY } from '../utils/FontUtil';
import { ISequence, SequenceUtil } from '../utils/SequenceUtil';
import { ISettings } from '../utils/SettingsUtil';
import { ACCENT, PANEL_TEXT_DIM } from '../utils/ThemeUtil';
import { TimeUtil } from '../utils/TimeUtil';
import { Pane, PaneInstantField, PaneLabel, PaneNote, PaneNumberField, PaneRow, PaneSection, PaneSelect, PaneSlider, PaneSwitch } from './PaneUi';

interface ICapturePanelProps {
  instant: number;
  settings: ISettings;
  captureRef: RefObject<ICaptureApi | undefined>;
  /**
   * false while the relief is still loading, videos would lack it
   */
  ready: boolean;
  /**
   * number of frames done, undefined while nothing is rendered
   */
  progress: number | undefined;
  /**
   * where the preview and the render are shown, pinned below the tab
   */
  footerTarget: HTMLElement | null;
  handleProgress: (progress: number | undefined) => void;
  handleInstant: (instant: number) => void;
  handleSettings: (changes: Partial<ISettings>) => void;
}

const FPS = [24, 30, 60];
const MONO_SX = { fontFamily: FONT_FAMILY, fontSize: '13px', color: PANEL_TEXT_DIM };

/**
 * the capture tab of the panel: the range of time, the size and the speed of a video, its preview and its render
 *
 * @author deprojected
 * @since 01.01.2027
 */
const CapturePanelComponent = (props: ICapturePanelProps) => {

  const { instant, settings, captureRef, ready, progress, footerTarget, handleProgress, handleInstant, handleSettings } = props;

  // a day from now on at first
  const [sequence, setSequence] = useState<ISequence>(() => {
    const start = Math.floor(instant / TimeUtil.MILLISECONDS_PER_MINUTE) * TimeUtil.MILLISECONDS_PER_MINUTE;
    return { start, end: start + TimeUtil.MILLISECONDS_PER__DAY, stepMinutes: 5, skipBelow: true };
  });
  const [fps, setFps] = useState<number>(30);
  const [message, setMessage] = useState<string>();
  const [preview, setPreview] = useState<number>(0);

  const { start, end, stepMinutes, skipBelow } = sequence;
  const change = (changes: Partial<ISequence>) => setSequence(current => ({ ...current, ...changes }));

  const instants = useMemo(() => SequenceUtil.toInstants(sequence, settings.observer), [sequence, settings.observer]);
  const size = CaptureFrameUtil.toSize(settings.size);
  const count = instants?.length ?? 0;
  const last = Math.max(0, count - 1);
  const frame = Math.min(preview, last);

  const showFrame = (index: number) => {
    setPreview(index);
    handleInstant(instants![index]);
  };

  const handleRender = async () => {
    setMessage(undefined);
    handleProgress(0);
    try {
      const fileName = await captureRef.current!.renderVideo({ instants: instants!, fps, size }, handleProgress);
      setMessage(fileName ? `saved as ${fileName}` : 'stopped');
    } catch (error) {
      console.error(error);
      setMessage(`failed: ${error instanceof Error ? error.message : String(error)}`);
    }
    handleProgress(undefined);
  };

  const footer = progress !== undefined ? <>
    <Box sx={{ ...MONO_SX, display: 'flex', justifyContent: 'space-between', mb: 1 }}><span>rendering mp4</span><span>{progress} / {count}</span></Box>
    <LinearProgress variant="determinate" value={count ? progress / count * 100 : 0} aria-label="render progress" sx={{ height: 8, borderRadius: 4, backgroundColor: '#2a2a27', '& .MuiLinearProgress-bar': { transition: 'none' } }} />
    <PaneRow>
      <Box component="span" sx={{ ...MONO_SX, flex: 1 }}>the view is locked</Box>
      <Button onClick={() => captureRef.current?.stop()} sx={{ borderColor: '#c8783c', color: '#f0a46a' }}>stop</Button>
    </PaneRow>
  </> : <>
    <PaneRow gap="6px">
      <IconButton aria-label="previous frame" disabled={frame <= 0} onClick={() => showFrame(frame - 1)}>◂</IconButton>
      <PaneSlider min={0} max={last} step={1} value={frame} disabled={count < 2} aria-label="preview frame" onChange={(_e, value) => showFrame(value as number)} />
      <IconButton aria-label="next frame" disabled={frame >= last} onClick={() => showFrame(frame + 1)}>▸</IconButton>
      <Box component="span" sx={{ ...MONO_SX, minWidth: 84, textAlign: 'right' }}>{count ? frame + 1 : 0} / {count}</Box>
    </PaneRow>
    <Button fullWidth disabled={count < 2 || !ready} title={ready ? undefined : 'available once the relief is loaded'} onClick={handleRender} sx={count < 2 || !ready ? undefined : { borderColor: ACCENT, color: '#f3dc80' }}>render {count.toLocaleString('en-US')} frames as mp4</Button>
    {message ? <div role="status"><PaneNote>{message}</PaneNote></div> : null}
  </>;

  return (
    <Pane>

      <Box sx={{ height: 8 }} />
      <PaneRow>
        <PaneLabel title="the size of pictures and videos, the dashed frame shows its shape">size</PaneLabel>
        <PaneSelect aria-label="size of pictures and videos" value={size.id} onChange={e => handleSettings({ size: e.target.value })}>
          {CaptureFrameUtil.SIZES.map(s => <option key={s.id} value={s.id}>{s.id} · {s.width} × {s.height}</option>)}
        </PaneSelect>
      </PaneRow>

      <PaneSection title="range of time (UTC)" />
      <PaneRow><PaneLabel>start</PaneLabel><PaneInstantField label="start of the video in UTC" value={start} onChange={value => change({ start: value })} /></PaneRow>
      <PaneRow><PaneLabel>end</PaneLabel><PaneInstantField label="end of the video in UTC" value={end} onChange={value => change({ end: value })} /></PaneRow>
      <PaneRow>
        <PaneLabel title="time between two frames">step</PaneLabel>
        <PaneNumberField label="minutes between two frames" value={stepMinutes} min={0.1} max={1440} decimals={1} width={84} onChange={value => change({ stepMinutes: value })} />
        <Box component="span" sx={{ color: PANEL_TEXT_DIM, fontSize: '13px' }}>minutes per frame</Box>
      </PaneRow>
      <PaneSwitch id="capture-horizon" label="only while above the horizon" title="leaves out the time the moon can not be seen from the place" checked={skipBelow} onChange={checked => change({ skipBelow: checked })} />

      <PaneSection title="video" />
      <PaneRow>
        <PaneLabel>speed</PaneLabel>
        <PaneSelect aria-label="frames per second" value={fps} onChange={e => setFps(Number(e.target.value))}>
          {FPS.map(f => <option key={f} value={f}>{f} frames per second</option>)}
        </PaneSelect>
      </PaneRow>
      <PaneNote>
        {instants === undefined
          ? `More than ${SequenceUtil.MAX_FRAMES.toLocaleString('en-US')} frames, choose a longer step.`
          : count > 0 ? `${count.toLocaleString('en-US')} frames, ${(count / fps).toFixed(1)} s.` : 'No frames in this range.'} The view is recorded as it is turned now.
      </PaneNote>

      {footerTarget ? createPortal(footer, footerTarget) : null}

    </Pane>
  );

};

export default CapturePanelComponent;
