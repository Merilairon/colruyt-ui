import { persisted } from 'svelte-persisted-store';
import { createSyncedStore } from './syncedStore';
import { getFilters, putFilters } from '#lib/api/me.ts';

export interface ChangeFilter {
	filterName: string;
	fromPercentage?: number;
	toPercentage?: number;
	category?: string;
}

export const defaultFilters: ChangeFilter[] = [
	{ filterName: '-100% to -50%', fromPercentage: -100, toPercentage: -50 },
	{ filterName: '-50% to -25%', fromPercentage: -50, toPercentage: -25 },
	{ filterName: '-25% to 0%', fromPercentage: -25, toPercentage: 0 }
];

const localFilters = persisted<ChangeFilter[]>('filters', defaultFilters);

const filters = createSyncedStore<ChangeFilter[]>({
	localStore: localFilters,
	get: getFilters,
	put: putFilters,
	isEmpty: (value) => value.length === 0,
	label: 'filters'
});

export default filters;
