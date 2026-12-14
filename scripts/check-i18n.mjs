#!/usr/bin/env node
// i18n regression guard (ROADMAP T3). Fails when:
// 1. a string that was moved to the locale files reappears hardcoded in a
//    .svelte template, or
// 2. the en/fr/nl locale files drift out of key parity.
// Add new rules here when more strings are translated.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

function walk(dir, predicate, acc = []) {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) walk(path, predicate, acc);
		else if (predicate(path)) acc.push(path);
	}
	return acc;
}

// Known-translated strings that must not reappear hardcoded in templates.
// `allow` permits backend-contract comparisons such as
// `product.message === 'Product not found'`, which must stay literal.
const rules = [
	{ pattern: /Manage filters/ },
	{ pattern: /Add new change filter/ },
	{ pattern: /Add a new change filter/ },
	{ pattern: /No products found/ },
	{ pattern: /No results found/ },
	{ pattern: /No promotions found/ },
	{ pattern: /No favourite products found/ },
	{ pattern: /No filters added yet/ },
	{ pattern: /From Percentage must be less than the to Percentage/ },
	{ pattern: /incl\. VAT/ },
	{ pattern: /Add some favourites to see them here/ },
	{ pattern: /Top promo/ },
	{ pattern: /View details for/ },
	{ pattern: /Add to favourites/ },
	{ pattern: /Product not found/, allow: /message (?:===|!==)/ },
	{ pattern: /Promotion not found/, allow: /message (?:===|!==)/ },
	// Bare text nodes that are now locale keys (Back/Close/Reset buttons,
	// screen-reader-only pagination labels).
	{ pattern: /^\s*(Back|Close|Reset)\s*$/, lineBased: true },
	{ pattern: /class="sr-only">\s*(Previous|Next)\s*</ }
];

let failures = 0;

const svelteFiles = walk(join(root, 'src'), (p) => p.endsWith('.svelte'));
for (const file of svelteFiles) {
	const lines = readFileSync(file, 'utf8').split('\n');
	lines.forEach((line, index) => {
		for (const rule of rules) {
			if (!rule.pattern.test(line)) continue;
			if (rule.allow?.test(line)) continue;
			const where = `${file.replace(root, '')}:${index + 1}`;
			console.error(`hardcoded string: ${where} matches ${rule.pattern}`);
			failures++;
		}
	});
}

function flatten(object, prefix = '') {
	return Object.entries(object).flatMap(([key, value]) => {
		const path = prefix ? `${prefix}.${key}` : key;
		return typeof value === 'object' && value !== null ? flatten(value, path) : [path];
	});
}

const locales = {};
for (const locale of ['en', 'fr', 'nl']) {
	locales[locale] = new Set(
		flatten(JSON.parse(readFileSync(join(root, `src/locales/${locale}.json`), 'utf8')))
	);
}
const reference = locales.en;
for (const [locale, keys] of Object.entries(locales)) {
	for (const key of reference) {
		if (!keys.has(key)) {
			console.error(`locale parity: '${key}' is missing from ${locale}.json`);
			failures++;
		}
	}
	for (const key of keys) {
		if (!reference.has(key)) {
			console.error(`locale parity: '${key}' only exists in ${locale}.json`);
			failures++;
		}
	}
}

if (failures > 0) {
	console.error(`\ncheck-i18n: ${failures} problem(s) found.`);
	process.exit(1);
}
console.log('check-i18n: OK');
