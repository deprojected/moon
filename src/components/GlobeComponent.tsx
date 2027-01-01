import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useState } from "react";
import { Quaternion, WebGLProgramParametersWithUniforms } from "three";
import { IMapsProps, IMoonViewProps, IReliefProps } from "../types/ISceneProps";
import { MoonShaderUtil } from "../utils/MoonShaderUtil";
import { MoonViewUtil } from "../utils/MoonViewUtil";
import { ReliefUtil } from "../utils/ReliefUtil";

/**
 * columns and rows of the mesh, one for every second sample of the heightmap
 * it only makes the outline and the shadows cast, the shading has the full detail of the heightmap
 */
const SEGMENTS: [number, number] = [2880, 1440];

function GlobeComponent(props: IMoonViewProps & IReliefProps & IMapsProps) {

    const { moonView, exaggeration, maps } = { ...props };

    const { invalidate } = useThree();

    // not a memo: the compiled material keeps the first uniforms
    const [uniforms] = useState(() => MoonShaderUtil.createUniforms());
    const [patchShader] = useState(() => (shader: WebGLProgramParametersWithUniforms) => MoonShaderUtil.patch(shader, uniforms));

    const quaternion = useMemo(() => new Quaternion().setFromRotationMatrix(moonView.rotation), [moonView]);

    const scale = MoonViewUtil.toScale(moonView);

    const displacement = ReliefUtil.toDisplacement(exaggeration);

    useLayoutEffect(() => {
        uniforms.slopeMap.value = maps?.slopes ?? null;
        uniforms.exaggeration.value = exaggeration;
        invalidate();
    }, [uniforms, maps, exaggeration, invalidate]);

    return (
        <group quaternion={quaternion} scale={scale}>
            {
                maps ? <mesh rotation={[0, Math.PI, 0]} castShadow={true} receiveShadow={true} frustumCulled={false}>
                    <sphereGeometry args={[ReliefUtil.RADIUS, ...SEGMENTS]} />
                    {/* a new material once the relief is there, the shader of the first was compiled without displacement */}
                    <meshLambertMaterial
                        key={maps.heights ? 'relief' : 'smooth'}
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
