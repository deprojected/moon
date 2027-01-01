import { Box, Button, LinearProgress } from '@mui/material';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { FONT_FAMILY } from '../utils/FontUtil';
import { LoadProgress } from '../utils/LoadProgress';
import { ACCENT, FLOAT_CARD_SX, PANEL_TEXT_DIM, WARNING_COLOR } from '../utils/ThemeUtil';

/**
 * time to fade out once everything is loaded
 */
const FADE_MS = 400;

const toMegabytes = (bytes: number): string => (bytes / 1024 / 1024).toFixed(1);

/**
 * progress of the downloads, in the middle of the window until all is loaded, same place and size as in the globe app
 * rendered as dom outside the canvas, so it does not appear in pictures
 */
const LoadingComponent = ({ loadProgress }: { loadProgress: LoadProgress }) => {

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
  // the bar has no transition: each report would restart it, and it would trail behind the bytes
  const downloading = total > 0 && loaded < total;

  return (
    <Box role="status" aria-label="loading" sx={{ ...FLOAT_CARD_SX, position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: 'min(360px, calc(100% - 24px))', userSelect: 'none', zIndex: 15, transition: `opacity ${FADE_MS}ms`, opacity: complete ? 0 : 1, pointerEvents: failed ? 'auto' : 'none' }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '0 8px' }}>
        <Box component="span" sx={{ fontWeight: 600, color: failed ? WARNING_COLOR : undefined }}>{failed ? 'loading failed' : 'loading the moon …'}</Box>
        <Box component="span" sx={{ fontFamily: FONT_FAMILY, fontSize: '13px', color: PANEL_TEXT_DIM }}>{total > 0 ? `${toMegabytes(loaded)} / ${toMegabytes(total)} MB` : ''}</Box>
      </Box>
      {failed ? <>
        <Box sx={{ mt: '10px', fontSize: '13px', color: WARNING_COLOR, wordBreak: 'break-word' }}>{error}</Box>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: '12px' }}><Button onClick={() => window.location.reload()}>reload</Button></Box>
      </> : <LinearProgress
        aria-label="download"
        variant={downloading || complete ? 'determinate' : 'indeterminate'}
        value={complete ? 100 : total > 0 ? loaded / total * 100 : 0}
        sx={{ height: 6, mt: '10px', borderRadius: '3px', backgroundColor: '#2a2a27', '& .MuiLinearProgress-bar': { borderRadius: '3px', backgroundColor: ACCENT, transition: 'none' } }}
      />}
    </Box>
  );

};

export default LoadingComponent;
