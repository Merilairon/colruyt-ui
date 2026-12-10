import { describe, expect, it } from 'vitest';
import { safeImageUrl } from './image';

describe('safeImageUrl', () => {
	it('allows http and https URLs', () => {
		expect(safeImageUrl('http://example.com/img.png')).toBe('http://example.com/img.png');
		expect(safeImageUrl('https://example.com/img.png')).toBe('https://example.com/img.png');
		expect(safeImageUrl('HTTPS://Example.COM/IMG.PNG')).toBe('HTTPS://Example.COM/IMG.PNG');
	});

	it('allows relative URLs', () => {
		expect(safeImageUrl('/images/foo.png')).toBe('/images/foo.png');
		expect(safeImageUrl('./foo.png')).toBe('./foo.png');
		expect(safeImageUrl('../foo.png')).toBe('../foo.png');
		expect(safeImageUrl('foo.png')).toBe('foo.png');
		expect(safeImageUrl('//cdn.example.com/img.png')).toBe('//cdn.example.com/img.png');
	});

	it('blocks file URLs', () => {
		expect(safeImageUrl('file:///path/to/img.png')).toBeUndefined();
		expect(safeImageUrl('FILE://C:/img.png')).toBeUndefined();
	});

	it('blocks other dangerous schemes', () => {
		expect(safeImageUrl('javascript:alert(1)')).toBeUndefined();
		expect(safeImageUrl('vbscript:msgbox(1)')).toBeUndefined();
		expect(safeImageUrl('data:text/html,<script>alert(1)</script>')).toBeUndefined();
	});

	it('returns undefined for empty or missing URLs', () => {
		expect(safeImageUrl('')).toBeUndefined();
		expect(safeImageUrl('   ')).toBeUndefined();
		expect(safeImageUrl(null)).toBeUndefined();
		expect(safeImageUrl(undefined)).toBeUndefined();
	});
});
