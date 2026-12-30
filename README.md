# Leaflet Coordinate Search

A Leaflet control that moves the map to typed coordinates, in WGS 84 or in any
projected system that [proj4js](https://github.com/proj4js/proj4js) supports.

## Requirements

- Leaflet 1.9 or 2.0 beta
- proj4js 2.x, only for systems other than WGS 84
- A modern browser (desktop or mobile)

## Demo

After enabling GitHub Pages on the `main` branch:
<https://yahyar01.github.io/leaflet-coordinate-search/demo/>

## Install

```sh
npm install leaflet leaflet-coordinate-search proj4
```

```js
import { CoordinateSearch } from 'leaflet-coordinate-search';
import 'leaflet-coordinate-search/style.css';
```

Without a bundler, load `leaflet.css`, `leaflet-coordinate-search.css`, `leaflet.js`,
`proj4.js`, then `leaflet-coordinate-search.js`, and use `new L.Control.CoordinateSearch()`.

## Usage

```js
import proj4 from 'proj4';

new CoordinateSearch({
  proj4,
  crs: [
    { code: 'EPSG:4326', name: 'WGS 84' },
    { code: 'EPSG:32629', name: 'UTM 29N', def: '+proj=utm +zone=29 +datum=WGS84 +units=m +no_defs' }
  ]
}).addTo(map);
```

A selector appears when more than one system is given. You can find `def` strings
on [epsg.io](https://epsg.io). Datum shift parameters vary between sources, so
test your definition against a point whose position you know.

## API

### Options

| Option | Default | Description |
|---|---|---|
| `position` | `'topright'` | Control position |
| `crs` | WGS 84 only | Array of `{ code, name, def }` |
| `defaultCrs` | first of `crs` | Code selected at start |
| `proj4` | `globalThis.proj4` | proj4js function |
| `zoom` | `16` | Zoom level after a search |
| `showMarker` | `true` | Show a marker and popup on the result |
| `labels` | English | `title`, `crs`, `x`, `y`, `lon`, `lat`, `submit`, `invalid` |

### Methods

| Method | Description |
|---|---|
| `search(x, y, code?)` | Moves to the point (x = easting or longitude). Returns `{lat, lng}` or `null`. Call after `addTo` |
| `open()` / `close()` | Shows or hides the form |
| `clear()` | Removes the result marker |

### Events (fired on the map)

| Event | Data |
|---|---|
| `coordinatesearch:found` | `latlng`, `x`, `y`, `crs` |
| `coordinatesearch:error` | `x`, `y`, `crs` |

## Credits

This control started in my [Geoportail](https://github.com/yahyar01/Geoportail) project.
It was rewritten as a plugin with the help of an AI assistant (Claude).

## License

MIT
