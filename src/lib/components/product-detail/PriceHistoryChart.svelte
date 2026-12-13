<script lang="ts">
	import { Chart } from '@flowbite-svelte-plugins/chart';
	import type { ProductPrice } from '#lib/pricing';

	let { prices = [] }: { prices?: ProductPrice[] } = $props();

	function byDate(a: ProductPrice, b: ProductPrice) {
		return new Date(a.date ?? '').getTime() - new Date(b.date ?? '').getTime();
	}

	let options = $derived({
		theme: {
			mode: 'dark' as const
		},
		chart: {
			height: '400px',
			maxWidth: '100%',
			type: 'area' as const,
			fontFamily: 'Inter, sans-serif',
			background: '#475569',
			dropShadow: {
				enabled: false
			},
			toolbar: {
				show: true
			}
		},
		dataLabels: {
			enabled: false
		},
		fill: {
			type: 'gradient' as const,
			gradient: {
				shadeIntensity: 1,
				opacityFrom: 0.7,
				opacityTo: 0.9,
				stops: [0, 90, 100]
			}
		},
		stroke: {
			curve: 'stepline' as const
		},
		tooltip: {
			enabled: true,
			x: {
				show: true
			}
		},
		series: [
			{
				name: 'Price P1',
				data: prices
					.filter((p): p is ProductPrice => !!p)
					.sort(byDate)
					.map((p) => ({ x: p.date ?? '', y: p.basicPrice })),
				color: '#f5782d'
			},
			{
				name: 'Price P2',
				data: prices
					.filter(
						(p): p is ProductPrice & { quantityPrice: number } =>
							!!p && p.quantityPrice !== undefined
					)
					.sort(byDate)
					.map((p) => ({ x: p.date ?? '', y: p.quantityPrice })),
				color: '#f52d5a'
			}
		],
		xaxis: {
			type: 'datetime' as const
		},
		yaxis: {
			min: 0
		}
	});
</script>

<Chart {options} />
