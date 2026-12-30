import { build } from 'esbuild';
import { copyFile, mkdir } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
await copyFile('src/leaflet-coordinate-search.js', 'dist/leaflet-coordinate-search.esm.js');
await copyFile('src/leaflet-coordinate-search.css', 'dist/leaflet-coordinate-search.css');
await build({
	entryPoints: ['src/global.js'],
	bundle: true,
	format: 'iife',
	outfile: 'dist/leaflet-coordinate-search.js',
	plugins: [{
		name: 'leaflet-global',
		setup(b) {
			b.onResolve({ filter: /^leaflet$/ }, () => ({ path: 'leaflet', namespace: 'global' }));
			b.onLoad({ filter: /.*/, namespace: 'global' }, () => ({ contents: 'module.exports = window.L;' }));
		}
	}]
});
