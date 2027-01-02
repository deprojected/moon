import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useState } from "react";
import { Quaternion, WebGLProgramParametersWithUniforms } from "three";
import { IMapsProps, IMoonViewProps, IReliefProps } from "../types/ISceneProps";
import { DetailUtil } from "../utils/DetailUtil";
import { MoonShaderUtil } from "../utils/MoonShaderUtil";
import { MoonViewUtil } from "../utils/MoonViewUtil";
import { ReliefUtil } from "../utils/ReliefUtil";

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

    useLayoutEffect(() => {
        MoonShaderUtil.setShadow(uniforms, moonView);
        invalidate();
    }, [uniforms, moonView, invalidate]);

    return (
        <group quaternion={quaternion} scale={scale}>
            {
                maps ? <mesh rotation={[0, Math.PI, 0]} castShadow={true} receiveShadow={true} frustumCulled={false}>
                    <sphereGeometry args={[ReliefUtil.RADIUS, ...DetailUtil.getDetail().segments]} />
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
