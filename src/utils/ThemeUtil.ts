import { Theme, createTheme } from "@mui/material";
import { UI_FONT_FAMILY } from "./FontUtil";

/**
 * the colors of the globe app's panel
 */
export const ACCENT = '#e6c84a';
export const PANEL_BACKGROUND = 'rgba(26, 26, 24, 0.94)';
export const PANEL_BORDER = '#33332f';
export const PANEL_TEXT = '#e8e6e1';
export const PANEL_TEXT_DIM = '#a3a09a';
export const PANEL_WIDTH = 304;
export const PHONE_QUERY = '(max-width: 639.95px)';

const CONTROL_SX = { minHeight: 44, borderRadius: '8px', textTransform: 'none', fontSize: '14px', color: PANEL_TEXT } as const;

export class ThemeUtil {

    static getTheme(): Theme {
        return createTheme({
            palette: {
                mode: 'dark',
                primary: { main: ACCENT },
                background: { paper: PANEL_BACKGROUND, default: '#000001' },
                text: { primary: PANEL_TEXT, secondary: PANEL_TEXT_DIM },
            },
            typography: { fontFamily: UI_FONT_FAMILY },
            components: {
                MuiButton: {
                    styleOverrides: {
                        root: { ...CONTROL_SX, border: '1px solid #3a3a36' }
                    }
                },
                MuiToggleButton: {
                    styleOverrides: {
                        root: { ...CONTROL_SX, '&.Mui-selected': { color: '#f3dc80', backgroundColor: 'rgba(230, 200, 74, 0.16)' } }
                    }
                }
            }
        });
    }

}
