import { IGlobeProps } from '../types/IGlobeProps';
import { IMoonViewProps, IReliefProps } from '../types/ISceneProps';
import { ISunProps } from '../types/ISunProps';
import { useMoonMaps } from '../utils/useMoonMaps';
import GlobeComponent from './GlobeComponent';
import SunCompoment from './SunCompoment';

/**
 * the moon and its light, which both wait for the same textures: the shadow is only drawn again when something it depends on changes
 */
const MoonComponent = (props: IGlobeProps & ISunProps & IMoonViewProps & IReliefProps) => {

  const maps = useMoonMaps();

  return <>
    <GlobeComponent {...props} maps={maps} />
    <SunCompoment {...props} maps={maps} />
  </>;

};

export default MoonComponent;
