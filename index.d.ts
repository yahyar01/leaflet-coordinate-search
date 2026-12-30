import { Control, ControlOptions, LatLng } from 'leaflet';

export interface CrsDefinition {
	code: string;
	name?: string;
	def?: string;
}

export interface CoordinateSearchOptions extends ControlOptions {
	crs?: CrsDefinition[];
	defaultCrs?: string;
	proj4?: unknown;
	zoom?: number;
	showMarker?: boolean;
	labels?: Partial<Record<'title' | 'crs' | 'x' | 'y' | 'lon' | 'lat' | 'submit' | 'invalid', string>>;
}

export class CoordinateSearch extends Control {
	constructor(options?: CoordinateSearchOptions);
	open(): this;
	close(): this;
	clear(): this;
	search(x: number | string, y: number | string, code?: string): LatLng | { lat: number; lng: number } | null;
}
