# Hikayat Sungai Melaka · Living 3D Scroll

An original interactive miniature riverfront in Three.js, TypeScript and Vite.
The scenery, signs, water, sky and ambient audio are generated locally. The two
typefaces are bundled with the app.

## Run locally

Use Node.js 22.12 or newer and a browser with WebGL 2 and hardware acceleration.

```sh
npm ci
npm run dev
```

`npm run build` type-checks the source and creates a production build in `dist/`.
Use `npm run preview` to serve that build locally.

## Explore

- Drag on the river, swipe, hold A or D, or scrub the lower timeline to pan.
- Use the five illustrated buttons or number keys 1–5 to visit a chapter.
- Use the mouse wheel, pinch, or press + and − to zoom. Double-click to switch views. Press 0 to reset zoom.
- Click or drag the upper slider between Pagi, Senja and Malam.
- Enable the speaker to start the Web Audio soundscape. Birds are more active in daylight. The grill, kompang and cups grow louder as you approach each scene.

## Rendering

The scene is built in world coordinates with the river along X and height along Y.
Small static meshes share vertex-colored geometry in local batches. The renderer
caches color and depth for stationary buildings and streets. Animated objects
use the same depth buffer to pass behind scenery. A planar reflection feeds a
flowing water shader, followed by a focus and bloom pass with ACES tone mapping.
The render resolution is capped at 3.5 million pixels to control GPU memory use.
