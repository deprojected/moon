import { Box, Button } from '@mui/material';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { IMoonView } from '../types/IMoonView';
import { CameraView } from '../utils/CameraView';
import { EclipseUtil, IEclipse, IPeriod } from '../utils/EclipseUtil';
import { FrameInfoUtil } from '../utils/FrameInfoUtil';
import { MoonViewUtil } from '../utils/MoonViewUtil';
import { ISettings } from '../utils/SettingsUtil';
import { PANEL_TEXT_DIM } from '../utils/ThemeUtil';
import { TimeUtil } from '../utils/TimeUtil';
import EarthComponent from './EarthComponent';
import { Pane, PaneInstantField, PaneLabel, PaneNote, PaneNumberField, PaneRow, PaneSection, PaneSelect, PaneToggleChip, PaneValueRow } from './PaneUi';

interface IViewPanelProps {
  instant: number;
  moonView: IMoonView;
  settings: ISettings;
  cameraView: CameraView;
  handleInstant: (instant: number) => void;
  handleSettings: (changes: Partial<ISettings>) => void;
  /**
   * takes over a range of time for a video, the capture tab opens
   */
  handleCapture: (start: number, end: number) => void;
}

const STEPS = [
  { label: '−1 d', millis: -TimeUtil.MILLISECONDS_PER__DAY },
  { label: '−1 h', millis: -TimeUtil.MILLISECONDS_PER_HOUR },
  { label: '+1 h', millis: TimeUtil.MILLISECONDS_PER_HOUR },
  { label: '+1 d', millis: TimeUtil.MILLISECONDS_PER__DAY }
];

/**
 * the eclipses listed, back and ahead from today
 */
const ECLIPSE_YEARS_BACK = 3;
const ECLIPSE_YEARS_AHEAD = 7;
const YEAR = 365.25 * TimeUtil.MILLISECONDS_PER__DAY;
/**
 * a video of an eclipse begins before and ends after it, with the moon out of the shadow
 */
const CAPTURE_MARGIN = 5 * TimeUtil.MILLISECONDS_PER_MINUTE;
const ECLIPSE_BUTTON_SX = { flex: 1, px: 0, flexDirection: 'column', lineHeight: 1.3 };

const toPeriodText = ({ start, end }: IPeriod) => `${FrameInfoUtil.toTime(start).time} to ${FrameInfoUtil.toTime(end).time}`;

/**
 * the view tab of the panel: where and when the moon is seen, and the camera
 *
 * @author deprojected
 * @since 01.01.2027
 */
const ViewPanelComponent = (props: IViewPanelProps) => {

  const { instant, moonView, settings, cameraView, handleInstant, handleSettings, handleCapture } = props;
  const { observer, viewUp, viewFrom } = settings;
  const center = viewFrom === 'center';
  const distance = Math.round(moonView.distanceKm).toLocaleString('en-US');
  const { azimuth, elevation, home } = useSyncExternalStore(cameraView.subscribe, cameraView.getState);
  const [centerCount, setCenterCount] = useState<number>(0);

  // around today, whatever instant is shown
  const [today] = useState(() => Date.now());
  const [eclipses] = useState(() => EclipseUtil.toEclipses(today - ECLIPSE_YEARS_BACK * YEAR, today + ECLIPSE_YEARS_AHEAD * YEAR));
  const shadowNear = moonView.shadow !== undefined;
  const eclipse = useMemo(() => shadowNear ? EclipseUtil.toEclipseAt(instant, eclipses) : undefined, [shadowNear, instant, eclipses]);
  // another one is listed while it is shown
  const listed = !eclipse || eclipses.includes(eclipse) ? eclipses : [...eclipses, eclipse].sort((a, b) => a.maximum - b.maximum);
  const groups = [{ label: 'past', list: listed.filter(({ end }) => end < today) }, { label: 'to come', list: listed.filter(({ end }) => end >= today) }];

  const toHeightText = ({ start, maximum, end }: IEclipse) => {
    const [first, middle, last] = [start, maximum, end].map(at => MoonViewUtil.toView(at, observer, viewUp).altitude);
    const height = `${Math.abs(middle).toFixed(0)}° ${middle >= 0 ? 'above' : 'below'} the horizon at the maximum`;
    const up = [first, middle, last].filter(altitude => altitude >= 0).length;
    return up === 3 ? `The whole eclipse is seen from your location, the moon is ${height}.`
      : up === 0 ? `It is not seen from your location, the moon is ${height}.`
        : `A part of it is seen from your location, the moon is ${height}.`;
  };

  const handlePlace = (lat: number, lon: number) => {
    // heights of places are not known here, they change the view by less than can be seen
    handleSettings({ observer: { lat, lon, height: 0 } });
    // a new place is picked to see the moon from there
    cameraView.reset();
  };
  const handleField = (lat: number, lon: number) => {
    handlePlace(lat, lon);
    setCenterCount(count => count + 1);
  };

  return (
    <Pane>

      <PaneSection title="viewed from" />
      <PaneRow gap="6px">
        <PaneToggleChip label="location" title="as seen from the place, which the turning earth moves a little every day" on={!center} onToggle={() => handleSettings({ viewFrom: 'place' })} />
        <PaneToggleChip label="earth's center" title="without the daily change of size and angle, for videos of many days" on={center} onToggle={() => handleSettings({ viewFrom: 'center' })} />
      </PaneRow>
      {center ? <PaneNote>The moon is {distance} km from the earth's center.</PaneNote> : <>
        <EarthComponent observer={observer} centerCount={centerCount} handlePlace={handlePlace} />
        <PaneRow>
          <PaneNumberField label="latitude, degrees north" value={observer.lat} min={-90} max={90} decimals={2} onChange={lat => handleField(lat, observer.lon)} />
          <Box component="span" sx={{ color: PANEL_TEXT_DIM }}>°N</Box>
          <PaneNumberField label="longitude, degrees east" value={observer.lon} min={-180} max={180} decimals={2} onChange={lon => handleField(observer.lat, lon)} />
          <Box component="span" sx={{ color: PANEL_TEXT_DIM }}>°E</Box>
        </PaneRow>
        <PaneNote>
          {moonView.altitude >= 0
            ? `The moon is ${moonView.altitude.toFixed(0)}° above the horizon`
            : `The moon is below the horizon (−${(-moonView.altitude).toFixed(0)}°)`}, {distance} km away.
        </PaneNote>
      </>}

      <PaneSection title="time" />
      <PaneRow>
        <PaneInstantField label="date and time in UTC" value={instant} onChange={handleInstant} />
        <Box component="span" sx={{ color: PANEL_TEXT_DIM, fontSize: '13px' }}>UTC</Box>
        <Button title="set the time to now" onClick={() => handleInstant(Date.now())}>now</Button>
      </PaneRow>
      <PaneRow gap="6px">
        {STEPS.map(step => <Button key={step.label} sx={{ flex: 1, px: 0 }} onClick={() => handleInstant(instant + step.millis)}>{step.label}</Button>)}
      </PaneRow>

      <PaneSection title="lunar eclipses" />
      <PaneRow>
        <PaneSelect aria-label="lunar eclipse to show" value={eclipse?.maximum ?? ''} onChange={e => handleInstant(Number(e.target.value))}>
          <option value="" disabled hidden>go to an eclipse</option>
          {groups.map(({ label, list }) => <optgroup key={label} label={label}>
            {list.map(e => <option key={e.maximum} value={e.maximum} style={{ color: e.kind === 'penumbral' ? PANEL_TEXT_DIM : undefined }}>{EclipseUtil.toText(e)}</option>)}
          </optgroup>)}
        </PaneSelect>
      </PaneRow>
      {eclipse ? <>
        <PaneRow gap="6px">
          {([['start', eclipse.start], ['maximum', eclipse.maximum], ['end', eclipse.end]] as const).map(([label, at]) =>
            <Button key={label} title={`go to the ${label} of the eclipse`} sx={ECLIPSE_BUTTON_SX} onClick={() => handleInstant(at)}>
              <Box component="span" sx={{ fontSize: '11px', color: PANEL_TEXT_DIM }}>{label}</Box>{FrameInfoUtil.toTime(at).time}
            </Button>)}
          <Button title="take the time of the eclipse, with 5 minutes more at both ends, for a video in the capture tab" sx={ECLIPSE_BUTTON_SX} onClick={() => handleCapture(eclipse.start - CAPTURE_MARGIN, eclipse.end + CAPTURE_MARGIN)}>
            <Box component="span" sx={{ fontSize: '11px', color: PANEL_TEXT_DIM }}>apply to</Box>capture ›
          </Button>
        </PaneRow>
        <PaneNote>
          {eclipse.partial ? `In the full shadow from ${toPeriodText(eclipse.partial)}${eclipse.total ? `, total from ${toPeriodText(eclipse.total)}` : ''} UTC.` : 'Only in the half shadow, which is hardly seen.'}
          {center ? '' : ` ${toHeightText(eclipse)}`}
        </PaneNote>
      </> : <PaneNote>Those of the last {ECLIPSE_YEARS_BACK} and the next {ECLIPSE_YEARS_AHEAD} years. In a penumbral eclipse the moon is only dimmed a little.</PaneNote>}

      <PaneSection title="camera" />
      <PaneRow gap="6px">
        <PaneLabel title="what is up in the picture">up</PaneLabel>
        <PaneToggleChip label="north" title="celestial north is up, as on most maps and pictures" on={center || viewUp === 'north'} onToggle={() => handleSettings({ viewUp: 'north' })} />
        <PaneToggleChip label="sky" title="as the moon stands in the sky of the place" on={!center && viewUp === 'sky'} disabled={center} onToggle={() => handleSettings({ viewUp: 'sky' })} />
      </PaneRow>
      <PaneValueRow label="azimuth" title="degrees the view is turned around the moon to the side, 0 as seen from the place" unit="°" min={-180} max={180} step={0.1} decimals={1} value={azimuth} onChange={value => cameraView.setAngles({ azimuth: value })} />
      <PaneValueRow label="elevation" title="degrees the view is turned around the moon up or down, 0 as seen from the place" unit="°" min={-89.9} max={89.9} step={0.1} decimals={1} value={elevation} onChange={value => cameraView.setAngles({ elevation: value })} />
      <PaneRow>
        <Button fullWidth disabled={home} title="undoes turning, moving and zooming the view" onClick={cameraView.reset}>{`${home ? 'seen' : 'back to the view'} from the ${center ? 'earth\'s center' : 'location'}`}</Button>
      </PaneRow>

    </Pane>
  );

};

export default ViewPanelComponent;
