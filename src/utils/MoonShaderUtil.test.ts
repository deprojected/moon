import { ShaderLib, Vector3 } from "three";
import { ReliefUtil } from "./ReliefUtil";
import { MoonViewUtil } from "./MoonViewUtil";
import { MoonShaderUtil } from "./MoonShaderUtil";

describe('MoonShaderUtil', () => {

    it('fits the shader of the installed version of three', () => {
        const shader = { uniforms: {}, vertexShader: ShaderLib.lambert.vertexShader, fragmentShader: ShaderLib.lambert.fragmentShader };
        MoonShaderUtil.patch(shader, MoonShaderUtil.createUniforms());
        expect(shader.fragmentShader).toContain('slopeMap');
        expect(Object.keys(shader.uniforms)).toEqual(['slopeMap', 'exaggeration', 'shadowCenter', 'shadowAxis', 'shadowRadii']);
    });

    it('turns the shadow of the earth with the moon', () => {
        const view = MoonViewUtil.toView(Date.parse('2028-12-31T15:30:00Z'), { lat: 48, lon: 16, height: 0 }, 'north');
        const uniforms = MoonShaderUtil.createUniforms();
        MoonShaderUtil.setShadow(uniforms, view);
        const { center, axis } = view.shadow!;
        // a place on the moon, in the scene and on the mesh, whose near side is at +x
        const inScene = MoonViewUtil.toPosition(20, 30, ReliefUtil.RADIUS).applyMatrix4(view.rotation);
        const onMesh = MoonViewUtil.toPosition(20, 30, ReliefUtil.RADIUS).multiply(new Vector3(-1, 1, -1));
        const toOff = (v: Vector3, c: Vector3, a: Vector3) => v.clone().sub(c).cross(a).length();
        expect(toOff(onMesh, uniforms.shadowCenter.value, uniforms.shadowAxis.value)).toBeCloseTo(toOff(inScene, center, axis));
        MoonShaderUtil.setShadow(uniforms, MoonViewUtil.toView(Date.parse('2028-12-25T15:30:00Z'), { lat: 48, lon: 16, height: 0 }, 'north'));
        expect(uniforms.shadowRadii.value.y).toBe(0);
    });

    it('the full moon is not darker at its edge, the crescent follows Lambert', () => {
        expect(MoonShaderUtil.toLunarShare(0)).toBe(1);
        expect(MoonShaderUtil.toLunarShare(60)).toBeCloseTo(0.416, 2);
        expect(MoonShaderUtil.toLunarShare(150)).toBe(0);
    });

});
