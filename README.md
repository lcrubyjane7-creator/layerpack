# Layerpack
A small, dependency-free PNG/JPEG/WebP to layered PSD tool. It is useful when you already have separate transparent images from a rendering tool, an asset pipeline, or your own code and need to hand them to a designer as one editable document.

**[Open Layerpack in your browser](https://lcrubyjane7-creator.github.io/layerpack/)**

**No server, no uploads, no AI layer extraction.** Open `index.html` in a modern browser (the demo artwork is embedded and works offline), add several images, tune the layer order, names, visibility, and opacity, then download the PSD.

![Actual 11-layer demo contents](demo-layers.png)

## How it works

- A deterministic natural filename sort avoids `frame_10` preceding `frame_2`.
- Layers of different dimensions are centered on a canvas sized to the largest width/height; no resizing.
- Transparent margins are trimmed from each stored layer while preserving its original coordinates. Fully transparent layers are kept as a transparent 1×1 patch.
- Native PSD v1 writer: 8-bit RGB + merged alpha, normal blend mode, per-layer opacity and visibility, Unicode layer names plus Pascal fallback, PackBits RLE channel rows, and a separately stored composite.
- Imported images are decoded by the browser; no dependencies or network calls. Loading assets and encoding are limited to 60 layers, 4096 px per side and 64 million total canvas pixels to protect memory.

### Run

```sh
# Local offline
# Open index.html as a file, or serve the folder:
python -m http.server 8000
# Browse http://localhost:8000
```

### Test the encoder

```sh
node test.js
```

The test suite covers 24 PackBits round-trips (constant values, literals, boundaries and mixed runs), natural sort, transparent crop bounds, empty layers, size validation and the PSD header/layer count. The original Night Line example was independently decoded with ImageMagick: 11 layers plus the merged preview. Re-compositing the decoded layers differed from the original preview by at most 2 channel values, due to compositing rounding.

### Scope / limitations

This tool does **not** turn a flattened photo into editable semantic objects, nor does it preserve vector shapes, type, adjustment layers, masks, ICC profiles, custom blend modes, or PSD/PSB input. The file contains regular editable raster layers. Browser hardware and creative app import limits vary. Tested using an independent PSD decoder, not every editor.

### Files

- `index.html`, `style.css`, `app.js`: browser interface
- `codec.js`: standalone, dependency-free binary encoder (also works under Node)
- `demo.js`: embedded original sample artwork
- `test.js`: regression checks

MIT license. Original example artwork is included as demo material under the same license.
