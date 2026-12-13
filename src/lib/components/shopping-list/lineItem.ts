import type { EffectivePrice, P2Gap, Product, PromotionGap } from '#lib/pricing';

/** One rendered shopping-list row: cart item plus its derived pricing data. */
export type LineItem = {
	item: { productId: string; quantity: number };
	product: Product;
	effective: EffectivePrice;
	gap: PromotionGap | undefined;
	p2Gap: P2Gap | undefined;
	basicPrice: number;
	lineTotalBasic: number;
	lineTotal: number;
	savings: number;
};
