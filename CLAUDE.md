# moon

The moon as seen from a place on earth (React 19, React Three Fiber 9, three.js, MUI 7, Vite, Vitest). Made to be live at https://deprojected.github.io/moon/, deployed from `main` by [.github/workflows/deploy.yml](.github/workflows/deploy.yml) (runs `npm test` and `npm run build`).
The [README](README.md) has the user-facing feature list. The globe app (https://github.com/deprojected/globe) sets the standard for code and looks.

Before you call a change done, run `npm test` and `npm run build` (type check, lint, bundle). CI runs both.

## Architecture

```
main.tsx → App.tsx                 (owns the state: instant, settings, range of time of a video, panel, progress of a render; keys f, p, h)
            ├─ SceneComponent      (<Canvas>, frameloop "demand")
            │   ├─ MoonComponent   (loads the maps, then GlobeComponent and SunCompoment)
            │   ├─ ControlsComponent  (orbit, attached to CameraView)
            │   └─ RenderComponent (draws the scene through the composer, the frame info over it, videos and pictures)
            └─ PanelComponent      (rail of tabs, header, footer, a bottom sheet on phones; after the globe app's)
                ├─ ViewPanelComponent     (location with EarthComponent, time, camera)
                ├─ StylePanelComponent    (relief, labels, outline of the earth's shadow, orbit diagram)
                ├─ CapturePanelComponent  (size, range of time, preview, render)
                └─ HelpComponent          (keep it and the README current, it holds the credits)
```

- **Scene:** the observer looks along +x from (−100, 0, 0), y is up, +z is right in the picture, 1 unit is 1000 km. The camera's distance is fixed, the moon is scaled by its real distance (`MoonViewUtil.toScale`).
- **Camera:** `CameraView` connects the orbit controls with the panel: angles around the moon and `reset()` to the observer's view. Anything that depends on the camera must follow it while it turns, not only when the time changes.
- **Panel inset:** the panel reports what it covers, the canvas takes the rest of the window.
- **Astronomy:** all of it is in `MoonViewUtil.toView(instant, observer, up, from)`: libration, sun, tilt, distance, altitude, the earth's shadow. `EclipseUtil` lists the lunar eclipses. Times are ms since epoch, shown in UTC.
- **Relief:** the 16-bit heightmap is decoded in a worker (`ReliefWorker`, `PngUtil`), as browsers reduce it to 8 bits. `MoonShaderUtil` takes normals from the slopes, and the sunlight the earth covers during an eclipse.
- **Detail:** `DetailUtil` picks the maps, the mesh and the shadow map once: full, or light for touch devices and little memory, where the full ones (over 1 GB) crash the tab. Convert both sizes of a map when it changes.
- **Loading:** `useMoonMaps` loads the color map first, the moon is shown smooth with it, then the relief (23 MB). `LoadProgress` carries the state to `LoadingComponent`; pictures and videos wait for the relief.
- **Frame info:** `FrameInfoUtil` draws date, time, place, signature, names the edges of the earth's shadow (`ShadowOutlineUtil`), up and the earth in a turned view (`DirectionUtil`) and the orbit diagram (`OrbitDiagramUtil`) on screen and into captured frames, in layout units (shorter side 800, see `CaptureFrameUtil`).
- **Persistence:** `localStorage` key `moon.settings.v1`, `SettingsUtil.sanitize` must keep accepting what older versions stored.
- **Assets:** always reference files in `public/` through `AssetUtil.url(path)`, it adds the base path. Nothing is fetched from third parties; credit any new source in the help and the README.

## Traps that cost time before

- **`RenderComponent` stays the last child of the scene.** It reports an instant as shown once its effect ran, the effects of the moon, light and shadow have to run before it.
- **Every video frame is a key frame.** Between key frames the software h.264 encoder left bits of moved text on the black sky.
- **`controls.update()` after placing the camera**, otherwise the page is black until the first drag.
- **The colour map's pixels are used as they are**, three ignores embedded colour profiles. Ignore the profile when converting the map too.

## Conventions

- **Files:** `XxxComponent.tsx` (default export), `XxxUtil.ts` (a class of static methods, test next to it), `useXxx.ts` hooks in `src/utils/`, interfaces `IXxx.ts` in `src/types/`.
- **Comments:** lowercase prose that explains the why. JSDoc headers on classes carry `@author deprojected` and `@since dd.mm.yyyy`.
- **Tests** use the global `describe/it/expect`, do not import them from `vitest`.
- **Commits:** directly on `main`, with the account `deprojected` only. Messages are one long descriptive sentence, or a few, about what changed and why, without `feat:` prefixes.
- Update this file in the same commit when the structure changes.
