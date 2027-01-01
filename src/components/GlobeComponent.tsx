import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Group, Quaternion, WebGLProgramParametersWithUniforms } from "three";
import { IGlobeProps } from "../types/IGlobeProps";
import { IMapsProps, IMoonViewProps, IReliefProps } from "../types/ISceneProps";
import { MoonShaderUtil } from "../utils/MoonShaderUtil";
import { MoonViewUtil } from "../utils/MoonViewUtil";
import { PLACES } from "../utils/PlaceUtil";
import { ReliefUtil } from "../utils/ReliefUtil";
import { TimeUtil } from "../utils/TimeUtil";

/**
 * columns and rows of the mesh, one for every second sample of the heightmap
 * it only makes the outline and the shadows cast, the shading has the full detail of the heightmap
 */
const SEGMENTS: [number, number] = [2880, 1440];

function GlobeComponent(props: IGlobeProps & IMoonViewProps & IReliefProps & IMapsProps) {

    const { moonView, exaggeration, maps, handleLabelAnchors } = { ...props };

    const { camera, invalidate } = useThree();
    const anchorsRef = useRef<Group>(null);

    // not a memo: the compiled material keeps the first uniforms
    const [uniforms] = useState(() => MoonShaderUtil.createUniforms());
    const [patchShader] = useState(() => (shader: WebGLProgramParametersWithUniforms) => MoonShaderUtil.patch(shader, uniforms));

    const quaternion = useMemo(() => new Quaternion().setFromRotationMatrix(moonView.rotation), [moonView]);

    const scale = useMemo(() => {
        const nearSide = (TimeUtil.MOON_____DIST.min + TimeUtil.MOON_____DIST.max) / 2 / moonView.distanceKm;
        // is it on the far side -> invert scale
        return camera.position.x < 0 ? 1 / nearSide : nearSide;
    }, [moonView, camera]);

    const displacement = ReliefUtil.toDisplacement(exaggeration);

    useLayoutEffect(() => {
        uniforms.slopeMap.value = maps?.slopes ?? null;
        uniforms.exaggeration.value = exaggeration;
        invalidate();
    }, [uniforms, maps, exaggeration, invalidate]);

    useEffect(() => {
        handleLabelAnchors([...anchorsRef.current!.children]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <group quaternion={quaternion} scale={scale}>
            <group ref={anchorsRef}>
                {PLACES.filter(place => place.labelled).map(place => (
                    <object3D key={place.name} name={place.name} position={MoonViewUtil.toPosition(place.lat, place.lon, ReliefUtil.RADIUS)} />
                ))}
            </group>
            {
                maps ? <mesh rotation={[0, Math.PI, 0]} castShadow={true} receiveShadow={true} frustumCulled={false}>
                    <sphereGeometry args={[ReliefUtil.RADIUS, ...SEGMENTS]} />
                    <meshLambertMaterial
                        map={maps.color}
                        displacementMap={maps.heights}
                        displacementScale={displacement.scale}
                        displacementBias={displacement.bias}
                        onBeforeCompile={patchShader}
                    />
                </mesh> : null
            }
        </group>
    );

}

export default GlobeComponent;
