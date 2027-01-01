import { CssBaseline, ThemeProvider } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { Object3D, Vector3 } from 'three';
import SceneComponent from './components/SceneComponent';
import "./styles.css";
import { IGlobeProps } from './types/IGlobeProps';
import { ISceneProps } from './types/ISceneProps';
import { FONT_FAMILY } from './utils/FontUtil';
import { ThemeUtil } from './utils/ThemeUtil';

/**
 * TODO :: remove appState and replace with appropriate setMapProps (may need to set a ref, then state)
 */

const theme = ThemeUtil.getTheme();

function App() {

  useEffect(() => {

    console.log('✨ building app component');

    // const moonResults = MoonUtil2.doCalcs({
    //   // num: 20251113.0843,
    //   instant: Date.now()
    // });
    // console.log('moonResults', moonResults);
    // MoonUtil.gen();

  }, []);

  const handleLabelAnchors = (labelAnchors: Object3D[]) => {

    console.debug('📞 handling label anchors');

    labelAnchorsRef.current = labelAnchors;

    scenePropsRef.current = {
      instant: scenePropsRef.current.instant,
      controls: {
        instant: instantRef.current,
        labelAnchors: labelAnchorsRef.current,
        sunPosition: sunPositionRef.current,
        handleStepForward
      },
      sun: {
        handleSunPosition
      },
      globe: {
        ...globePropsRef.current,
        handleLabelAnchors
      }
    };
    setSceneProps(scenePropsRef.current);

  };

  const handleSunPosition = (sunPosition: Vector3) => {

    console.debug('📞 handling sun position');

    sunPositionRef.current = sunPosition;

    scenePropsRef.current = {
      instant: scenePropsRef.current.instant,
      controls: {
        instant: instantRef.current,
        labelAnchors: labelAnchorsRef.current,
        sunPosition: sunPositionRef.current,
        handleStepForward
      },
      sun: {
        handleSunPosition
      },
      globe: {
        ...globePropsRef.current,
        handleLabelAnchors
      }
    };
    setSceneProps(scenePropsRef.current);

  };

  const handleStepForward = (millis: number) => {

    console.debug('📞 handling step forward');

    instantRef.current = instantRef.current + millis;

    scenePropsRef.current = {
      instant: instantRef.current, // 1.5, // 2
      controls: {
        instant: instantRef.current,
        labelAnchors: labelAnchorsRef.current,
        sunPosition: sunPositionRef.current,
        handleStepForward
      },
      sun: {
        handleSunPosition
      },
      globe: {
        ...globePropsRef.current,
        handleLabelAnchors
      }
    };
    setSceneProps(scenePropsRef.current);



    // console.log('date', new Date(scenePropsRef.current.instant));

  }

  const globePropsRef = useRef<IGlobeProps>({
    handleLabelAnchors
  });
  const instantRef = useRef<number>(Date.parse("2026-11-23T20:00:00Z")) // Date.parse("2017-12-24T20:00:00Z")
  const labelAnchorsRef = useRef<Object3D[]>([]);
  const sunPositionRef = useRef<Vector3>(new Vector3());
  const scenePropsRef = useRef<ISceneProps>({
    // 2025-11-20T13:00:00Z - for near side
    // 2025-12-05T00:00:00Z - for far side
    // instant: Date.parse("2025-11-20T13:00:00Z"),
    instant: instantRef.current, // Date.parse("2017-12-24T20:00:00Z"),
    controls: {
      instant: instantRef.current,
      labelAnchors: labelAnchorsRef.current,
      sunPosition: sunPositionRef.current,
      handleStepForward
    },
    sun: {
      handleSunPosition
    },
    globe: globePropsRef.current
  });
  const [sceneProps, setSceneProps] = useState<ISceneProps>(scenePropsRef.current);


  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <div style={{ width: '100%', height: '100%', fontFamily: FONT_FAMILY }}>
        <SceneComponent {...sceneProps} />
      </div>
    </ThemeProvider>
  );

};

export default App;