import { CssBaseline, ThemeProvider } from '@mui/material';
import { useMemo, useState } from 'react';
import { Object3D, Vector3 } from 'three';
import ExaggerationComponent from './components/ExaggerationComponent';
import SceneComponent from './components/SceneComponent';
import "./styles.css";
import { IObserver, TViewUp } from './types/IObserver';
import { FONT_FAMILY } from './utils/FontUtil';
import { MoonViewUtil } from './utils/MoonViewUtil';
import { ReliefUtil } from './utils/ReliefUtil';
import { ThemeUtil } from './utils/ThemeUtil';

const theme = ThemeUtil.getTheme();

/**
 * vienna, until a place can be picked
 */
const DEFAULT_OBSERVER: IObserver = { lat: 48.21, lon: 16.36, height: 170 };
const DEFAULT_VIEW_UP: TViewUp = 'sky';

function App() {

  const [instant, setInstant] = useState<number>(Date.parse("2026-11-23T20:00:00Z"));
  const [observer] = useState<IObserver>(DEFAULT_OBSERVER);
  const [viewUp] = useState<TViewUp>(DEFAULT_VIEW_UP);
  const [exaggeration, setExaggeration] = useState<number>(ReliefUtil.EXAGGERATION_DEFAULT);
  const [labelAnchors, setLabelAnchors] = useState<Object3D[]>([]);
  const [sunPosition, setSunPosition] = useState<Vector3>(() => new Vector3());

  const moonView = useMemo(() => MoonViewUtil.toView(instant, observer, viewUp), [instant, observer, viewUp]);

  // the key handler keeps the first one of these, so it must not read the instant itself
  const handleStepForward = (millis: number) => setInstant(current => current + millis);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <div style={{ width: '100%', height: '100%', fontFamily: FONT_FAMILY }}>
        <SceneComponent
          instant={instant}
          moonView={moonView}
          exaggeration={exaggeration}
          controls={{ instant, labelAnchors, sunPosition, handleStepForward }}
          sun={{ handleSunPosition: setSunPosition }}
          globe={{ handleLabelAnchors: setLabelAnchors }}
        />
        <ExaggerationComponent exaggeration={exaggeration} handleExaggeration={setExaggeration} />
      </div>
    </ThemeProvider>
  );

};

export default App;
