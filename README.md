# moon

The moon as it is seen from any place on earth at any moment, built with [React Three Fiber](https://r3f.docs.pmnd.rs/) and [three.js](https://threejs.org/).
It shows the phase, the libration and the size the moon has for the observer, and on request its tilt in their sky, with its relief lit by the sun.
Time ranges can be exported as MP4 videos, encoded in the browser.

**Live:** https://deprojected.github.io/moon/

## Features

- The observer's place picked on a small globe or typed as latitude and longitude, with the height of the moon above the horizon and its distance
- Position, libration and light of the moon calculated for the place and time (via `astronomy-engine`)
- Seen from the place or from the earth's center, which leaves out the daily wobble in videos of many days
- The moon with celestial north up, or tilted as it stands in the sky of the place
- Relief measured by the Lunar Orbiter Laser Altimeter, with shadows, true to scale or up to 10 times higher
- Lunar eclipses: a list of past ones and those to come, the shadow of the earth on the moon and the red light in it, whose color is an estimate, on request with the outline of the shadow
- Names of the maria, with their size, color and opacity
- A diagram of earth, moon and sunlight in the corner of the picture, showing where the phase and the changing size come from
- The view can be turned, moved and zoomed, and set back to the view from the place; faint lines show where up and the earth are while it is turned
- Export: MP4 videos of a range of time encoded in the browser (WebCodecs, via `mediabunny`), and single pictures as PNG, in 16:10, 16:9, 1:1 and 9:16
- Place and settings are kept in the browser's local storage, nothing is sent anywhere

The panel has the tabs View, Style, Capture and Help. Keys: `f` one hour forward, `p` save a picture, `h` help.

## Getting started

Requires [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install
npm start          # dev server
```

## Deployment

Every push to `main` builds the app and publishes it to GitHub Pages through [.github/workflows/deploy.yml](.github/workflows/deploy.yml).
The build uses the base path `/moon/` (see [vite.config.ts](vite.config.ts)); files in `public/` are referenced through `AssetUtil.url`, so they resolve both locally and on Pages.

## Scripts

| Command             | Description                                     |
| ------------------- | ----------------------------------------------- |
| `npm start`         | Start the Vite dev server                       |
| `npm run build`     | Type-check, lint and build into `dist/`         |
| `npm run preview`   | Serve the production build locally              |
| `npm run typecheck` | Run the TypeScript compiler without emitting    |
| `npm run lint`      | Run ESLint                                      |
| `npm test`          | Run the unit tests once (Vitest)                |

## Data sources

- Colour and elevation of the moon: [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720), NASA's Scientific Visualization Studio, from data of the LROC and LOLA instruments of the Lunar Reconnaissance Orbiter. The colour map is compressed as JPEG here.
- Earth imagery: [NASA Blue Marble](https://visibleearth.nasa.gov/collection/1484/blue-marble), turned to grayscale here
- Typeface: [B612 Mono](https://github.com/polarsys/b612) (SIL Open Font License)

The tests compare the calculated positions with [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/), and the eclipses with [NASA's table](https://eclipse.gsfc.nasa.gov/LEdecade/LEdecade2021.html).

Please check the terms of each source before redistributing its data.

## License

The source code is released under the [MIT License](LICENSE). Third-party data in `public/` is subject to the terms of its respective source.
