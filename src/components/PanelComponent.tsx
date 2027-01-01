import { Box, Button, Checkbox, FormControlLabel, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { MutableRefObject, useState } from 'react';
import { ICaptureApi } from '../types/ICaptureApi';
import { IMoonView } from '../types/IMoonView';
import { TViewUp } from '../types/IObserver';
import { EarthUtil } from '../utils/EarthUtil';
import { UI_FONT_FAMILY } from '../utils/FontUtil';
import { ReliefUtil } from '../utils/ReliefUtil';
import { ISettings } from '../utils/SettingsUtil';
import { PANEL_BACKGROUND, PANEL_BORDER, PANEL_TEXT, PANEL_WIDTH } from '../utils/ThemeUtil';
import { TimeUtil } from '../utils/TimeUtil';
import { ISequence } from '../utils/SequenceUtil';
import CaptureComponent from './CaptureComponent';
import EarthComponent from './EarthComponent';
import { PaneInstantField, PaneNote, PaneNumberField, PaneRow, PaneSection, PaneSlider } from './PaneUi';

interface IPanelProps {
  instant: number;
  moonView: IMoonView;
  open: boolean;
  captureOpen: boolean;
  captureRef: MutableRefObject<ICaptureApi | undefined>;
  settings: ISettings;
  handleOpen: (open: boolean) => void;
  handleCaptureOpen: (open: boolean) => void;
  handleInstant: (instant: number) => void;
  handleStepForward: (millis: number) => void;
  handleSettings: (changes: Partial<ISettings>) => void;
}

const STEPS = [
  { label: '−1 d', millis: -TimeUtil.MILLISECONDS_PER__DAY },
  { label: '−1 h', millis: -TimeUtil.MILLISECONDS_PER_HOUR },
  { label: '+1 h', millis: TimeUtil.MILLISECONDS_PER_HOUR },
  { label: '+1 d', millis: TimeUtil.MILLISECONDS_PER__DAY }
];

/**
 * where and when the moon is seen, and how it is drawn
 */
const PanelComponent = (props: IPanelProps) => {

  const { instant, moonView, open, captureOpen, captureRef, settings, handleOpen, handleCaptureOpen, handleInstant, handleStepForward, handleSettings } = props;
  const { observer, viewUp, exaggeration, names } = settings;

  // a day from now on at first
  const [sequence, setSequence] = useState<ISequence>(() => {
    const start = Math.floor(instant / TimeUtil.MILLISECONDS_PER_MINUTE) * TimeUtil.MILLISECONDS_PER_MINUTE;
    return { start, end: start + TimeUtil.MILLISECONDS_PER__DAY, stepMinutes: 5, skipBelow: true };
  });
  const [progress, setProgress] = useState<number>();
  const rendering = progress !== undefined;

  const [centerCount, setCenterCount] = useState<number>(0);

  // heights of places are not known here, they change the view by less than can be seen
  const handlePlace = (lat: number, lon: number) => handleSettings({ observer: { lat, lon, height: 0 } });
  const handleField = (lat: number, lon: number) => {
    handlePlace(lat, lon);
    setCenterCount(count => count + 1);
  };

  return (
    <Box
      component="section"
      aria-label="settings"
      sx={{
        position: 'absolute', left: 12, top: 12, width: PANEL_WIDTH, maxWidth: 'calc(100vw - 24px)', maxHeight: 'calc(100vh - 24px)', overflowY: 'auto', scrollbarWidth: 'thin', colorScheme: 'dark', boxSizing: 'border-box',
        p: '8px 14px', background: PANEL_BACKGROUND, border: `1px solid ${PANEL_BORDER}`, borderRadius: '14px', color: PANEL_TEXT, fontFamily: UI_FONT_FAMILY, fontSize: '14px'
      }}
    >
      <Button fullWidth aria-expanded={open} onClick={() => handleOpen(!open)} sx={{ justifyContent: 'space-between', color: PANEL_TEXT, px: 0, border: 'none', '&:hover': { border: 'none' } }}>
        <span>{EarthUtil.toText(observer.lat, observer.lon)}</span>
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </Button>

      {open && !rendering ? <>

        <EarthComponent observer={observer} centerCount={centerCount} handlePlace={handlePlace} />
        <PaneRow>
          <PaneNumberField label="latitude, degrees north" value={observer.lat} min={-90} max={90} decimals={2} onChange={lat => handleField(lat, observer.lon)} />
          <PaneNumberField label="longitude, degrees east" value={observer.lon} min={-180} max={180} decimals={2} onChange={lon => handleField(observer.lat, lon)} />
        </PaneRow>
        <PaneNote>
          {moonView.altitude >= 0
            ? `the moon is ${moonView.altitude.toFixed(0)}° above the horizon`
            : `the moon is below the horizon (−${(-moonView.altitude).toFixed(0)}°)`}, {Math.round(moonView.distanceKm).toLocaleString('en-US')} km away
        </PaneNote>

        <PaneSection title="date and time (UTC)" />
        <PaneRow>
          <PaneInstantField label="date and time in UTC" value={instant} onChange={handleInstant} />
          <Button sx={{ minWidth: 0, px: '10px' }} onClick={() => handleInstant(Date.now())}>now</Button>
        </PaneRow>
        <PaneRow>
          {STEPS.map(step => <Button key={step.label} sx={{ flex: 1, minWidth: 0, px: 0 }} onClick={() => handleStepForward(step.millis)}>{step.label}</Button>)}
        </PaneRow>

        <PaneSection title="up in the picture" />
        <ToggleButtonGroup exclusive fullWidth value={viewUp} onChange={(_e, value: TViewUp | null) => value && handleSettings({ viewUp: value })}>
          <ToggleButton value="sky" title="as the moon is seen from the place">sky</ToggleButton>
          <ToggleButton value="north" title="celestial north is up, as on most maps and pictures">north</ToggleButton>
        </ToggleButtonGroup>

        <PaneSection title="elevation" />
        <PaneRow>
          <PaneSlider
            aria-label="elevation, times"
            min={ReliefUtil.EXAGGERATION_MIN}
            max={ReliefUtil.EXAGGERATION_MAX}
            step={0.5}
            value={exaggeration}
            onChange={(_e, value) => handleSettings({ exaggeration: value as number })}
          />
          <PaneNumberField label="elevation, times higher than in reality" value={exaggeration} min={ReliefUtil.EXAGGERATION_MIN} max={ReliefUtil.EXAGGERATION_MAX} decimals={1} width={64} onChange={value => handleSettings({ exaggeration: value })} />
          <span>×</span>
        </PaneRow>

        <FormControlLabel control={<Checkbox checked={names} onChange={e => handleSettings({ names: e.target.checked })} />} label="names of the maria" slotProps={{ typography: { fontSize: '14px' } }} />

        <Button fullWidth aria-expanded={captureOpen} onClick={() => handleCaptureOpen(!captureOpen)} sx={{ justifyContent: 'space-between', my: '8px' }}>
          <span>video</span>
          <span aria-hidden="true">{captureOpen ? '−' : '+'}</span>
        </Button>

      </> : null}

      {open && captureOpen || rendering ? <CaptureComponent
        sequence={sequence}
        settings={settings}
        captureRef={captureRef}
        progress={progress}
        handleProgress={setProgress}
        handleSequence={changes => setSequence(current => ({ ...current, ...changes }))}
        handleSettings={handleSettings}
      /> : null}

      {open && !rendering ? <>

        <PaneNote>maps: NASA SVS, CGI Moon Kit (LRO LROC and LOLA teams); NASA Blue Marble</PaneNote>

      </> : null}
    </Box>
  );

};

export default PanelComponent;
