# Prism — Audio Visualizer

Prism is a polished WebGL audio visualizer that turns a local audio file into an animated 3D frequency-reactive scene. Drop in a track, choose a visual style, and watch the orb, rings, particles, bars, and player UI respond to the music in real time.

The app runs locally in the browser. Audio files are loaded from your device with the Web Audio API and are not uploaded to a server.

## Features

- Local audio file playback
- Drag-and-drop audio loading
- Support for common audio formats such as MP3, WAV, M4A, OGG, AAC, and FLAC when supported by the browser
- Three.js WebGL visualizer with reactive orb deformation, particles, rings, radial bars, and frequency-line UI
- Three visual styles: **Halo**, **Pulse**, and **Void**
- Playback controls for play/pause, seeking, volume, mute, and fullscreen
- Responsive layout for desktop and mobile
- Lightweight Python development server included

## Project Structure

```text
.
├── index.html      # Main page markup and UI structure
├── app.js          # Three.js scene, audio graph, controls, and animation loop
├── styles.css      # Visual design, layout, responsive styles, and UI polish
├── server.py       # Local Python static file server
└── README.md       # Project documentation
```

> Note: If your downloaded files are named `index(1).html` or `app(1).js`, rename them to `index.html` and `app.js` before running the project. The HTML file expects `styles.css` and `app.js` to exist beside it.

## Requirements

- A modern browser with WebGL and Web Audio support
- Python 3, only if you want to use the included local server
- Internet access for the default CDN dependencies:
  - Three.js is imported from jsDelivr
  - Fonts are imported from Google Fonts

The audio itself stays local. The page may still request external JavaScript and font files unless you vendor those dependencies into the repo.

## Running Locally

Clone or download the repo, then start the included Python server:

```bash
python3 server.py
```

Open the local URL shown in the terminal:

```text
http://127.0.0.1:8000
```

You can also use Python's built-in server directly:

```bash
python3 -m http.server 8000
```

Then open:

```text
http://127.0.0.1:8000
```

## Usage

1. Open the app in your browser.
2. Click **Choose audio file** or drag an audio file onto the page.
3. Use the player controls at the bottom to play, pause, seek, change volume, or mute.
4. Use the visual style panel to switch between **Halo**, **Pulse**, and **Void**.
5. Click the fullscreen button for a cleaner visualizer experience.

Keyboard shortcut:

```text
Spacebar = Play / Pause
```

## How It Works

Prism uses an HTML `<audio>` element as the playback source and connects it to the Web Audio API. An `AnalyserNode` samples frequency data in real time. That data drives the Three.js animation loop:

- Low frequencies push the main group scale and core pulse
- Mid frequencies deform the wireframe orb
- Higher frequencies affect particle opacity and motion
- Frequency bins animate the radial bars and the player waveform strip

The visualizer is rendered into a full-screen WebGL canvas, while the interface is layered above it with CSS.

## Customization

### Change the color palettes

Edit the `palette` object in `app.js`:

```js
const palette = {
  halo: { color: 0xc7ff3d, css: "#c7ff3d", rgb: "199, 255, 61", bg: 0x08090d },
  pulse: { color: 0xff5d8f, css: "#ff5d8f", rgb: "255, 93, 143", bg: 0x0b080e },
  void: { color: 0x75d7ff, css: "#75d7ff", rgb: "117, 215, 255", bg: 0x05090e },
};
```

### Change visual intensity

Look inside the `animate()` function in `app.js`. The key values are:

- `bass`
- `mids`
- `highs`
- orb deformation intensity
- particle spread
- bar length scaling

Small changes here can make the visualizer feel calmer, more aggressive, or more music-video-like.

### Make it fully offline

To remove CDN dependencies:

1. Install or download Three.js locally.
2. Replace the CDN import in `app.js` with a local module path.
3. Replace the Google Fonts import in `styles.css` with local fonts or fallback system fonts.

## Browser Notes

Some browsers block audio analysis until the user interacts with the page. Prism initializes the audio graph after a file is selected or playback begins, which keeps it compatible with normal browser autoplay restrictions.

For best results, serve the files over `localhost` instead of opening `index.html` directly from the file system.

## Development Ideas

Possible next upgrades:

- Add preset export/import
- Add microphone input mode
- Add screenshot capture
- Add recording/export for short visualizer clips
- Add beat detection for stronger impact pulses
- Add more visual modes or camera movement presets
- Add a local dependency build step with Vite

## License

Add your preferred license here.

