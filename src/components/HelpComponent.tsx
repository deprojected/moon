import { Box, Link } from '@mui/material';
import { ReactNode } from 'react';
import { ACCENT } from '../utils/ThemeUtil';
import { Pane, PaneNote, PaneSection } from './PaneUi';

const Terms = (props: { rows: [string, ReactNode][] }) => (
  <Box component="dl" sx={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '6px 14px', m: 0, fontSize: '13px' }}>
    {props.rows.map(([term, description]) => <Box key={term} sx={{ display: 'contents' }}>
      <Box component="dt" sx={{ color: ACCENT }}>{term}</Box>
      <Box component="dd" sx={{ m: 0 }}>{description}</Box>
    </Box>)}
  </Box>
);

const Source = (props: { href: string, children: ReactNode }) => <Link href={props.href} target="_blank" rel="noreferrer">{props.children}</Link>;

/**
 * the help tab of the panel: how to move, the keys and where the data come from
 */
const HelpComponent = () => (
  <Pane>
    <PaneNote>The moon as it is seen from a place on earth at a moment, with its phase, libration, size and tilt.</PaneNote>
    <PaneSection title="mouse and touch" />
    <Terms rows={[
      ['drag', 'turn the view around the moon'],
      ['scroll, pinch', 'zoom'],
      ['right drag', 'move the moon'],
      ['crosshair', 'the button at the top: back to the view from earth']
    ]} />
    <PaneNote>While the view is turned, two dashed lines through the center of the moon lead to the earth, where your location is, and to what is up in the view from there.</PaneNote>
    <PaneSection title="keys" />
    <Terms rows={[['f', 'one hour forward'], ['p', 'save the view as a picture'], ['h', 'this help']]} />
    <PaneSection title="tabs" />
    <Terms rows={[
      ['View', 'where the moon is viewed from (a location, click the globe or type it, or the earth\'s center), the time, the lunar eclipses, past and to come, and the camera'],
      ['Style', 'the relief, the names of the maria, the outline of the earth\'s shadow and the orbit diagram'],
      ['Capture', 'videos of a range of time, encoded in the browser, and the size of pictures']
    ]} />
    <PaneSection title="daily wobble" />
    <PaneNote>
      The turning earth carries your location closer to the moon and to its side every day, so the moon changes its size by about 2 % and shows a little more of one edge or the other.
      In videos of many days this looks like a wobble. Seen from the earth's center (at the top of the View tab) only the slow changes of the month are left.
    </PaneNote>
    <PaneSection title="orbit diagram" />
    <PaneNote>
      Earth and moon from above the north pole, with the sunlight coming from the left. The moon goes around counterclockwise in a month, the yellow dot, your location, in a day.
      The orbit is an ellipse, so the moon gets closer and larger, and farther and smaller; the tick marks its closest point. A full moon there is called a supermoon.
      Sizes and distances are not to scale: the moon is 30 earth diameters away, and the earth is less than half as far off the middle of the orbit as drawn. Most full moons are no eclipse, as the moon passes above or below the shadow of the earth; the edges of the full and the half shadow are drawn during an eclipse only.
    </PaneNote>
    <PaneSection title="lunar eclipses" />
    <PaneNote>
      The moon passes through the shadow of the earth, whose place and size are calculated. In the half shadow (penumbra) the earth covers a part of the sun, in the full shadow (umbra) all of it.
      The red light there is bent around the earth by its atmosphere. Its color is an estimate, as it depends on dust and clouds, and it is drawn much brighter than it is, so it can be seen beside the sunlit part.
      "apply to capture ›" in the View tab takes the time of the eclipse, with 5 minutes more at both ends, for a video and opens the Capture tab.
    </PaneNote>
    <PaneSection title="sources" />
    <PaneNote>
      Moon: <Source href="https://svs.gsfc.nasa.gov/4720">CGI Moon Kit</Source>, NASA's Scientific Visualization Studio, from data of the LROC and LOLA teams (Lunar Reconnaissance Orbiter).
      Earth: <Source href="https://visibleearth.nasa.gov/collection/1484/blue-marble">NASA Blue Marble</Source>. Positions: astronomy-engine.
    </PaneNote>
    <PaneNote>Settings stay in this browser, nothing is sent anywhere.</PaneNote>
  </Pane>
);

export default HelpComponent;
