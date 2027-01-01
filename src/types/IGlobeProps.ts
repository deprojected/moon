import { Object3D } from "three";

/**
 * definition of properties for the GlobeComponent
 *
 * @author deprojected
 * @since 26.08.2023
 */
export interface IGlobeProps {
    handleLabelAnchors: (labelAnchors: Object3D[]) => void;
}