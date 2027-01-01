import { IUniform, ShaderChunk, Texture, WebGLProgramParametersWithUniforms } from "three";

export interface IMoonUniforms {
    [uniform: string]: IUniform;
    slopeMap: IUniform<Texture | null>;
    exaggeration: IUniform<number>;
}

/**
 * turns a MeshLambertMaterial into the ground of the moon:
 * - its normals come from the slopes of the heightmap, displacement alone leaves those of the smooth sphere
 * - it reflects as dust does, not as a matt ball: the full moon is as bright at its edge as in the middle (law of Lommel and Seeliger),
 *   towards the crescent it gets closer to Lambert's law, blended by the phase angle as in McEwen (1991), "Photometric functions for photoclinometry"
 *
 * @author deprojected
 * @since 01.01.2027
 */
export class MoonShaderUtil {

    static createUniforms(): IMoonUniforms {
        return {
            slopeMap: { value: null },
            exaggeration: { value: 1 }
        };
    }

    /**
     * share of Lommel and Seeliger's law at a phase angle in degrees (0 full moon), the rest is Lambert's
     */
    static toLunarShare(phaseAngle: number): number {
        const g = phaseAngle;
        return Math.min(1, Math.max(0, 1 - 0.019 * g + 2.42e-4 * g * g - 1.46e-6 * g * g * g));
    }

    static patch(shader: Pick<WebGLProgramParametersWithUniforms, 'uniforms' | 'vertexShader' | 'fragmentShader'>, uniforms: IMoonUniforms): void {

        Object.assign(shader.uniforms, uniforms);

        shader.vertexShader = MoonShaderUtil.replace(shader.vertexShader, '#include <common>', `#include <common>
varying vec3 vMoonUp;`);
        shader.vertexShader = MoonShaderUtil.replace(shader.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
vMoonUp = position;`);

        shader.fragmentShader = MoonShaderUtil.replace(shader.fragmentShader, '#include <common>', `#include <common>
uniform sampler2D slopeMap;
uniform float exaggeration;
uniform mat3 normalMatrix;
varying vec3 vMoonUp;`);

        // the slopes grow with the exaggeration, as the displacement does
        shader.fragmentShader = MoonShaderUtil.replace(shader.fragmentShader, '#include <normal_fragment_maps>', `
vec3 moonUp = normalize( vMoonUp );
vec3 moonEast = normalize( cross( vec3( 0.0, 1.0, 0.0 ), moonUp ) + vec3( 0.0, 0.0, 1e-6 ) );
vec3 moonNorth = cross( moonUp, moonEast );
vec2 slope = texture2D( slopeMap, vMapUv ).xy * exaggeration;
normal = normalize( normalMatrix * ( moonUp - slope.x * moonEast - slope.y * moonNorth ) );`);

        const lambert = MoonShaderUtil.replace(ShaderChunk.lights_lambert_pars_fragment, 'vec3 irradiance = dotNL * directLight.color;', `
	float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
	float g = degrees( acos( clamp( dot( directLight.direction, geometryViewDir ), -1.0, 1.0 ) ) );
	float lunar = saturate( 1.0 - 0.019 * g + 2.42e-4 * g * g - 1.46e-6 * g * g * g );
	vec3 irradiance = mix( dotNL, 2.0 * dotNL / max( dotNL + dotNV, 1e-3 ), lunar ) * directLight.color;`);
        shader.fragmentShader = MoonShaderUtil.replace(shader.fragmentShader, '#include <lights_lambert_pars_fragment>', lambert);

    }

    /**
     * fails loudly when a new version of three has changed the shader
     */
    private static replace(source: string, search: string, replacement: string): string {
        if (!source.includes(search)) {
            throw new Error(`"${search}" is not in the shader`);
        }
        return source.replace(search, () => replacement);
    }

}
