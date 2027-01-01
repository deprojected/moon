import { DEFAULT_SETTINGS, SettingsUtil } from "./SettingsUtil";

describe('SettingsUtil', () => {

    it('keeps what is usable', () => {
        const settings = { observer: { lat: -33.87, lon: 151.21, height: 0 }, viewUp: 'north', exaggeration: 2.5 };
        expect(SettingsUtil.sanitize(JSON.parse(JSON.stringify(settings)))).toEqual(settings);
    });

    it.each([[null], [[]], ['x'], [{ observer: { lat: 91, lon: 0 }, viewUp: 'left', exaggeration: 50 }], [{ observer: { lat: '1', lon: null } }]])('falls back to the defaults for %j', stored => {
        expect(SettingsUtil.sanitize(stored)).toEqual(DEFAULT_SETTINGS);
    });

});
