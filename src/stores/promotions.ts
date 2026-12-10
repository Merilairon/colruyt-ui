import { writable } from 'svelte/store';
import type { Promotion } from '#lib/pricing.ts';

const promotions = writable<Promotion[]>([]);

export default promotions;
