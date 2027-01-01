import { CssBaseline, ThemeProvider, useMediaQuery } from '@mui/material';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PanelComponent from './components/PanelComponent';
import SceneComponent from './components/SceneComponent';
import "./styles.css";
import { ICaptureApi } from './types/ICaptureApi';
import { CaptureFrameUtil } from './utils/CaptureFrameUtil';
import { EarthUtil } from './utils/EarthUtil';
import { MoonViewUtil } from './utils/MoonViewUtil';
import { ISettings, SettingsUtil } from './utils/SettingsUtil';
import { PANEL_WIDTH, PHONE_QUERY, ThemeUtil } from './utils/ThemeUtil';

const theme = ThemeUtil.getTheme();

function App() {

  const [instant, setInstant] = useState<number>(() => Date.now());
  const [settings, setSettings] = useState<ISettings>(() => SettingsUtil.load());
  // on phones the panel lies over the moon, so it is closed at first
  const phone = useMediaQuery(PHONE_QUERY, { noSsr: true });
  const [open, setOpen] = useState<boolean>(!phone);
  // the frame is marked while the settings of the video are open
  const [captureOpen, setCaptureOpen] = useState<boolean>(false);
  const captureRef = useRef<ICaptureApi | undefined>(undefined);

  const { observer, viewUp, exaggeration, names, size } = settings;
  const moonView = useMemo(() => MoonViewUtil.toView(instant, observer, viewUp), [instant, observer, viewUp]);

  useEffect(() => SettingsUtil.save(settings), [settings]);

  const handleStepForward = useCallback((millis: number) => setInstant(current => current + millis), []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SceneComponent
        instant={instant}
        moonView={moonView}
        exaggeration={exaggeration}
        left={open && !phone ? PANEL_WIDTH + 24 : 0}
        controls={{ handleStepForward }}
        render={{
          place: EarthUtil.toText(observer.lat, observer.lon),
          names,
          frame: captureOpen ? CaptureFrameUtil.toSize(size) : undefined,
          captureRef,
          handleInstant: setInstant
        }}
      />
      <PanelComponent
        instant={instant}
        moonView={moonView}
        open={open}
        captureOpen={captureOpen}
        captureRef={captureRef}
        settings={settings}
        handleOpen={setOpen}
        handleCaptureOpen={setCaptureOpen}
        handleInstant={setInstant}
        handleStepForward={handleStepForward}
        handleSettings={changes => setSettings(current => ({ ...current, ...changes }))}
      />
    </ThemeProvider>
  );

};

export default App;
