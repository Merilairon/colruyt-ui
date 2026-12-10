import { writable } from 'svelte/store';
import type { Product } from '$lib/pricing';

const products = writable<Product[]>([]);

export default products;
