import { Badge, Box, ButtonBase, IconButton, Tab, Tabs, Tooltip, Typography, useMediaQuery } from '@mui/material';
import { ReactElement, ReactNode, useEffect, useRef, useState } from 'react';
import { IInset } from '../types/ISceneProps';
import { UI_FONT_FAMILY } from '../utils/FontUtil';
import { PANEL_BACKGROUND, PANEL_BORDER, PANEL_DIVIDER, PANEL_TEXT, PHONE_QUERY } from '../utils/ThemeUtil';
import { CaptureIcon, CenterIcon, FoldIcon, HelpIcon, ScreenshotIcon, StyleIcon, UnfoldIcon, ViewIcon } from './PanelIcons';

export type TPanelTab = 'view' | 'style' | 'capture' | 'help';

interface IPanelProps {
  tab: TPanelTab;
  /**
   * false while the panel is folded to its rail (on a phone: the sheet to its peek)
   */
  open: boolean;
  handleTab: (tab: TPanelTab) => void;
  handleOpen: (open: boolean) => void;
  /**
   * the content of each tab, all stay mounted (hidden while another tab is shown), so they keep their state
   */
  panes: Record<TPanelTab, ReactNode>;
  /**
   * pinned below the capture tab, outside its scrolling
   */
  captureFooter: ReactNode;
  /**
   * shown on a phone while the sheet is folded
   */
  peek: ReactNode;
  /**
   * true while a video renders, the settings are locked then
   */
  rendering: boolean;
  /**
   * false while the relief is still loading, pictures would lack it
   */
  ready: boolean;
  /**
   * whether the moon is shown as seen from the place, there is nothing to reset then
   */
  home: boolean;
  handleReset: () => void;
  handlePicture: () => void;
  /**
   * called with the part of the window the panel covers
   */
  handleInset: (inset: IInset) => void;
}

const MAIN_TABS: { tab: TPanelTab, label: string, icon: ReactElement }[] = [
  { tab: 'view', label: 'View', icon: <ViewIcon /> },
  { tab: 'style', label: 'Style', icon: <StyleIcon /> },
  { tab: 'capture', label: 'Capture', icon: <CaptureIcon /> }
];
const HELP_TAB = { tab: 'help' as TPanelTab, label: 'Help', icon: <HelpIcon /> };
const ALL_TABS = [...MAIN_TABS, HELP_TAB];

const RAIL_WIDTH = 72;
const CONTENT_WIDTH = 380;
const MARGIN = 12;
/**
 * the most of a phone's screen the moon makes room for, a larger sheet lies over it
 */
const SHEET_SHARE = 0.55;

/**
 * the one panel of the app, after the globe app's: a rail of tabs and the shown tab with a header (its title, back to the view from the place, picture)
 * the rail stays when the panel is folded, a click on the shown tab folds it too
 * on a phone it is a sheet at the bottom with the tabs in a bar below it, folded to a peek (the time), opened halfway or (a tap on its handle) to most of the screen
 *
 * @author deprojected
 * @since 01.01.2027
 */
const PanelComponent = (props: IPanelProps) => {

  const { tab, open, handleTab, handleOpen, panes, captureFooter, peek, rendering, ready, home, handleReset, handlePicture, handleInset } = props;
  const phone = useMediaQuery(PHONE_QUERY, { noSsr: true });
  const [full, setFull] = useState<boolean>(false);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new ResizeObserver(() => {
      const { right, height } = panelRef.current!.getBoundingClientRect();
      handleInset(phone ? { left: 0, bottom: Math.round(Math.min(height, window.innerHeight * SHEET_SHARE)) } : { left: Math.round(right + MARGIN), bottom: 0 });
    });
    observer.observe(panelRef.current!);
    return () => observer.disconnect();
  }, [phone, handleInset]);

  const clickTab = (clicked: TPanelTab) => {
    if (clicked === tab && open) {
      handleOpen(false);
    } else {
      handleTab(clicked);
    }
  };

  const toTab = ({ tab: value, label, icon }: typeof HELP_TAB, sx: object) => (
    <Tab key={value} value={value} label={label} icon={value === 'capture' ? <Badge color="error" variant="dot" invisible={!rendering}>{icon}</Badge> : icon} sx={sx} onClick={() => clickTab(value)} />
  );

  const actions = [
    { label: 'back to the view from the location', icon: <CenterIcon />, disabled: rendering || home, onClick: handleReset },
    { label: 'save the current view as a picture (PNG) [p]', icon: <ScreenshotIcon />, disabled: rendering || !ready, onClick: handlePicture }
  ];

  const shown = <>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, pl: 2.5, pr: 1, py: phone ? 0.25 : 1, borderBottom: `1px solid ${PANEL_DIVIDER}` }}>
      <Typography component="h1" sx={{ flex: 1, fontSize: '18px', fontWeight: 600, color: PANEL_TEXT, margin: 0 }}>{ALL_TABS.find(t => t.tab === tab)!.label}</Typography>
      {actions.map(({ label, icon, ...rest }) => <Tooltip key={label} title={label} describeChild><span><IconButton aria-label={label} {...rest}>{icon}</IconButton></span></Tooltip>)}
    </Box>
    <Box inert={rendering} sx={{ flex: 1, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'thin', colorScheme: 'dark', px: 2, pt: 1, pb: 2, opacity: rendering ? 0.5 : 1 }}>
      {ALL_TABS.map(t => <Box key={t.tab} role="tabpanel" aria-label={t.label} sx={{ display: t.tab === tab ? 'block' : 'none' }}>{panes[t.tab]}</Box>)}
    </Box>
    <Box sx={{ display: tab === 'capture' ? 'block' : 'none', px: 2, py: 1.5, borderTop: `1px solid ${PANEL_DIVIDER}`, background: '#1f1f1d', borderBottomRightRadius: phone ? 0 : 16, fontFamily: UI_FONT_FAMILY, fontSize: '14px', color: PANEL_TEXT }}>
      {captureFooter}
    </Box>
  </>;

  if (phone) {

    const fabSx = { position: 'absolute', right: 14, width: 48, height: 48, border: `1px solid ${PANEL_BORDER}`, backgroundColor: 'rgba(26, 26, 24, 0.9)', zIndex: 10, '&:hover': { backgroundColor: 'rgba(40, 40, 37, 0.95)' } } as const;

    return <>
      {open ? null : actions.map(({ label, icon, ...rest }, index) => <IconButton key={label} aria-label={label} sx={{ ...fabSx, top: 14 + index * 58 }} {...rest}>{icon}</IconButton>)}
      <Box
        ref={panelRef}
        component="aside"
        aria-label="panel"
        sx={{
          position: 'absolute', left: 0, right: 0, bottom: 0, height: open ? full ? '88dvh' : '52dvh' : undefined, display: 'flex', flexDirection: 'column', zIndex: 10,
          backgroundColor: 'rgba(26, 26, 24, 0.97)', borderTop: `1px solid ${PANEL_BORDER}`, borderRadius: '20px 20px 0 0', boxShadow: '0 -10px 40px rgba(0, 0, 0, 0.5)'
        }}
      >
        {/* the handle: a tap opens a folded sheet, else switches between half and most of the screen */}
        <ButtonBase aria-label={open ? full ? 'make the sheet smaller' : 'make the sheet larger' : 'open the sheet'} sx={{ flex: 'none', height: 22, width: '100%', borderRadius: '20px 20px 0 0' }} onClick={() => open ? setFull(!full) : handleOpen(true)}>
          <Box sx={{ width: 40, height: 5, borderRadius: '3px', backgroundColor: '#55554f' }} />
        </ButtonBase>
        {open ? null : <Box sx={{ px: 1.75, pb: 1 }}>{peek}</Box>}
        <Box sx={{ flex: 1, minHeight: 0, display: open ? 'flex' : 'none', flexDirection: 'column' }}>{shown}</Box>
        <Tabs value={open ? tab : false} variant="fullWidth" aria-label="tabs" sx={{ flex: 'none', borderTop: `1px solid ${PANEL_DIVIDER}`, pb: 'env(safe-area-inset-bottom)', '& .MuiTabs-indicator': { top: 0, bottom: 'auto' } }}>
          {ALL_TABS.map(t => toTab(t, { minWidth: 0, px: 0.5 }))}
        </Tabs>
      </Box>
    </>;

  }

  const foldLabel = open ? 'fold the panel' : 'open the panel';

  return (
    <Box
      ref={panelRef}
      component="aside"
      aria-label="panel"
      sx={{
        position: 'absolute', left: MARGIN, top: MARGIN, bottom: MARGIN, maxWidth: `calc(100% - ${2 * MARGIN}px)`, display: 'flex', overflow: 'hidden', zIndex: 10,
        backgroundColor: PANEL_BACKGROUND, border: `1px solid ${PANEL_BORDER}`, borderRadius: '16px', boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)'
      }}
    >
      <Box component="nav" aria-label="tabs" sx={{ width: RAIL_WIDTH, flex: 'none', display: 'flex', flexDirection: 'column', borderRight: `1px solid ${PANEL_DIVIDER}`, py: 1 }}>
        <Tabs orientation="vertical" value={open && tab !== 'help' ? tab : false} aria-label="tabs">
          {MAIN_TABS.map(t => toTab(t, { width: RAIL_WIDTH }))}
        </Tabs>
        <Box sx={{ flex: 1 }} />
        <Tabs orientation="vertical" value={open && tab === 'help' ? 'help' : false} aria-label="help">
          {toTab(HELP_TAB, { width: RAIL_WIDTH })}
        </Tabs>
        <Tooltip title={foldLabel} placement="right">
          <IconButton sx={{ alignSelf: 'center', mt: 0.5 }} aria-label={foldLabel} onClick={() => handleOpen(!open)}>{open ? <FoldIcon /> : <UnfoldIcon />}</IconButton>
        </Tooltip>
      </Box>
      <Box sx={{ width: CONTENT_WIDTH, maxWidth: `calc(100vw - ${2 * MARGIN + RAIL_WIDTH + 2}px)`, display: open ? 'flex' : 'none', flexDirection: 'column', minHeight: 0 }}>{shown}</Box>
    </Box>
  );

};

export default PanelComponent;
