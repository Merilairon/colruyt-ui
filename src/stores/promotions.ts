import { writable } from 'svelte/store';
import type { Promotion } from '$lib/pricing';

const promotions = writable<Promotion[]>([]);

export default promotions;
