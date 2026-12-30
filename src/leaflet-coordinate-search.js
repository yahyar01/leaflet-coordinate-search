import { Control, DomEvent, Marker } from 'leaflet';

const WGS84 = { code: 'EPSG:4326', name: 'WGS 84' };

const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
	'stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="6"/>' +
	'<path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg>';

const LABELS = {
	title: 'Search by coordinates',
	crs: 'Coordinate system',
	x: 'X (easting)',
	y: 'Y (northing)',
	lon: 'Longitude',
	lat: 'Latitude',
	submit: 'Search',
	invalid: 'Invalid coordinates'
};

const isGeographic = crs => crs.code === 'EPSG:4326' || /\+proj=longlat/.test(crs.def || '');

// Accepts "500000", "500 000" and "-5,4". Returns NaN for anything else.
const toNumber = (value) => {
	const text = String(value).replace(/\s/g, '').replace(',', '.');
	return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(text) ? Number(text) : NaN;
};

const element = (tag, className, parent, props) => {
	const el = Object.assign(document.createElement(tag), props);
	el.className = className;
	parent?.appendChild(el);
	return el;
};

export class CoordinateSearch extends Control {
	constructor(options = {}) {
		super();
		this.options = {
			position: 'topright',
			crs: [WGS84],
			defaultCrs: null,
			proj4: null,
			zoom: 16,
			showMarker: true,
			...options,
			labels: { ...LABELS, ...options.labels }
		};
		if (!this.options.crs.length) {
			throw new Error('CoordinateSearch: "crs" must contain at least one system');
		}
		this._crs = this._findCrs(this.options.defaultCrs || this.options.crs[0].code);
	}

	onAdd(map) {
		this._map = map;
		const { labels, crs } = this.options;
		const container = element('div', 'leaflet-bar leaflet-control leaflet-coordinate-search');

		this._toggle = element('button', 'leaflet-coordinate-search-toggle', container, {
			type: 'button', title: labels.title, innerHTML: ICON
		});
		this._toggle.setAttribute('aria-label', labels.title);
		this._toggle.setAttribute('aria-expanded', 'false');
		this._toggle.addEventListener('click', () => (this._form.hidden ? this.open() : this.close()));

		this._form = element('form', 'leaflet-coordinate-search-form', container, {
			hidden: true, noValidate: true
		});

		if (crs.length > 1) {
			this._select = element('select', 'leaflet-coordinate-search-crs', this._form);
			this._select.setAttribute('aria-label', labels.crs);
			crs.forEach((item) => {
				element('option', '', this._select, { value: item.code, textContent: item.name || item.code });
			});
			this._select.value = this._crs.code;
			this._select.addEventListener('change', () => {
				this._crs = this._findCrs(this._select.value);
				this._x.value = this._y.value = '';
				this._updateFields();
			});
		}

		this._x = element('input', 'leaflet-coordinate-search-x', this._form, { type: 'text', inputMode: 'decimal' });
		this._y = element('input', 'leaflet-coordinate-search-y', this._form, { type: 'text', inputMode: 'decimal' });
		element('button', 'leaflet-coordinate-search-submit', this._form, { type: 'submit', textContent: labels.submit });
		this._error = element('div', 'leaflet-coordinate-search-error', this._form, { hidden: true });
		this._error.setAttribute('role', 'alert');
		this._updateFields();

		this._form.addEventListener('submit', (e) => {
			e.preventDefault();
			this.search(this._x.value, this._y.value);
		});
		container.addEventListener('keydown', (e) => {
			e.stopPropagation();
			if (e.key === 'Escape') { this.close(); this._toggle.focus(); }
		});

		DomEvent.disableClickPropagation(container);
		DomEvent.disableScrollPropagation(container);
		return container;
	}

	onRemove() {
		this.clear();
	}

	open() {
		this._form.hidden = false;
		this._toggle.setAttribute('aria-expanded', 'true');
		this._x.focus();
		return this;
	}

	close() {
		this._form.hidden = true;
		this._toggle.setAttribute('aria-expanded', 'false');
		this._error.hidden = true;
		return this;
	}

	clear() {
		this._marker?.remove();
		this._marker = null;
		return this;
	}

	// x is the easting or longitude, y the northing or latitude.
	// Returns the LatLng found, or null if the input is invalid.
	search(x, y, code = this._crs.code) {
		const crs = this._findCrs(code);
		const nx = toNumber(x), ny = toNumber(y);
		const latlng = this._toLatLng(nx, ny, crs);

		if (!latlng) {
			this._error.textContent = this.options.labels.invalid;
			this._error.hidden = false;
			this._map.fire('coordinatesearch:error', { x, y, crs: crs.code });
			return null;
		}

		this.clear();
		this._map.setView(latlng, this.options.zoom);
		if (this.options.showMarker) {
			const popup = element('div', 'leaflet-coordinate-search-popup', null, {
				textContent: `${crs.name || crs.code} : ${nx}, ${ny}`
			});
			this._marker = new Marker(latlng).addTo(this._map).bindPopup(popup).openPopup();
		}
		this.close();
		this._map.fire('coordinatesearch:found', { latlng, x: nx, y: ny, crs: crs.code });
		return latlng;
	}

	_findCrs(code) {
		const crs = this.options.crs.find(item => item.code === code);
		if (!crs) { throw new Error(`CoordinateSearch: unknown system "${code}"`); }
		if (crs.code !== WGS84.code && !this._proj4()) {
			throw new Error('CoordinateSearch: pass the "proj4" option to use projected systems');
		}
		return crs;
	}

	_proj4() {
		return this.options.proj4 || globalThis.proj4;
	}

	_toLatLng(x, y, crs) {
		if (!Number.isFinite(x) || !Number.isFinite(y)) { return null; }
		let point = [x, y];
		if (crs.code !== WGS84.code) {
			try {
				point = this._proj4()(crs.def || crs.code, 'WGS84', point);
			} catch {
				return null;
			}
		}
		const [lng, lat] = point;
		const valid = Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
		return valid ? { lat, lng } : null;
	}

	_updateFields() {
		const { labels } = this.options;
		const geographic = isGeographic(this._crs);
		[[this._x, geographic ? labels.lon : labels.x], [this._y, geographic ? labels.lat : labels.y]]
			.forEach(([input, label]) => {
				input.placeholder = label;
				input.setAttribute('aria-label', label);
			});
		this._error.hidden = true;
	}
}
