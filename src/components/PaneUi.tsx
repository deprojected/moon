import { Box, Chip, InputBase, InputBaseProps, Slider, SliderProps, Switch, Typography } from "@mui/material";
import { KeyboardEvent, ChangeEvent, ReactNode, SelectHTMLAttributes, useEffect, useRef, useState } from "react";
import { FONT_FAMILY, UI_FONT_FAMILY } from "../utils/FontUtil";
import { ACCENT, PANEL_TEXT, PANEL_TEXT_DIM } from "../utils/ThemeUtil";

/**
 * the building blocks of the panel, taken over from the globe app so both look alike
 *
 * @author deprojected
 * @since 01.01.2027
 */

export const PANE_FIELD_BACKGROUND = '#2a2a27';
export const PANE_FIELD_BORDER = '#3a3a36';

/**
 * blur a field on enter, so its value is applied (the fields apply on blur)
 */
const blurOnEnter = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
        e.currentTarget.blur();
    }
};

/**
 * the root of a tab
 */
export const Pane = (props: { children: ReactNode }) => (
    <Box sx={{ fontFamily: UI_FONT_FAMILY, fontSize: '14px', lineHeight: 1.4, color: PANEL_TEXT, pb: 1 }}>{props.children}</Box>
);

export const PaneSection = (props: { title: string }) => (
    <Typography component="h2" sx={{ fontSize: '11px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: PANEL_TEXT_DIM, m: '18px 0 6px 0', '&:first-of-type': { mt: '10px' } }}>
        {props.title}
    </Typography>
);

export const PaneRow = (props: { children: ReactNode, gap?: string }) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: props.gap ?? '10px', minHeight: 48 }}>
        {props.children}
    </Box>
);

export const PaneNote = (props: { children: ReactNode }) => (
    <Typography sx={{ m: '4px 0 0 0', fontSize: '12px', lineHeight: 1.5, color: PANEL_TEXT_DIM }}>
        {props.children}
    </Typography>
);

export const PaneField = ({ sx, ...props }: InputBaseProps) => (
    <InputBase
        {...props}
        onKeyDown={blurOnEnter}
        sx={{
            height: 44, flex: 1, minWidth: 0, boxSizing: 'border-box', px: '10px', borderRadius: '8px',
            border: `1px solid ${PANE_FIELD_BORDER}`, background: PANE_FIELD_BACKGROUND, color: PANEL_TEXT,
            fontFamily: FONT_FAMILY, fontSize: '14px', colorScheme: 'dark',
            '&.Mui-focused': { borderColor: ACCENT },
            '& input': { p: 0 },
            '& input[type=number]': { MozAppearance: 'textfield' },
            '& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button': { WebkitAppearance: 'none', m: 0 },
            ...sx,
        }}
    />
);

export const PaneSlider = ({ sx, ...props }: SliderProps) => (
    <Slider
        {...props}
        sx={{ flex: 1, minWidth: 0, mx: '9px', height: 4, p: '13px 0', fontFamily: UI_FONT_FAMILY, '& .MuiSlider-thumb': { width: 18, height: 18 }, '& .MuiSlider-rail': { opacity: 0.3 }, ...sx }}
    />
);

/**
 * a text edited locally and applied on blur or enter, if it can be read, changes from outside show while not editing
 */
const useDraft = <T,>(value: T, toText: (value: T) => string, parse: (text: string) => T | undefined, onChange: (value: T) => void) => {
    const text = toText(value);
    const [draft, setDraft] = useState<string>(text);
    const editingRef = useRef<boolean>(false);
    useEffect(() => {
        if (!editingRef.current) {
            setDraft(text);
        }
    }, [text]);
    return {
        value: draft,
        onFocus: () => {
            editingRef.current = true;
        },
        onChange: (e: { target: { value: string } }) => setDraft(e.target.value),
        onBlur: () => {
            editingRef.current = false;
            const parsed = draft === text ? undefined : parse(draft);
            if (parsed === undefined) {
                setDraft(text);
            } else {
                setDraft(toText(parsed));
                onChange(parsed);
            }
        }
    };
};

export const PaneNumberField = (props: { value: number, min: number, max: number, decimals: number, label: string, width?: number, disabled?: boolean, onChange: (value: number) => void }) => {
    const { value, min, max, decimals, label, width, disabled, onChange } = props;
    const draft = useDraft(value, String, text => {
        const parsed = parseFloat(text);
        return Number.isFinite(parsed) ? Number(Math.max(min, Math.min(max, parsed)).toFixed(decimals)) : undefined;
    }, onChange);
    return <PaneField type="number" disabled={disabled} inputProps={{ min, max, step: 10 ** -decimals, 'aria-label': label }} {...draft} sx={width ? { width, flex: 'none' } : undefined} />;
};

/**
 * an instant as date and time in utc, from 1900 to 2200
 */
export const PaneInstantField = (props: { value: number, label: string, onChange: (instant: number) => void }) => {
    const draft = useDraft(props.value, instant => new Date(instant).toISOString().substring(0, 16), text => {
        const parsed = Date.parse(`${text}:00Z`);
        return parsed >= Date.UTC(1900, 0, 1) && parsed < Date.UTC(2201, 0, 1) ? parsed : undefined;
    }, props.onChange);
    return <PaneField type="datetime-local" inputProps={{ min: '1900-01-01T00:00', max: '2200-12-31T23:59', 'aria-label': props.label }} {...draft} />;
};

export const PaneLabel = (props: { children: ReactNode, title?: string }) => (
    <Box component="span" title={props.title} sx={{ width: 84, flex: 'none', color: '#c9c6bf' }}>{props.children}</Box>
);

/**
 * the browser's select, looking like the fields
 */
export const PaneSelect = (props: SelectHTMLAttributes<HTMLSelectElement>) => (
    <Box
        component="select"
        {...props}
        sx={{
            height: 44, flex: 1, minWidth: 0, boxSizing: 'border-box', px: '8px', cursor: 'pointer', borderRadius: '8px', border: `1px solid ${PANE_FIELD_BORDER}`,
            background: PANE_FIELD_BACKGROUND, color: PANEL_TEXT, fontFamily: UI_FONT_FAMILY, fontSize: '14px', colorScheme: 'dark', outline: 'none', '&:focus-visible': { borderColor: ACCENT },
        }}
    />
);

/**
 * a chip switched on and off, amber while on
 */
export const PaneToggleChip = (props: { on: boolean, label: string, title?: string, disabled?: boolean, onToggle: () => void }) => (
    <Chip
        variant="outlined"
        label={props.label}
        title={props.title}
        aria-pressed={props.on}
        disabled={props.disabled}
        onClick={props.onToggle}
        sx={props.on ? { borderColor: ACCENT, backgroundColor: 'rgba(230, 200, 74, 0.16)', color: '#f3dc80', '&&:hover': { backgroundColor: 'rgba(230, 200, 74, 0.24)' } } : undefined}
    />
);

/**
 * a slider and a field for the same value, with its unit
 */
export const PaneValueRow = (props: { label: string, title?: string, unit: string, value: number, min: number, max: number, step: number, decimals?: number, disabled?: boolean, before?: ReactNode, onChange: (value: number) => void }) => {
    const { label, title, unit, value, min, max, step, decimals = 0, disabled, before, onChange } = props;
    return (
        <PaneRow>
            <PaneLabel title={title}>{label}</PaneLabel>
            {before}
            <PaneSlider min={min} max={max} step={step} value={value} disabled={disabled} aria-label={label} onChange={(_e, v) => onChange(v as number)} />
            <PaneNumberField label={`${label}, ${unit}`} min={min} max={max} decimals={decimals} value={value} width={76} disabled={disabled} onChange={onChange} />
            <Box component="span" sx={{ color: PANEL_TEXT_DIM, width: 14, flex: 'none' }}>{unit}</Box>
        </PaneRow>
    );
};

/**
 * a color swatch, the browser's color picker opens on a click
 */
export const PaneColor = (props: { value: number, label: string, disabled?: boolean, onChange: (color: number) => void }) => (
    <Box
        component="input"
        type="color"
        aria-label={props.label}
        title={props.label}
        disabled={props.disabled}
        value={`#${props.value.toString(16).padStart(6, '0')}`}
        onChange={(e: ChangeEvent<HTMLInputElement>) => props.onChange(parseInt(e.target.value.substring(1), 16))}
        sx={{
            width: 44, height: 44, flex: 'none', p: '3px', boxSizing: 'border-box', cursor: 'pointer', border: `1px solid ${PANE_FIELD_BORDER}`, borderRadius: '8px', background: PANE_FIELD_BACKGROUND,
            '&::-webkit-color-swatch-wrapper': { p: 0 }, '&::-webkit-color-swatch': { border: 'none', borderRadius: '5px' }, '&::-moz-color-swatch': { border: 'none', borderRadius: '5px' },
            '&:disabled': { opacity: 0.5, cursor: 'default' },
        }}
    />
);

/**
 * a switch at the end of its row
 */
export const PaneSwitch = (props: { id: string, label: string, title?: string, checked: boolean, disabled?: boolean, onChange: (checked: boolean) => void }) => (
    <PaneRow>
        <Box component="label" htmlFor={props.id} title={props.title} sx={{ flex: 1, cursor: 'pointer' }}>{props.label}</Box>
        <Switch id={props.id} checked={props.checked} disabled={props.disabled} onChange={e => props.onChange(e.target.checked)} />
    </PaneRow>
);
