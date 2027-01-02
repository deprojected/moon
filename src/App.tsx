import { Box, Button, CssBaseline, ThemeProvider, useMediaQuery } from '@mui/material';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import CapturePanelComponent from './components/CapturePanelComponent';
import HelpComponent from './components/HelpComponent';
import LoadingComponent from './components/LoadingComponent';
import PanelComponent, { TPanelTab } from './components/PanelComponent';
import SceneComponent from './components/SceneComponent';
import StylePanelComponent from './components/StylePanelComponent';
import ViewPanelComponent from './components/ViewPanelComponent';
import "./styles.css";
import { ICaptureApi } from './types/ICaptureApi';
import { IInset } from './types/ISceneProps';
import { CameraView } from './utils/CameraView';
import { CaptureFrameUtil } from './utils/CaptureFrameUtil';
import { EarthUtil } from './utils/EarthUtil';
import { FONT_FAMILY } from './utils/FontUtil';
import { LoadProgress } from './utils/LoadProgress';
import { MoonViewUtil } from './utils/MoonViewUtil';
import { ISequence } from './utils/SequenceUtil';
import { ISettings, SettingsUtil } from './utils/SettingsUtil';
import { PHONE_QUERY, ThemeUtil } from './utils/ThemeUtil';
import { TimeUtil } from './utils/TimeUtil';

const theme = ThemeUtil.getTheme();
/**
 * written on the picture in place of the coordinates once the view is turned around the moon
 */
const TURNED_NOTICE = 'not the view from earth';

function App() {

  const [instant, setInstant] = useState<number>(() => Date.now());
  const [settings, setSettings] = useState<ISettings>(() => SettingsUtil.load());
  /**
   * the range of time of a video, a day from now on at first
   */
  const [sequence, setSequence] = useState<ISequence>(() => {
    const start = Math.floor(instant / TimeUtil.MILLISECONDS_PER_MINUTE) * TimeUtil.MILLISECONDS_PER_MINUTE;
    return { start, end: start + TimeUtil.MILLISECONDS_PER__DAY, frames: 300 };
  });
  const [cameraView] = useState(() => new CameraView());
  const home = useSyncExternalStore(cameraView.subscribe, () => cameraView.getState().home);
  const turned = useSyncExternalStore(cameraView.subscribe, () => cameraView.getState().turned);
  const [loadProgress] = useState(() => new LoadProgress());
  const ready = useSyncExternalStore(loadProgress.subscribe, () => loadProgress.getState().stage === 'complete');
  const captureRef = useRef<ICaptureApi | undefined>(undefined);

  const phone = useMediaQuery(PHONE_QUERY, { noSsr: true });
  const [tab, setTab] = useState<TPanelTab>('view');
  // on phones the moon is shown first
  const [open, setOpen] = useState<boolean>(!phone);
  const [inset, setInset] = useState<IInset>({ left: 0, bottom: 0 });
  const [footerTarget, setFooterTarget] = useState<HTMLElement | null>(null);
  /**
   * number of frames done, undefined while no video is rendered
   */
  const [progress, setProgress] = useState<number>();
  const rendering = progress !== undefined;

  const { observer, viewUp, viewFrom, exaggeration, names, labelStyle, orbit, shadowOutline } = settings;
  const size = CaptureFrameUtil.toSize(settings.size);
  const moonView = useMemo(() => MoonViewUtil.toView(instant, observer, viewUp, viewFrom), [instant, observer, viewUp, viewFrom]);

  useEffect(() => SettingsUtil.save(settings), [settings]);

  const handleSettings = (changes: Partial<ISettings>) => setSettings(current => ({ ...current, ...changes }));
  const handleSequence = (changes: Partial<ISequence>) => setSequence(current => ({ ...current, ...changes }));
  const handleTab = (next: TPanelTab) => {
    setTab(next);
    setOpen(true);
  };
  const handleCapture = (start: number, end: number) => {
    handleSequence({ start, end });
    handleTab('capture');
  };
  const handlePicture = useCallback(() => {
    captureRef.current?.savePicture(size).catch(error => console.error('the picture could not be saved', error));
  }, [size]);

  useEffect(() => {
    const handleKeyUp = (e: KeyboardEvent) => {
      // letters typed into a field of the panel are no shortcuts
      if (rendering || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement && e.target.type !== 'range' && e.target.type !== 'checkbox') {
        return;
      }
      if (e.key === 'f') {
        setInstant(current => current + TimeUtil.MILLISECONDS_PER_HOUR);
      } else if (e.key === 'p' && ready) {
        handlePicture();
      } else if (e.key === 'h') {
        handleTab('help');
      }
    };
    window.addEventListener('keyup', handleKeyUp);
    return () => window.removeEventListener('keyup', handleKeyUp);
  }, [rendering, ready, handlePicture]);

  const stepHour = (hours: number) => setInstant(instant + hours * TimeUtil.MILLISECONDS_PER_HOUR);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SceneComponent
        instant={instant}
        moonView={moonView}
        exaggeration={exaggeration}
        inset={inset}
        cameraView={cameraView}
        loadProgress={loadProgress}
        render={{ place: turned ? TURNED_NOTICE : `viewed from: ${viewFrom === 'center' ? 'earth\'s center' : EarthUtil.toText(observer.lat, observer.lon)}`, turned, names, labelStyle, orbit, shadowOutline, frame: size, captureRef, handleInstant: setInstant }}
      />
      <LoadingComponent loadProgress={loadProgress} />
      <PanelComponent
        tab={tab}
        open={open}
        handleTab={handleTab}
        handleOpen={setOpen}
        rendering={rendering}
        ready={ready}
        home={home}
        handleReset={cameraView.reset}
        handlePicture={handlePicture}
        handleInset={setInset}
        panes={{
          view: <ViewPanelComponent instant={instant} moonView={moonView} settings={settings} cameraView={cameraView} handleInstant={setInstant} handleSettings={handleSettings} handleCapture={handleCapture} />,
          style: <StylePanelComponent settings={settings} handleSettings={handleSettings} />,
          capture: <CapturePanelComponent
            instant={instant}
            sequence={sequence}
            settings={settings}
            captureRef={captureRef}
            ready={ready}
            progress={progress}
            footerTarget={footerTarget}
            handleProgress={setProgress}
            handleInstant={setInstant}
            handleSequence={handleSequence}
            handleSettings={handleSettings}
          />,
          help: <HelpComponent />
        }}
        captureFooter={<div ref={setFooterTarget} />}
        peek={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Button aria-label="one hour back" disabled={rendering} onClick={() => stepHour(-1)}>−1 h</Button>
            <Box sx={{ flex: 1, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_FAMILY, fontSize: '15px', background: '#2a2a27', border: '1px solid #3a3a36', borderRadius: '10px' }}>
              {new Date(instant).toISOString().substring(5, 16).replace('T', ' ')} UTC
            </Box>
            <Button aria-label="one hour on" disabled={rendering} onClick={() => stepHour(1)}>+1 h</Button>
          </Box>
        }
      />
    </ThemeProvider>
  );

};

export default App;
