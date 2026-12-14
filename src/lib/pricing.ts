export interface PriceBenefit {
	id?: string | number;
	benefitId?: number;
	benefitAmount?: number | null;
	benefitPercentage?: number | null;
	minLimit?: number | null;
	maxLimit?: number | null;
	limitUnit?: string;
}

export interface Promotion {
	promotionId: string;
	promotionType?: string;
	activeStartDate: string;
	activeEndDate: string;
	topPromo?: boolean;
	benefits?: PriceBenefit[];
	texts?: { text: string }[];
	promotionTexts?: { text: string }[];
	products?: Product[];
}

export interface ProductPrice {
	basicPrice: number;
	quantityPrice?: number;
	quantityPriceQuantity?: string;
	date?: string;
}

export interface PricedProduct {
	promotions?: Promotion[];
	prices?: ProductPrice[];
}

export interface PriceChange {
	priceChangeType: string;
	priceChange: number;
	priceChangePercentage: number;
}

export interface Product extends PricedProduct {
	productId: string;
	name: string;
	LongName: string;
	squareImage: string;
	thumbNail?: string;
	technicalArticleNumber: string;
	topCategoryId?: string;
	topCategoryName?: string;
	priceChanges?: PriceChange[];
	message?: string;
}

export type PriceSource = 'promotion' | 'p2' | 'basic';

export interface EffectivePrice {
	unitPrice: number;
	source: PriceSource;
	promotion?: Promotion;
	benefit?: PriceBenefit;
}

export interface CartLine {
	productId: string;
	product: PricedProduct;
	quantity: number;
}

/** Promotions and P2 pricing never apply to the same product in practice. */
export function isPromotionActive(promotion: Promotion, now: Date = new Date()): boolean {
	const start = new Date(promotion.activeStartDate);
	const end = new Date(promotion.activeEndDate);
	return now >= start && now <= end;
}

export function getActivePromotions(product: PricedProduct, now: Date = new Date()): Promotion[] {
	return (product.promotions ?? []).filter((promotion) => isPromotionActive(promotion, now));
}

/**
 * Whole calendar days between today and the promotion's end date.
 * Returns null when the end date is missing, invalid, or already in the
 * past, so callers can hide the countdown badge.
 */
export function daysRemaining(
	activeEndDate: string | undefined,
	now: Date = new Date()
): number | null {
	if (!activeEndDate) return null;
	const end = new Date(activeEndDate);
	if (Number.isNaN(end.getTime())) return null;
	const endDay = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
	const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
	const days = Math.round((endDay - today) / 86_400_000);
	return days >= 0 ? days : null;
}

export function hasActivePromotion(product: PricedProduct, now: Date = new Date()): boolean {
	return getActivePromotions(product, now).length > 0;
}

/** benefitAmount is expressed in cents; benefitPercentage is expressed as a whole percent (e.g. 20 = 20%). */
function applyBenefit(basicPrice: number, benefit: PriceBenefit): number {
	if (benefit.benefitAmount != null) {
		return basicPrice - benefit.benefitAmount / 100;
	}
	if (benefit.benefitPercentage != null) {
		return basicPrice * (1 - benefit.benefitPercentage / 100);
	}
	return basicPrice;
}

/** Picks the highest qualifying tier so a bigger combined quantity never resolves to a smaller discount. */
function selectBenefit(benefits: PriceBenefit[], quantity: number): PriceBenefit | undefined {
	return benefits
		.filter(
			(benefit) =>
				benefit.minLimit != null &&
				quantity >= benefit.minLimit &&
				(benefit.maxLimit == null || quantity <= benefit.maxLimit)
		)
		.sort((a, b) => (b.minLimit ?? 0) - (a.minLimit ?? 0))[0];
}

/**
 * Sums cart quantities per promotion so "mix and match" promotions (a single promotion spanning
 * several products) are evaluated against the combined quantity rather than a single product's quantity.
 */
export function getPromotionQuantities(
	lines: CartLine[],
	now: Date = new Date()
): Map<string, number> {
	const totals = new Map<string, number>();
	for (const line of lines) {
		for (const promotion of getActivePromotions(line.product, now)) {
			totals.set(promotion.promotionId, (totals.get(promotion.promotionId) ?? 0) + line.quantity);
		}
	}
	return totals;
}

export function getP2Quantity(price: ProductPrice | undefined): number | undefined {
	if (!price?.quantityPriceQuantity) return undefined;
	const quantity = parseInt(price.quantityPriceQuantity, 10);
	return Number.isNaN(quantity) ? undefined : quantity;
}

export interface P2Gap {
	needed: number;
}

export function getP2Gap(product: PricedProduct, quantity: number): P2Gap | undefined {
	const price = product.prices?.[0];
	const threshold = getP2Quantity(price);
	if (threshold === undefined || price?.quantityPrice === undefined) return undefined;
	if (quantity >= threshold) return undefined;
	return { needed: threshold - quantity };
}

export interface EffectivePriceOptions {
	now?: Date;
	/** Combined quantity across all products sharing the same mix-and-match promotion. Defaults to `quantity`. */
	promotionQuantity?: number;
}

export function getEffectivePrice(
	product: PricedProduct,
	quantity: number,
	options: EffectivePriceOptions = {}
): EffectivePrice {
	const { now = new Date(), promotionQuantity = quantity } = options;
	const price = product.prices?.[0];
	const basicPrice = price?.basicPrice ?? 0;

	for (const promotion of getActivePromotions(product, now)) {
		const benefit = selectBenefit(promotion.benefits ?? [], promotionQuantity);
		if (benefit) {
			return {
				unitPrice: Math.max(applyBenefit(basicPrice, benefit), 0),
				source: 'promotion',
				promotion,
				benefit
			};
		}
	}

	const p2Quantity = getP2Quantity(price);
	if (p2Quantity !== undefined && price?.quantityPrice !== undefined && quantity >= p2Quantity) {
		return { unitPrice: price.quantityPrice, source: 'p2' };
	}

	return { unitPrice: basicPrice, source: 'basic' };
}

export interface PromotionGap {
	promotion: Promotion;
	benefit: PriceBenefit;
	needed: number;
}

export function getPromotionGap(
	product: PricedProduct,
	getPromotionQuantity: (promotionId: string) => number | undefined,
	now: Date = new Date()
): PromotionGap | undefined {
	let best: PromotionGap | undefined;
	for (const promotion of getActivePromotions(product, now)) {
		const total = getPromotionQuantity(promotion.promotionId) ?? 0;
		const benefits = promotion.benefits ?? [];
		if (selectBenefit(benefits, total)) continue;
		const nextBenefit = benefits
			.filter(
				(b) =>
					b.minLimit != null && b.minLimit > total && (b.maxLimit == null || total <= b.maxLimit)
			)
			.sort((a, b) => (a.minLimit ?? 0) - (b.minLimit ?? 0))[0];
		if (nextBenefit) {
			const needed = (nextBenefit.minLimit ?? 0) - total;
			if (!best || needed < best.needed) {
				best = { promotion, benefit: nextBenefit, needed };
			}
		}
	}
	return best;
}
