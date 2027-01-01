import { existsSync } from "node:fs";
import { DetailUtil } from "./DetailUtil";

describe('DetailUtil', () => {

    it.each([[true, undefined, true], [true, 8, true], [false, 4, true], [false, 8, false], [false, undefined, false]])('touch %s with %s GB is light: %s', (touch, memory, light) => {
        expect(DetailUtil.toDetail(touch, memory).segments[0]).toBe(light ? 1440 : 2880);
    });

    it.each([true, false])('the maps exist, touch %s', touch => {
        const { colorMap, heightMap } = DetailUtil.toDetail(touch, 8);
        [colorMap, heightMap].forEach(file => expect(existsSync(`public/images/${file}`)).toBe(true));
    });

});
