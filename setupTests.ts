// The /vitest entry both registers the jest-dom matchers on expect and
// augments vitest's Assertion type (vitest 5 requires it for
// toBeInTheDocument/toBeChecked etc. to type-check).
import '@testing-library/jest-dom/vitest';

// jsdom does not implement matchMedia – provide a minimal stub so that
// flowbite-svelte components (which rely on Svelte's MediaQuery reactive class)
// can be imported and rendered during unit tests.
Object.defineProperty(window, 'matchMedia', {
	writable: true,
	value: (query: string) => ({
		matches: false,
		media: query,
		onchange: null,
		addListener: () => {},
		removeListener: () => {},
		addEventListener: () => {},
		removeEventListener: () => {},
		dispatchEvent: () => false
	})
});
