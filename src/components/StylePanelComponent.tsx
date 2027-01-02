import { Button } from '@mui/material';
import { ILabelStyle } from '../utils/FrameInfoUtil';
import { ReliefUtil } from '../utils/ReliefUtil';
import { DEFAULT_SETTINGS, ISettings, LABEL_SIZE_MAX, LABEL_SIZE_MIN } from '../utils/SettingsUtil';
import { Pane, PaneColor, PaneNote, PaneRow, PaneSection, PaneSwitch, PaneValueRow } from './PaneUi';

interface IStylePanelProps {
  settings: ISettings;
  handleSettings: (changes: Partial<ISettings>) => void;
}

/**
 * the style tab of the panel: the relief, the names of the maria and the orbit diagram
 *
 * @author deprojected
 * @since 01.01.2027
 */
const StylePanelComponent = ({ settings, handleSettings }: IStylePanelProps) => {

  const { exaggeration, names, labelStyle, orbit, shadowOutline } = settings;
  const { size, color, opacity } = labelStyle;
  const change = (changes: Partial<ILabelStyle>) => handleSettings({ labelStyle: { ...labelStyle, ...changes } });

  return (
    <Pane>

      <PaneSection title="ground" />
      <PaneValueRow
        label="relief"
        title="how many times higher than in nature the ground is drawn, 1 is to scale"
        unit="×"
        min={ReliefUtil.EXAGGERATION_MIN}
        max={ReliefUtil.EXAGGERATION_MAX}
        step={0.5}
        decimals={1}
        value={exaggeration}
        onChange={value => handleSettings({ exaggeration: value })}
      />

      <PaneSection title="labels" />
      <PaneSwitch id="style-names" label="names of the maria" checked={names} onChange={checked => handleSettings({ names: checked })} />
      <PaneValueRow label="size" unit="px" title="size of the text in a frame of 1280 × 800, larger frames have larger text" min={LABEL_SIZE_MIN} max={LABEL_SIZE_MAX} step={1} value={size} disabled={!names} onChange={value => change({ size: value })} />
      <PaneValueRow
        label="opacity"
        unit="%"
        min={0}
        max={100}
        step={5}
        value={Math.round(opacity * 100)}
        disabled={!names}
        before={<PaneColor label="color of the labels" value={color} disabled={!names} onChange={value => change({ color: value })} />}
        onChange={value => change({ opacity: value / 100 })}
      />
      <PaneRow>
        <Button fullWidth disabled={!names || JSON.stringify(labelStyle) === JSON.stringify(DEFAULT_SETTINGS.labelStyle)} onClick={() => handleSettings({ labelStyle: DEFAULT_SETTINGS.labelStyle })}>reset the look of the labels</Button>
      </PaneRow>
      <PaneNote>Names on the night side of the moon are fainter.</PaneNote>

      <PaneSection title="lunar eclipses" />
      <PaneSwitch id="style-shadow" label="outline of the earth's shadow" title="dashed lines at the edges of the full and the half shadow" checked={shadowOutline} onChange={checked => handleSettings({ shadowOutline: checked })} />
      <PaneNote>Shown while the shadow is near the moon, the edge of the half shadow is fainter. Zoom out to see more of it.</PaneNote>

      <PaneSection title="diagram" />
      <PaneSwitch id="style-orbit" label="orbit diagram" title="earth, moon and sunlight, in the upper right corner of the picture" checked={orbit} onChange={checked => handleSettings({ orbit: checked })} />
      <PaneNote>Seen from above the north pole, also in pictures and videos. The line leads from where you see the moon from, your location or the earth's center, to the moon, dotted while it is below the horizon. The tick marks where the moon comes closest. Around a lunar eclipse the shadow of the earth is shown.</PaneNote>

    </Pane>
  );

};

export default StylePanelComponent;
