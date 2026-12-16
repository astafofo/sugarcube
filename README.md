# Sugarcube

A tiny bento-cake decorating studio for making a personalized birthday treat, then sharing it as an interactive candle-lighting page.

**Live demo:** https://astafofo.github.io/sugarcube/

## Features

- Round or heart-shaped cakes, four cake flavours, and five frosting colours.
- Draw icing with a mouse, stylus, or touch; choose piping thickness and add fruit, sprinkles, and candles.
- Turn the cake stand, undo or redo edits, and personalize the order slip with a name and short message.
- Share the cake through a URL fragment; recipients can light and tap to blow out the candles.
- Download the cake canvas as a PNG. No account, server, or stored personal data.

## Technology

HTML, CSS, vanilla JavaScript, and Canvas 2D. Fredoka and Gaegu are optional free Google Fonts. No build process or packages are required.

## Usage

Open `index.html` in a modern browser or serve this folder as static files. Decorate the cake controls, draw directly on its surface, then choose **Send this cake** to share it. The recipient taps the candle area or uses the accessible candle button to light and blow them out.

## GitHub Pages

Create a public repository and upload the contents of this folder to its `main` branch. In repository **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.

## Limitations

Names, messages, and cake details are encoded in a readable URL fragment, not encrypted. Anyone with the link can inspect them; do not include private information. Large drawings can make a long share link. The PNG export contains the cake canvas, not the surrounding page. Candle interaction uses a button and tap; no microphone is requested or used. Optional fonts require internet access.

## License

MIT License. See [`LICENSE`](LICENSE). Original source and illustrations are copyright (c) 2026 Astafofo.
