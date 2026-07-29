export interface PriceBenefit {
	id?: string | number;
	benefitId?: number;
	benefitAmount?: number;
	benefitPercentage?: number;
	minLimit?: number;
	maxLimit?: number;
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
	priceChanges?: PriceChange[];
	message?: string;
}

export type PriceSource = 'promotion' | 'p2' | 'basic';

export interface EffectivePrice {
	unitPrice: number;
	source: PriceSource;
	promotion?: Promotion;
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

export function hasActivePromotion(product: PricedProduct, now: Date = new Date()): boolean {
	return getActivePromotions(product, now).length > 0;
}

/** benefitAmount is expressed in cents; benefitPercentage is expressed as a whole percent (e.g. 20 = 20%). */
function applyBenefit(basicPrice: number, benefit: PriceBenefit): number {
	if (benefit.benefitAmount !== undefined) {
		return basicPrice - benefit.benefitAmount / 100;
	}
	if (benefit.benefitPercentage !== undefined) {
		return basicPrice * (1 - benefit.benefitPercentage / 100);
	}
	return basicPrice;
}

export function getP2Quantity(price: ProductPrice | undefined): number | undefined {
	if (!price?.quantityPriceQuantity) return undefined;
	const quantity = parseInt(price.quantityPriceQuantity, 10);
	return Number.isNaN(quantity) ? undefined : quantity;
}

export function getEffectivePrice(
	product: PricedProduct,
	quantity: number,
	now: Date = new Date()
): EffectivePrice {
	const price = product.prices?.[0];
	const basicPrice = price?.basicPrice ?? 0;

	for (const promotion of getActivePromotions(product, now)) {
		for (const benefit of promotion.benefits ?? []) {
			if (benefit.minLimit !== undefined && quantity >= benefit.minLimit) {
				return {
					unitPrice: Math.max(applyBenefit(basicPrice, benefit), 0),
					source: 'promotion',
					promotion
				};
			}
		}
	}

	const p2Quantity = getP2Quantity(price);
	if (p2Quantity !== undefined && price?.quantityPrice !== undefined && quantity >= p2Quantity) {
		return { unitPrice: price.quantityPrice, source: 'p2' };
	}

	return { unitPrice: basicPrice, source: 'basic' };
}
