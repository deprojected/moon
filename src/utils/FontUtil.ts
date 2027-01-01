/**
 * B612 Mono was made for cockpit displays (Airbus, SIL Open Font License), it is bundled with the app (@fontsource/b612-mono, imported in main.tsx)
 */
export const FONT_FAMILY = '"B612 Mono", Consolas, monospace';
/**
 * the font of everything drawn onto the picture
 */
export const HUD_FONT_FAMILY = FONT_FAMILY;

/**
 * the font of the panel, as in the globe app
 */
export const UI_FONT_FAMILY = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/**
 * loads the font for text drawn to a canvas, which would otherwise silently fall back to another font
 */
export const loadFont = async (): Promise<void> => {
    try {
        await Promise.all([document.fonts.load(`16px ${FONT_FAMILY}`), document.fonts.load(`bold 16px ${FONT_FAMILY}`)]);
    } catch (error) {
        console.warn('the font could not be loaded, canvas text uses a fallback', error);
    }
};
