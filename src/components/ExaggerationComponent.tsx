import { Slider } from '@mui/material';
import { ReliefUtil } from '../utils/ReliefUtil';

interface IExaggerationProps {
  exaggeration: number;
  handleExaggeration: (exaggeration: number) => void;
}

/**
 * how many times higher than in reality the elevation is drawn
 */
const ExaggerationComponent = ({ exaggeration, handleExaggeration }: IExaggerationProps) => (
  <div style={{ position: 'absolute', left: '20px', bottom: '16px', width: '220px', color: 'var(--color-text)', fontSize: '12px', whiteSpace: 'nowrap' }}>
    <div id="exaggeration-label">elevation {exaggeration} ×{exaggeration === 1 ? ' (true to scale)' : ''}</div>
    <Slider
      aria-labelledby="exaggeration-label"
      min={ReliefUtil.EXAGGERATION_MIN}
      max={ReliefUtil.EXAGGERATION_MAX}
      step={0.5}
      value={exaggeration}
      onChange={(_e, value) => handleExaggeration(value as number)}
    />
  </div>
);

export default ExaggerationComponent;
