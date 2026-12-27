# Orvane

An interactive 3D showroom for two cars that don't exist, built with [three.js](https://threejs.org).

![The Orvane Coupé on a mountain road at dusk](docs/preview.jpg)

Scroll to walk around the car, through the open door and into the cabin. Then press **Start the engine** and drive it out of the studio.

There are no 3D model files, textures or environment images in this repository. Both cars, the cabins, the road and the light are drawn in code.

| Nord | Coupé | Cockpit |
| --- | --- | --- |
| ![Nord](docs/nord.jpg) | ![Coupé](docs/coupe.jpg) | ![Cockpit](docs/cockpit.jpg) |

## What you can do

- Switch between the Nord and the Coupé
- Choose paint, wheels, leather and trim; each car remembers its own
- Open the doors, turn the lights on and off, change the cabin's ambient light
- Drive a mountain road at dusk, at night or in the snow, from three cameras

### While driving

| Control | Action |
| --- | --- |
| `Shift`, `W`, `↑`, `Space` or *Hold to accelerate* | Go faster |
| Drag | Look around |
| `Esc` or *Back to the studio* | Return |

## Run it

The page uses ES modules, so it needs a local server. There is nothing to install or build.

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. three.js 0.170 is loaded from jsDelivr and the typefaces from Google Fonts, so you need to be online.

## How it works

```
index.html      page and copy
css/style.css   layout and type
js/light.js     maths, shared uniforms, and the lighting in GLSL
js/nord.js      the Nord: body, cabin, wheels
js/coupe.js     the Coupé: the same method, its own drawing
js/app.js       studio, road, camera, post-processing, controls and sound
```

- **Bodies** are lofted surfaces: a few curves along the car, a section across it. Windows, doors, shut lines and lamps are cut into that surface in the shader.
- **Light** has no light objects. Every material asks the same GLSL functions what it reflects, in the studio or on the road.
- **Picture**: planar reflection, per-pixel motion blur, depth of field, bloom and a sharpening upscale. The resolution adapts to what the device can hold.
- **Sound** is synthesised with the Web Audio API.
- Motion is reduced when the system asks for it.

## Note

Orvane, the Nord and the Coupé are fictional. All figures are illustrative.
