import { ShaderLib } from "three";
import { MoonShaderUtil } from "./MoonShaderUtil";

describe('MoonShaderUtil', () => {

    it('fits the shader of the installed version of three', () => {
        const shader = { uniforms: {}, vertexShader: ShaderLib.lambert.vertexShader, fragmentShader: ShaderLib.lambert.fragmentShader };
        MoonShaderUtil.patch(shader, MoonShaderUtil.createUniforms());
        expect(shader.fragmentShader).toContain('slopeMap');
        expect(Object.keys(shader.uniforms)).toEqual(['slopeMap', 'exaggeration']);
    });

    it('the full moon is not darker at its edge, the crescent follows Lambert', () => {
        expect(MoonShaderUtil.toLunarShare(0)).toBe(1);
        expect(MoonShaderUtil.toLunarShare(60)).toBeCloseTo(0.416, 2);
        expect(MoonShaderUtil.toLunarShare(150)).toBe(0);
    });

});
