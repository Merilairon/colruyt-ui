import { describe, it, expect } from 'vitest';
import {
	getActivePromotions,
	getEffectivePrice,
	getP2Quantity,
	hasActivePromotion,
	isPromotionActive
} from './pricing';
import type { Promotion } from './pricing';

const now = new Date('2026-07-29T00:00:00Z');

function activePromotion(overrides: Partial<Promotion> = {}): Promotion {
	return {
		promotionId: 'promo-1',
		activeStartDate: '2026-07-01',
		activeEndDate: '2026-08-01',
		benefits: [{ minLimit: 2, benefitPercentage: 20 }],
		...overrides
	};
}

describe('isPromotionActive', () => {
	it('returns true when now is within the active range', () => {
		expect(isPromotionActive(activePromotion(), now)).toBe(true);
	});

	it('returns false when the promotion has expired', () => {
		const expired = activePromotion({ activeEndDate: '2026-07-01' });
		expect(isPromotionActive(expired, now)).toBe(false);
	});

	it('returns false when the promotion has not started yet', () => {
		const upcoming = activePromotion({ activeStartDate: '2026-08-01' });
		expect(isPromotionActive(upcoming, now)).toBe(false);
	});
});

describe('getActivePromotions / hasActivePromotion', () => {
	it('filters out inactive promotions', () => {
		const product = {
			promotions: [activePromotion(), activePromotion({ activeEndDate: '2026-07-01' })]
		};
		expect(getActivePromotions(product, now)).toHaveLength(1);
		expect(hasActivePromotion(product, now)).toBe(true);
	});

	it('returns false when there are no promotions', () => {
		expect(hasActivePromotion({}, now)).toBe(false);
	});
});

describe('getP2Quantity', () => {
	it('parses the quantity price quantity as an integer', () => {
		expect(getP2Quantity({ basicPrice: 1, quantityPriceQuantity: '3' })).toBe(3);
	});

	it('returns undefined when not set or unparsable', () => {
		expect(getP2Quantity({ basicPrice: 1 })).toBeUndefined();
		expect(getP2Quantity({ basicPrice: 1, quantityPriceQuantity: 'n/a' })).toBeUndefined();
	});
});

describe('getEffectivePrice', () => {
	it('uses the basic price when nothing else applies', () => {
		const product = { prices: [{ basicPrice: 2 }] };
		expect(getEffectivePrice(product, 1, now)).toEqual({ unitPrice: 2, source: 'basic' });
	});

	it('uses the P2 price for all units once the threshold is reached', () => {
		const product = { prices: [{ basicPrice: 2, quantityPrice: 1.5, quantityPriceQuantity: '3' }] };
		expect(getEffectivePrice(product, 3, now)).toEqual({ unitPrice: 1.5, source: 'p2' });
		expect(getEffectivePrice(product, 2, now)).toEqual({ unitPrice: 2, source: 'basic' });
	});

	it('applies a percentage promotion benefit to the basic price', () => {
		const product = {
			prices: [{ basicPrice: 10 }],
			promotions: [activePromotion({ benefits: [{ minLimit: 2, benefitPercentage: 20 }] })]
		};
		expect(getEffectivePrice(product, 2, now)).toEqual({
			unitPrice: 8,
			source: 'promotion',
			promotion: product.promotions[0]
		});
	});

	it('applies a fixed amount promotion benefit (in cents) to the basic price', () => {
		const product = {
			prices: [{ basicPrice: 5 }],
			promotions: [activePromotion({ benefits: [{ minLimit: 1, benefitAmount: 150 }] })]
		};
		expect(getEffectivePrice(product, 1, now)).toEqual({
			unitPrice: 3.5,
			source: 'promotion',
			promotion: product.promotions[0]
		});
	});

	it('does not apply the promotion below its minLimit', () => {
		const product = {
			prices: [{ basicPrice: 10 }],
			promotions: [activePromotion({ benefits: [{ minLimit: 2, benefitPercentage: 20 }] })]
		};
		expect(getEffectivePrice(product, 1, now)).toEqual({ unitPrice: 10, source: 'basic' });
	});

	it('never lets the promotion price go below zero', () => {
		const product = {
			prices: [{ basicPrice: 1 }],
			promotions: [activePromotion({ benefits: [{ minLimit: 1, benefitAmount: 500 }] })]
		};
		expect(getEffectivePrice(product, 1, now)).toEqual({
			unitPrice: 0,
			source: 'promotion',
			promotion: product.promotions[0]
		});
	});
});
