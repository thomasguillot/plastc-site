import { defineSite } from 'documentation-site/config';

// The name, the address, the tagline and the port are in family.json, which the other sites have too.
export default defineSite( {
	slug: 'plastc',
	repository: 'https://github.com/thomasguillot/plastc',
	// "only" keeps a browser that forces dark mode from repainting a light design.
	scheme: 'only light',
	social: 'Plastc: A site you want to press, beside a panel with a readout and raised buttons',
	readers: 'For the people who fill the pages, and for those who build on the theme.',
	alone: 'It works without WooCommerce. The shop needs WooCommerce 11.4 or later.',
	license: 'GPL',
	free: true,
	avoid: [ '—' ],
	everything: 'Every style, pattern and template is in the theme.',
	note: 'The companies and products on these pages are made up.',
	menu: { text: 'Styles', href: '/styles/light-and-dark/' },
	sources: {
		plastc: { repository: 'https://github.com/thomasguillot/plastc.git', ref: '1.0.0' },
	},
	demos: [ { blueprint: 'blueprint.json' } ],
	// The static copy of the demo was under /demo/.
	moved: { '/demo': '/', '/demo/*': '/' },
	// What the home page shows of the theme: live parts, and patterns as pictures with the most useful first.
	parts: {
		values: '--k-',
		stage: [
			{ pattern: 'hero-readout', select: [ '.is-style-panel' ] },
			{ pattern: 'parts', select: [ '.wp-block-buttons', '.wp-block-group:has(> .is-style-badge)' ] },
			{ pattern: 'stats', select: [ '.wp-block-columns:has(> .is-style-lcd), .wp-block-columns:has(.is-style-lcd)' ] },
			{ pattern: 'notice', select: [ '.is-style-alert', '.is-style-alert-danger' ] },
		],
		pictures: [
			{ pattern: 'feature-rows', text: 'One claim a row, with a panel that shows it.', href: '/patterns/page-sections/' },
			{ pattern: 'plans', text: 'Plans in one panel, each with its price on a readout.', href: '/patterns/page-sections/' },
			{ pattern: 'stats', text: 'Your figures on readouts, above the table they come from.', href: '/patterns/page-sections/' },
			{ pattern: 'compare', text: 'Set the choices side by side.', href: '/patterns/page-sections/' },
			{ pattern: 'questions', text: 'Questions that open in place.', href: '/patterns/page-sections/' },
			{ pattern: 'quotes', text: 'Three short quotes, parted by fine lines.', href: '/patterns/page-sections/' },
		],
	},
	docs: [
		{
			title: 'Getting started',
			pages: [
				{ text: 'Install Plastc', href: '/getting-started/install/', doc: 'getting-started/install.md', keywords: 'download upload activate requirements demo' },
				{ text: 'Name your site', href: '/getting-started/name-your-site/', doc: 'getting-started/name-your-site.md', keywords: 'title tagline logo icon' },
				{ text: 'Make a home page', href: '/getting-started/home-page/', doc: 'getting-started/home-page.md', keywords: 'homepage static front page' },
				{ text: 'Set up your menu', href: '/getting-started/menu/', doc: 'getting-started/menu.md', keywords: 'navigation links' },
				{ text: 'Publish your first post', href: '/getting-started/first-post/', doc: 'getting-started/first-post.md', keywords: 'picture category blog' },
			],
		},
		{
			title: 'Guides',
			pages: [
				{ text: 'Build a page', href: '/guides/build-a-page/', doc: 'guides/build-a-page.md', keywords: 'patterns sections change' },
				{ text: 'The list of posts', href: '/guides/list-of-posts/', doc: 'guides/list-of-posts.md', keywords: 'blog archive search' },
				{ text: 'Your logo', href: '/guides/logo/', doc: 'guides/logo.md', keywords: 'size readable dark' },
				{ text: 'Header', href: '/guides/header/', doc: 'guides/header.md', keywords: 'shop buttons search menu' },
				{ text: 'Footer', href: '/guides/footer/', doc: 'guides/footer.md', keywords: 'credit links' },
				{ text: 'Small screens', href: '/guides/small-screens/', doc: 'guides/small-screens.md', keywords: 'mobile phone menu overlay' },
				{ text: 'Templates', href: '/guides/templates/', doc: 'guides/templates.md', keywords: 'layout single archive page' },
				{ text: 'Common problems', href: '/guides/troubleshooting/', doc: 'guides/troubleshooting.md', keywords: 'help fix wrong' },
				{ text: 'Accessibility', href: '/guides/accessibility/', doc: 'guides/accessibility.md', keywords: 'wcag contrast keyboard screen reader' },
			],
		},
		{
			title: 'Styles',
			pages: [
				{ text: 'Light and dark', href: '/styles/light-and-dark/', doc: 'styles/light-and-dark.md', keywords: 'mode night day' },
				{ text: 'Colors', href: '/styles/colors/', doc: 'styles/colors.md', keywords: 'palette housing signal ink' },
				{ text: 'Buttons', href: '/styles/buttons/', doc: 'styles/buttons.md', keywords: 'signal go quiet danger pressed' },
				{ text: 'Block styles', href: '/styles/block-styles/', doc: 'styles/block-styles.md', keywords: 'panel well lcd readout badge timeline' },
			],
		},
		{
			title: 'Patterns',
			pages: [
				{ text: 'Page sections', href: '/patterns/page-sections/', doc: 'patterns/page-sections.md', keywords: 'hero plans feature rows key figures questions quotes' },
				{ text: 'Shop sections', href: '/patterns/shop-sections/', doc: 'patterns/shop-sections.md', keywords: 'product hero sale reviews categories' },
			],
		},
		{
			title: 'Shop',
			pages: [
				{ text: 'Open your shop', href: '/shop/open-your-shop/', doc: 'shop/open-your-shop.md', keywords: 'woocommerce install product live' },
				{ text: 'The catalog', href: '/shop/catalog/', doc: 'shop/catalog.md', keywords: 'shop page category filters' },
				{ text: 'Product pages', href: '/shop/product-page/', doc: 'shop/product-page.md', keywords: 'price options gallery specifications' },
				{ text: 'Cart, checkout and account', href: '/shop/cart-and-checkout/', doc: 'shop/cart-and-checkout.md', keywords: 'order payment my account' },
			],
		},
		{
			title: 'Developers',
			pages: [
				{ text: 'How the theme is built', href: '/developers/structure/', doc: 'developers/structure.md', keywords: 'files scripts generated' },
				{ text: 'Add a style', href: '/developers/add-a-style/', doc: 'developers/add-a-style.md', keywords: 'variation colors contrast' },
				{ text: 'Make a child theme', href: '/developers/child-theme/', doc: 'developers/child-theme.md', keywords: 'css functions override' },
				{ text: 'Add a pattern to the theme', href: '/developers/new-pattern/', doc: 'developers/new-pattern.md', keywords: 'section blocks build test' },
			],
		},
		{
			title: 'Project',
			pages: [
				{ text: 'Contribute', href: '/contribute/', doc: 'CONTRIBUTING.md', keywords: 'bug issue pull request help' },
				{ text: 'Changelog', href: '/changelog/', doc: '../readme.txt', keywords: 'version release' },
			],
		},
	],
} );
