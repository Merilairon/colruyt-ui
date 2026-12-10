export const debounce = <Args extends unknown[]>(callback: (...args: Args) => void, wait = 300) => {
	let timeout: ReturnType<typeof setTimeout>;

	return (...args: Args) => {
		clearTimeout(timeout);
		timeout = setTimeout(() => callback(...args), wait);
	};
};
