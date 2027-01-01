import { Box, Button } from '@mui/material';
import { useState, useSyncExternalStore } from 'react';
import { IMoonView } from '../types/IMoonView';
import { CameraView } from '../utils/CameraView';
import { ISettings } from '../utils/SettingsUtil';
import { PANEL_TEXT_DIM } from '../utils/ThemeUtil';
import { TimeUtil } from '../utils/TimeUtil';
import EarthComponent from './EarthComponent';
import { Pane, PaneInstantField, PaneLabel, PaneNote, PaneNumberField, PaneRow, PaneSection, PaneToggleChip, PaneValueRow } from './PaneUi';

interface IViewPanelProps {
  instant: number;
  moonView: IMoonView;
  settings: ISettings;
  cameraView: CameraView;
  handleInstant: (instant: number) => void;
  handleSettings: (changes: Partial<ISettings>) => void;
}

const STEPS = [
  { label: '−1 d', millis: -TimeUtil.MILLISECONDS_PER__DAY },
  { label: '−1 h', millis: -TimeUtil.MILLISECONDS_PER_HOUR },
  { label: '+1 h', millis: TimeUtil.MILLISECONDS_PER_HOUR },
  { label: '+1 d', millis: TimeUtil.MILLISECONDS_PER__DAY }
];

/**
 * the view tab of the panel: where and when the moon is seen, and the camera
 *
 * @author deprojected
 * @since 01.01.2027
 */
const ViewPanelComponent = (props: IViewPanelProps) => {

  const { instant, moonView, settings, cameraView, handleInstant, handleSettings } = props;
  const { observer, viewUp, viewFrom } = settings;
  const center = viewFrom === 'center';
  const distance = Math.round(moonView.distanceKm).toLocaleString('en-US');
  const { azimuth, elevation, home } = useSyncExternalStore(cameraView.subscribe, cameraView.getState);
  const [centerCount, setCenterCount] = useState<number>(0);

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
