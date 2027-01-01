import { Box, Button, LinearProgress } from '@mui/material';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { IInset } from '../types/ISceneProps';
import { FONT_FAMILY } from '../utils/FontUtil';
import { LoadProgress, TLoadStage } from '../utils/LoadProgress';
import { ACCENT, FLOAT_CARD_SX, PANEL_TEXT_DIM, WARNING_COLOR } from '../utils/ThemeUtil';

/**
 * time to fade out once everything is loaded
 */
const FADE_MS = 400;

const TITLES: Record<TLoadStage, string> = {
  color: 'loading the moon …',
  relief: 'loading the relief …',
  complete: 'complete',
  failed: 'loading failed'
};

const toMegabytes = (bytes: number): string => (bytes / 1024 / 1024).toFixed(1);

/**
 * progress of the downloads, after the globe app's: in the middle of the picture at first, at its top once the moon is shown and only the relief is missing
 * rendered as dom outside the canvas, so it does not appear in pictures
 */
const LoadingComponent = ({ loadProgress, inset }: { loadProgress: LoadProgress, inset: IInset }) => {

  const { stage, loaded, total, error } = useSyncExternalStore(loadProgress.subscribe, loadProgress.getState);
  const [hidden, setHidden] = useState<boolean>(false);
  const complete = stage === 'complete';
  const failed = stage === 'failed';

  useEffect(() => {
    if (complete) {
      const timeout = window.setTimeout(() => setHidden(true), FADE_MS);
      return () => window.clearTimeout(timeout);
    }
  }, [complete]);

  if (hidden) {
    return null;
  }

  // downloaded, the relief is still to be decoded
  const downloading = total > 0 && loaded < total;
  const top = stage === 'relief' || complete;

  return (
    <Box sx={{ position: 'absolute', left: inset.left, right: 0, top: 0, bottom: inset.bottom, display: 'flex', justifyContent: 'center', alignItems: top ? 'flex-start' : 'center', p: '12px', boxSizing: 'border-box', pointerEvents: 'none', zIndex: 9 }}>
      <Box role="status" aria-label="loading" sx={{ ...FLOAT_CARD_SX, width: top ? 'min(280px, calc(100% - 140px))' : 'min(360px, 100%)', userSelect: 'none', transition: `opacity ${FADE_MS}ms`, opacity: complete ? 0 : 1, pointerEvents: failed ? 'auto' : 'none' }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '0 8px' }}>
          <Box component="span" sx={{ fontWeight: 600, color: failed ? WARNING_COLOR : undefined }}>{TITLES[stage]}</Box>
          <Box component="span" sx={{ fontFamily: FONT_FAMILY, fontSize: '13px', color: PANEL_TEXT_DIM }}>{total > 0 ? `${toMegabytes(loaded)} / ${toMegabytes(total)} MB` : ''}</Box>
        </Box>
        {failed ? <>
          <Box sx={{ mt: '10px', fontSize: '13px', color: WARNING_COLOR, wordBreak: 'break-word' }}>{error}</Box>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: '12px' }}><Button onClick={() => window.location.reload()}>reload</Button></Box>
        </> : <LinearProgress
          aria-label="download"
          variant={downloading || complete ? 'determinate' : 'indeterminate'}
          value={complete ? 100 : total > 0 ? loaded / total * 100 : 0}
          sx={{ height: 6, mt: '10px', borderRadius: '3px', backgroundColor: '#2a2a27', '& .MuiLinearProgress-bar': { borderRadius: '3px', backgroundColor: ACCENT } }}
        />}
      </Box>
    </Box>
  );

};

export default LoadingComponent;
