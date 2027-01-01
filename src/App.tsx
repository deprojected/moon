import { CssBaseline, ThemeProvider, useMediaQuery } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { Object3D, Vector3 } from 'three';
import PanelComponent from './components/PanelComponent';
import SceneComponent from './components/SceneComponent';
import "./styles.css";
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
  const [labelAnchors, setLabelAnchors] = useState<Object3D[]>([]);
  const [sunPosition, setSunPosition] = useState<Vector3>(() => new Vector3());

  const { observer, viewUp, exaggeration } = settings;
  const moonView = useMemo(() => MoonViewUtil.toView(instant, observer, viewUp), [instant, observer, viewUp]);

  useEffect(() => SettingsUtil.save(settings), [settings]);

  // the key handler keeps the first one of these, so it must not read the instant itself
  const handleStepForward = (millis: number) => setInstant(current => current + millis);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SceneComponent
        instant={instant}
        moonView={moonView}
        exaggeration={exaggeration}
        left={open && !phone ? PANEL_WIDTH + 24 : 0}
        controls={{ instant, labelAnchors, sunPosition, handleStepForward }}
        sun={{ handleSunPosition: setSunPosition }}
        globe={{ handleLabelAnchors: setLabelAnchors }}
      />
      <PanelComponent
        instant={instant}
        moonView={moonView}
        open={open}
        settings={settings}
        handleOpen={setOpen}
        handleInstant={setInstant}
        handleStepForward={handleStepForward}
        handleSettings={changes => setSettings(current => ({ ...current, ...changes }))}
      />
    </ThemeProvider>
  );

};

export default App;
