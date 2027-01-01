import { IMoonViewProps, IReliefProps } from '../types/ISceneProps';
import { LoadProgress } from '../utils/LoadProgress';
import { useMoonMaps } from '../utils/useMoonMaps';
import GlobeComponent from './GlobeComponent';
import SunCompoment from './SunCompoment';

/**
 * the moon and its light, which both wait for the same textures: the shadow is only drawn again when something it depends on changes
 */
const MoonComponent = ({ loadProgress, ...props }: IMoonViewProps & IReliefProps & { loadProgress: LoadProgress }) => {

  const maps = useMoonMaps(loadProgress);

  return <>
    <GlobeComponent {...props} maps={maps} />
    <SunCompoment {...props} maps={maps} />
  </>;

};

export default MoonComponent;
