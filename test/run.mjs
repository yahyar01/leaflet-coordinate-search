import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import proj4 from 'proj4';

for (const pkg of ['leaflet-v1', 'leaflet']) {
	const dom = new JSDOM('<div id="map"></div>', { runScripts: 'outside-only', pretendToBeVisual: true });
	const out = await build({
		stdin: {
			contents: "import * as L from 'leaflet'; import { CoordinateSearch } from './src/leaflet-coordinate-search.js'; window.T = { L, CoordinateSearch };",
			resolveDir: '.'
		},
		alias: { leaflet: pkg }, bundle: true, write: false, format: 'iife'
	});
	// jsdom has no ResizeObserver or matchMedia, which Leaflet 2 needs
	dom.window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
	dom.window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
	dom.window.eval(out.outputFiles[0].text);
	const { L, CoordinateSearch } = dom.window.T;
	const map = new L.Map(dom.window.document.getElementById('map')).setView([0, 0], 2);
	const found = [];
	map.on('coordinatesearch:found', e => found.push(e));
	const control = new CoordinateSearch({
		proj4,
		crs: [
			{ code: 'EPSG:4326' },
			{ code: 'EPSG:26191', def: '+proj=lcc +lat_1=33.3 +lat_0=33.3 +lon_0=-5.4 +k_0=0.999625769 +x_0=500000 +y_0=300000 +ellps=clrk80ign +towgs84=31,146,47,0,0,0,0 +units=m +no_defs' }
		]
	}).addTo(map);
	const box = control.getContainer();

	assert.deepEqual({ ...control.search('-5,55', '33.89') }, { lat: 33.89, lng: -5.55 });
	const p = control.search('500 000', '300000', 'EPSG:26191');
	assert.ok(Math.abs(p.lat - 33.2974) < 1e-3 && Math.abs(p.lng + 5.3984) < 1e-3);
	assert.equal(found.length, 2);
	for (const bad of [['', ''], ['12abc', '1'], ['0', '91']]) {
		assert.equal(control.search(...bad, 'EPSG:4326'), null);
	}
	box.querySelector('.leaflet-coordinate-search-toggle').click();
	assert.equal(box.querySelector('form').hidden, false);
	box.querySelector('.leaflet-coordinate-search-x').value = '-5';
	box.querySelector('.leaflet-coordinate-search-y').value = '34';
	box.querySelector('form').dispatchEvent(new dom.window.Event('submit', { cancelable: true }));
	assert.equal(found.length, 3);
	control.remove();
	assert.throws(() => new CoordinateSearch({ crs: [{ code: 'EPSG:26191' }] }), /proj4/);
	console.log(`OK ${pkg} ${L.version || L.default?.version || ''}`);
	dom.window.close();
}
