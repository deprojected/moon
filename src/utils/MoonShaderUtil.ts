import { IUniform, Matrix4, ShaderChunk, Texture, Vector2, Vector3, WebGLProgramParametersWithUniforms } from "three";
import { IMoonView } from "../types/IMoonView";

export interface IMoonUniforms {
    [uniform: string]: IUniform;
    slopeMap: IUniform<Texture | null>;
    exaggeration: IUniform<number>;
    /**
     * the shadow of the earth as in IEarthShadow, but turned to the unturned mesh
     */
    shadowCenter: IUniform<Vector3>;
    shadowAxis: IUniform<Vector3>;
    /**
     * radii of the full and the half shadow, 0 while the shadow is far away
     */
    shadowRadii: IUniform<Vector2>;
}

/**
 * the sunlight left at a point of the ground:
 * - in the half shadow the part of the sun beside the earth, whose edge is taken as straight there, being so much larger than the sun
 * - in the full shadow the light bent around the earth by its atmosphere, which takes out the blue: copper red, brighter towards the edge
 * the red is an estimate, it depends on dust and clouds. in nature it is over a thousand times fainter than the sunlit ground, it is brightened here, always by the same,
 * so the lit and the eclipsed part are seen together and a video does not flicker
 */
const SHADOW = `
uniform vec3 shadowCenter;
uniform vec3 shadowAxis;
uniform vec2 shadowRadii;
vec3 toSunlight( vec3 ground ) {
	if ( shadowRadii.y <= 0.0 ) return vec3( 1.0 );
	float off = length( cross( ground - shadowCenter, shadowAxis ) );
	float sun = 0.5 * ( shadowRadii.y - shadowRadii.x );
	float x = clamp( ( off - shadowRadii.x ) / sun - 1.0, -1.0, 1.0 );
	float seen = 0.5 + ( x * sqrt( 1.0 - x * x ) + asin( x ) ) / 3.14159265;
	float depth = clamp( 1.0 - off / shadowRadii.x, 0.0, 1.0 );
	vec3 copper = mix( vec3( 0.26, 0.068, 0.028 ), vec3( 0.065, 0.0095, 0.003 ), sqrt( depth ) );
	return mix( copper, vec3( 1.0 ), seen );
}`;

/**
 * turns a MeshLambertMaterial into the ground of the moon:
 * - its normals come from the slopes of the heightmap, displacement alone leaves those of the smooth sphere
 * - it reflects as dust does, not as a matt ball: the full moon is as bright at its edge as in the middle (law of Lommel and Seeliger),
 *   towards the crescent it gets closer to Lambert's law, blended by the phase angle as in McEwen (1991), "Photometric functions for photoclinometry"
 * - the shadow of the earth takes its sunlight during an eclipse, see SHADOW
 *
 * @author deprojected
 * @since 01.01.2027
 */
export class MoonShaderUtil {

    static createUniforms(): IMoonUniforms {
        return {
            slopeMap: { value: null },
            exaggeration: { value: 1 },
            shadowCenter: { value: new Vector3() },
            shadowAxis: { value: new Vector3(1, 0, 0) },
            shadowRadii: { value: new Vector2() }
        };
    }

    static setShadow(uniforms: IMoonUniforms, { shadow, rotation }: Pick<IMoonView, 'shadow' | 'rotation'>): void {
        if (!shadow) {
            uniforms.shadowRadii.value.set(0, 0);
            return;
        }
        // the mesh is turned by half a turn inside the moon (see GlobeComponent)
        const toMesh = rotation.clone().multiply(new Matrix4().makeRotationY(Math.PI)).invert();
        uniforms.shadowCenter.value.copy(shadow.center).applyMatrix4(toMesh);
        uniforms.shadowAxis.value.copy(shadow.axis).applyMatrix4(toMesh);
        uniforms.shadowRadii.value.set(shadow.umbra, shadow.penumbra);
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
varying vec3 vMoonUp;${SHADOW}`);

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
	vec3 irradiance = mix( dotNL, 2.0 * dotNL / max( dotNL + dotNV, 1e-3 ), lunar ) * directLight.color * toSunlight( vMoonUp );`);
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
