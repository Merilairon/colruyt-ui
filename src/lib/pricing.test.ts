import { describe, it, expect } from 'vitest';
import {
	daysRemaining,
	getActivePromotions,
	getEffectivePrice,
	getP2Gap,
	getP2Quantity,
	getPromotionGap,
	getPromotionQuantities,
	hasActivePromotion,
	isPromotionActive
} from './pricing';
import type { CartLine, Promotion } from './pricing';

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
		expect(getEffectivePrice(product, 1, { now })).toEqual({ unitPrice: 2, source: 'basic' });
	});

	it('uses the P2 price for all units once the threshold is reached', () => {
		const product = { prices: [{ basicPrice: 2, quantityPrice: 1.5, quantityPriceQuantity: '3' }] };
		expect(getEffectivePrice(product, 3, { now })).toEqual({ unitPrice: 1.5, source: 'p2' });
		expect(getEffectivePrice(product, 2, { now })).toEqual({ unitPrice: 2, source: 'basic' });
	});

	it('applies a percentage promotion benefit to the basic price', () => {
		const benefit = { minLimit: 2, benefitPercentage: 20 };
		const product = {
			prices: [{ basicPrice: 10 }],
			promotions: [activePromotion({ benefits: [benefit] })]
		};
		expect(getEffectivePrice(product, 2, { now })).toEqual({
			unitPrice: 8,
			source: 'promotion',
			promotion: product.promotions[0],
			benefit
		});
	});

	it('applies a fixed amount promotion benefit (in cents) to the basic price', () => {
		const benefit = { minLimit: 1, benefitAmount: 150 };
		const product = {
			prices: [{ basicPrice: 5 }],
			promotions: [activePromotion({ benefits: [benefit] })]
		};
		expect(getEffectivePrice(product, 1, { now })).toEqual({
			unitPrice: 3.5,
			source: 'promotion',
			promotion: product.promotions[0],
			benefit
		});
	});

	it('does not apply the promotion below its minLimit', () => {
		const product = {
			prices: [{ basicPrice: 10 }],
			promotions: [activePromotion({ benefits: [{ minLimit: 2, benefitPercentage: 20 }] })]
		};
		expect(getEffectivePrice(product, 1, { now })).toEqual({ unitPrice: 10, source: 'basic' });
	});

	it('never lets the promotion price go below zero', () => {
		const benefit = { minLimit: 1, benefitAmount: 500 };
		const product = {
			prices: [{ basicPrice: 1 }],
			promotions: [activePromotion({ benefits: [benefit] })]
		};
		expect(getEffectivePrice(product, 1, { now })).toEqual({
			unitPrice: 0,
			source: 'promotion',
			promotion: product.promotions[0],
			benefit
		});
	});

	it('picks the highest qualifying tier instead of the first matching one', () => {
		const bestBenefit = { minLimit: 3, benefitPercentage: 30 };
		const product = {
			prices: [{ basicPrice: 10 }],
			promotions: [
				activePromotion({
					benefits: [{ minLimit: 2, benefitPercentage: 20 }, bestBenefit]
				})
			]
		};
		expect(getEffectivePrice(product, 3, { now })).toEqual({
			unitPrice: 7,
			source: 'promotion',
			promotion: product.promotions[0],
			benefit: bestBenefit
		});
	});

	it('evaluates the minLimit against the mix-and-match promotionQuantity, not the line quantity', () => {
		const benefit = { minLimit: 2, benefitPercentage: 20 };
		const product = {
			prices: [{ basicPrice: 10 }],
			promotions: [activePromotion({ benefits: [benefit] })]
		};
		expect(getEffectivePrice(product, 1, { now })).toEqual({ unitPrice: 10, source: 'basic' });
		expect(getEffectivePrice(product, 1, { now, promotionQuantity: 2 })).toEqual({
			unitPrice: 8,
			source: 'promotion',
			promotion: product.promotions[0],
			benefit
		});
	});

	it('applies a percentage promotion when the API returns null for optional benefit fields', () => {
		const benefit = {
			minLimit: 2,
			benefitAmount: null,
			benefitPercentage: 50,
			maxLimit: null
		};
		const product = {
			prices: [{ basicPrice: 27.81 }],
			promotions: [activePromotion({ promotionId: '102113COLR', benefits: [benefit] })]
		};
		expect(getEffectivePrice(product, 1, { now, promotionQuantity: 2 })).toEqual({
			unitPrice: 13.905,
			source: 'promotion',
			promotion: product.promotions[0],
			benefit
		});
	});
});

describe('getPromotionQuantities', () => {
	it('sums quantities across different products sharing the same mix-and-match promotion', () => {
		const promotion = activePromotion({ promotionId: 'mix-1' });
		const lines: CartLine[] = [
			{ productId: 'a', product: { promotions: [promotion] }, quantity: 1 },
			{ productId: 'b', product: { promotions: [promotion] }, quantity: 2 }
		];
		expect(getPromotionQuantities(lines, now).get('mix-1')).toBe(3);
	});

	it('keeps separate promotions independent', () => {
		const lines: CartLine[] = [
			{
				productId: 'a',
				product: { promotions: [activePromotion({ promotionId: 'promo-a' })] },
				quantity: 1
			},
			{
				productId: 'b',
				product: { promotions: [activePromotion({ promotionId: 'promo-b' })] },
				quantity: 4
			}
		];
		const totals = getPromotionQuantities(lines, now);
		expect(totals.get('promo-a')).toBe(1);
		expect(totals.get('promo-b')).toBe(4);
	});

	it('ignores inactive promotions', () => {
		const lines: CartLine[] = [
			{
				productId: 'a',
				product: { promotions: [activePromotion({ activeEndDate: '2026-07-01' })] },
				quantity: 5
			}
		];
		expect(getPromotionQuantities(lines, now).size).toBe(0);
	});

	it('reproduces the shopping-list flow: two different products, quantity 1 each, reach the mix-and-match minLimit once enriched with benefits', () => {
		// The bulk products endpoint returns a promotion stub without `benefits`; the shopping list
		// enriches it with the full promotion (fetched separately) before pricing is calculated.
		const promotionStub = activePromotion({ promotionId: '102113COLR', benefits: undefined });
		const fullPromotion = activePromotion({
			promotionId: '102113COLR',
			benefits: [{ minLimit: 2, benefitPercentage: 50 }]
		});

		const productA = { prices: [{ basicPrice: 27.81 }], promotions: [promotionStub] };
		const productB = { prices: [{ basicPrice: 13.99 }], promotions: [promotionStub] };

		function withEnrichedPromotions<T extends { promotions?: Promotion[] }>(product: T): T {
			return {
				...product,
				promotions: product.promotions?.map((p) =>
					p.promotionId === fullPromotion.promotionId ? fullPromotion : p
				)
			};
		}

		const enrichedA = withEnrichedPromotions(productA);
		const enrichedB = withEnrichedPromotions(productB);

		const promotionQuantities = getPromotionQuantities(
			[
				{ productId: 'a', product: enrichedA, quantity: 1 },
				{ productId: 'b', product: enrichedB, quantity: 1 }
			],
			now
		);
		expect(promotionQuantities.get('102113COLR')).toBe(2);

		const effectiveA = getEffectivePrice(enrichedA, 1, {
			now,
			promotionQuantity: promotionQuantities.get('102113COLR')
		});
		expect(effectiveA).toEqual({
			unitPrice: 13.905,
			source: 'promotion',
			promotion: fullPromotion,
			benefit: fullPromotion.benefits![0]
		});
	});
});

describe('getPromotionGap', () => {
	it('returns how many more items are needed to reach the promotion', () => {
		const promotion = activePromotion({
			promotionId: 'promo-1',
			benefits: [{ minLimit: 3, benefitPercentage: 20 }]
		});
		const product = { prices: [{ basicPrice: 10 }], promotions: [promotion] };
		const getQty = (id: string) => (id === 'promo-1' ? 1 : undefined);

		const gap = getPromotionGap(product, getQty, now);
		expect(gap).toEqual({ promotion, benefit: promotion.benefits![0], needed: 2 });
	});

	it('returns undefined once the minimum is reached', () => {
		const promotion = activePromotion({
			promotionId: 'promo-1',
			benefits: [{ minLimit: 2, benefitPercentage: 20 }]
		});
		const product = { prices: [{ basicPrice: 10 }], promotions: [promotion] };
		const getQty = (id: string) => (id === 'promo-1' ? 2 : undefined);

		expect(getPromotionGap(product, getQty, now)).toBeUndefined();
	});

	it('uses the combined mix-and-match quantity to compute the gap', () => {
		const promotion = activePromotion({
			promotionId: 'mix-1',
			benefits: [{ minLimit: 4, benefitPercentage: 25 }]
		});
		const product = { prices: [{ basicPrice: 10 }], promotions: [promotion] };
		const getQty = (id: string) => (id === 'mix-1' ? 2 : undefined);

		const gap = getPromotionGap(product, getQty, now);
		expect(gap).toEqual({ promotion, benefit: promotion.benefits![0], needed: 2 });
	});

	it('picks the promotion with the smallest gap when several are active', () => {
		const nearPromotion = activePromotion({
			promotionId: 'promo-near',
			benefits: [{ minLimit: 2, benefitPercentage: 10 }]
		});
		const farPromotion = activePromotion({
			promotionId: 'promo-far',
			benefits: [{ minLimit: 5, benefitPercentage: 50 }]
		});
		const product = { prices: [{ basicPrice: 10 }], promotions: [farPromotion, nearPromotion] };
		const getQty = (id: string) => (id.startsWith('promo-') ? 1 : undefined);

		const gap = getPromotionGap(product, getQty, now);
		expect(gap?.promotion.promotionId).toBe('promo-near');
		expect(gap?.needed).toBe(1);
	});
});

describe('getP2Gap', () => {
	it('returns how many more items are needed to reach the P2 threshold', () => {
		const product = { prices: [{ basicPrice: 2, quantityPrice: 1.5, quantityPriceQuantity: '3' }] };
		expect(getP2Gap(product, 1)).toEqual({ needed: 2 });
	});

	it('returns undefined when the threshold is already reached', () => {
		const product = { prices: [{ basicPrice: 2, quantityPrice: 1.5, quantityPriceQuantity: '3' }] };
		expect(getP2Gap(product, 3)).toBeUndefined();
		expect(getP2Gap(product, 5)).toBeUndefined();
	});

	it('returns undefined when there is no P2 price', () => {
		const product = { prices: [{ basicPrice: 2, quantityPriceQuantity: '3' }] };
		expect(getP2Gap(product, 1)).toBeUndefined();
	});

	it('returns undefined when there is no P2 threshold', () => {
		const product = { prices: [{ basicPrice: 2 }] };
		expect(getP2Gap(product, 1)).toBeUndefined();
	});
});

describe('daysRemaining', () => {
	it('returns the number of whole days until the end date', () => {
		expect(daysRemaining('2026-08-01', new Date('2026-07-29T00:00:00Z'))).toBe(3);
	});

	it('returns 0 when the promotion ends today', () => {
		expect(daysRemaining('2026-07-29', new Date('2026-07-29T23:59:59Z'))).toBe(0);
	});

	it('returns null when the end date is in the past', () => {
		expect(daysRemaining('2026-07-01', now)).toBeNull();
	});

	it('returns null for a missing end date', () => {
		expect(daysRemaining(undefined, now)).toBeNull();
	});

	it('returns null for an invalid end date', () => {
		expect(daysRemaining('not-a-date', now)).toBeNull();
	});
});
