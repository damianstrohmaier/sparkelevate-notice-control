/**
 * Tailwind is compiled into static CSS at build time; nothing is loaded
 * from a CDN in the shipped plugin.
 *
 * - `prefix` and disabled preflight keep the utility classes from
 *   colliding with WP admin styles or other plugins.
 * - The color tokens mirror the approved UI prototype; "kobalt" is the
 *   WordPress admin blue.
 */
module.exports = {
	content: [ './src/**/*.js' ],
	prefix: 'nc-',
	// The plugin lives inside the WP admin, whose stylesheet targets bare
	// elements (button, p, input) and therefore outranks single-class
	// utilities. Marking utilities important is Tailwind's documented
	// answer for embedding into existing CSS and is what keeps the
	// interface looking exactly as designed.
	important: true,
	corePlugins: {
		preflight: false,
	},
	theme: {
		extend: {
			colors: {
				ink: '#111827',
				// Cobalt blue is the plugin's single accent colour. The soft,
				// line and ink variants are tints and shades of it so every
				// highlight in the interface belongs to the same family.
				kobalt: '#0047AB',
				kobaltHover: '#00337A',
				kobaltSoft: '#EEF3FD',
				kobaltLine: '#C2D4F0',
				kobaltInk: '#00306F',
				surface: '#FAFAFA',
				surfaceInfo: '#F4F4F5',
				line: '#E4E4E7',
				info: '#64748B',
				success: '#16A34A',
				danger: '#DC2626',
			},
			fontFamily: {
				// Inter is bundled with the plugin (see src/shared/base.scss).
				// The family name is namespaced so a differently-subsetted
				// "Inter" from another plugin cannot take over.
				sans: [
					'"Notice Control Inter"',
					'-apple-system',
					'BlinkMacSystemFont',
					'"Segoe UI"',
					'Roboto',
					'Oxygen-Sans',
					'Ubuntu',
					'Cantarell',
					'"Helvetica Neue"',
					'sans-serif',
				],
			},
		},
	},
};
