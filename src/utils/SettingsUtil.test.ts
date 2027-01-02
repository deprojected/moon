import { DEFAULT_SETTINGS, SettingsUtil } from "./SettingsUtil";

describe('SettingsUtil', () => {

    it('keeps what is usable', () => {
        const settings = { observer: { lat: -33.87, lon: 151.21, height: 0 }, viewUp: 'sky', viewFrom: 'center', exaggeration: 2.5, names: true, labelStyle: { size: 18, color: 0x80c0ff, opacity: 0.5 }, orbit: true, shadowOutline: true, size: '9:16' };
        expect(SettingsUtil.sanitize(JSON.parse(JSON.stringify(settings)))).toEqual(settings);
    });

    it('ignores the leader lines switched off in an older version', () => {
        expect(SettingsUtil.sanitize({ labelStyle: { ...DEFAULT_SETTINGS.labelStyle, lines: false } })).toEqual(DEFAULT_SETTINGS);
    });

    it('fills in what older versions did not store', () => {
        const { names, labelStyle, orbit, size, viewFrom, exaggeration } = SettingsUtil.sanitize({ exaggeration: 2 });
        expect(labelStyle).toEqual(DEFAULT_SETTINGS.labelStyle);
        expect({ names, orbit, size, viewFrom, exaggeration }).toEqual({ viewFrom: 'place', names: false, orbit: false, size: '16:10', exaggeration: 2 });
    });

    it.each([[null], [[]], ['x'], [{ observer: { lat: 91, lon: 0 }, viewUp: 'left', exaggeration: 50 }], [{ observer: { lat: '1', lon: null } }]])('falls back to the defaults for %j', stored => {
        expect(SettingsUtil.sanitize(stored)).toEqual(DEFAULT_SETTINGS);
    });

});
