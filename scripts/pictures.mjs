// Takes the pictures of the documentation, on throwaway sites with the demo content of the theme in sources/.
// Needs a browser once: npx playwright-core install chromium. A name or two limits it, such as "shop- logo-1".
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { root } from 'documentation-site/config';
import { folderOf } from 'documentation-site/files';
import { api, close, editor, finish, open, origin, show, visit } from 'documentation-site/playground';

const theme = folderOf( 'plastc' );
const out = join( root, 'images' );
const only = process.argv.slice( 2 );
const failed = [];
mkdirSync( out, { recursive: true } );

const wanted = ( name ) => ! only.length || only.some( ( word ) => name.startsWith( word ) );

async function picture( name, task ) {
	if ( ! wanted( name ) ) {
		return;
	}
	const type = name.endsWith( '.jpg' ) && { type: 'jpeg', quality: 86 };
	try {
		await task( { path: join( out, name ), ...type } );
		console.log( name );
	} catch ( error ) {
		failed.push( name );
		console.error( name + ': ' + String( error ).split( '\n' ).slice( 0, 4 ).join( ' ' ) );
	}
}

/* Sites */

const run = ( command ) => ( { step: 'wp-cli', command } );
const php = ( code ) => ( { step: 'runPHP', code: '<?php require "/wordpress/wp-load.php"; ' + code } );
const plugin = ( slug ) => ( { step: 'installPlugin', pluginData: { resource: 'wordpress.org/plugins', slug }, options: { activate: true } } );
const demo = ( file ) => run( `wp eval-file /wordpress/wp-content/themes/plastc/demo/${ file }` );
const password = randomUUID();

const start = ( steps ) => open( [
	{ step: 'activateTheme', themeFolderName: 'plastc' },
	plugin( 'simple-local-avatars' ),
	...steps,
], [ [ theme, 'themes/plastc' ] ] );

// The person who is signed in, under the name and photo of the first demo author.
const persona = php( 'require_once ABSPATH . "wp-admin/includes/admin.php"; wp_set_current_user( 1 ); wp_update_user( array( "ID" => 1, "display_name" => "Nora Quist", "nickname" => "Nora Quist", "first_name" => "Nora", "last_name" => "Quist" ) ); $copy = wp_tempnam(); copy( "/wordpress/wp-content/themes/plastc/demo/media/avatars/nora-quist.jpg", $copy ); $GLOBALS["simple_local_avatars"]->assign_new_user_avatar( media_handle_sideload( array( "name" => "nora-portrait.jpg", "tmp_name" => $copy ) ), 1 );' );

/* Visitors and editors */

const DESKTOP = [ 1200, 900, 1.75 ];
// The narrowest window that still has the whole menu, so that its words are as large as they can be.
const HEADER = [ 1024, 900, 2 ];
const PHONE = [ 390, 844, 1.5 ];
const WINDOW = [ 1200, 800, 2 ];

/** A page as somebody who is not signed in sees it. */
const reader = ( size, task ) => visit( ...size, async ( page, context ) => {
	await context.clearCookies();
	await context.addCookies( [ { name: 'playground_auto_login_already_happened', value: '1', url: origin } ] );
	return task( page, context );
} );

const seen = ( name, path, task, size = DESKTOP ) => picture( name, ( file ) => reader( size, async ( page ) => {
	await show( page, path );
	await task( page, file );
} ) );

const quiet = ( page ) => page.addStyleTag( { content: '.components-snackbar-list,.notice,.update-nag{display:none!important}' } );

const edited = ( name, path, task, size = WINDOW ) => picture( name, ( file ) => visit( ...size, async ( page ) => {
	await editor( page, path );
	await quiet( page );
	await task( page, file );
} ) );

/** The area from the top of one element to the bottom of another. */
async function between( page, file, first, last, { x = 0, width, above = 24, below = 24 } = {} ) {
	const top = await first.boundingBox();
	const bottom = await last.boundingBox();
	const scroll = await page.evaluate( () => window.scrollY );
	const y = Math.max( 0, top.y + scroll - above );
	await page.screenshot( { ...file, fullPage: true, clip: { x, y, width: width ?? page.viewportSize().width, height: bottom.y + bottom.height + scroll + below - y } } );
}

/** An element that reaches its own edges, with room around it. */
async function framed( page, file, element ) {
	await element.evaluate( ( item ) => Object.assign( item.style, { paddingLeft: '32px', paddingRight: '32px' } ) );
	await element.screenshot( file );
}

// The shadows of the header buttons would reach into a picture of what is under them.
const hideHeader = ( page ) => page.addStyleTag( { content: 'header{visibility:hidden}' } );

/** Runs a task with the REST API of a signed in editor. */
const manage = ( task ) => visit( 1200, 800, 1, async ( page ) => {
	await editor( page, '/wp-admin/post-new.php' );
	return task( ( path, method, data ) => api( page, path, method, data ), page );
} );

/** A published page holding some blocks, for as long as a task takes. */
async function sample( call, content, task, data = {} ) {
	const { id, link } = await call( '/wp/v2/pages', 'POST', { title: 'Sample', status: 'publish', content, ...data } );
	try {
		await task( new URL( link ).pathname );
	} finally {
		await call( `/wp/v2/pages/${ id }?force=true`, 'DELETE' );
	}
}

const pattern = ( slug ) => `<!-- wp:group {"anchor":"shot","align":"full","layout":{"type":"constrained"}} --><div class="wp-block-group alignfull" id="shot"><!-- wp:pattern {"slug":"plastc/${ slug }"} /--></div><!-- /wp:group -->`;

async function patterns( call, shown ) {
	for ( const [ name, slug ] of shown ) {
		if ( wanted( name ) ) {
			await sample( call, pattern( slug ), ( path ) => seen( name, path, async ( page, file ) => {
				if ( slug === 'questions' && ! await page.locator( '#shot details[open]' ).count() ) {
					await page.locator( '#shot summary' ).first().click();
				}
				if ( slug === 'shop-reviews' ) {
					await page.locator( '#shot .wc-block-review-list-item__text' ).first().waitFor();
					await page.waitForTimeout( 1500 );
				}
				await hideHeader( page );
				await page.locator( '#shot' ).screenshot( file );
			}, [ 1200, 900, 1.5 ] ), { template: 'page-no-title' } );
		}
	}
}

/* Editor helpers */

async function sidebar( page, tab ) {
	const button = page.getByRole( 'button', { name: 'Settings', exact: true } ).first();
	if ( await button.getAttribute( 'aria-pressed' ) === 'false' ) {
		await button.click();
		await page.waitForTimeout( 500 );
	}
	const side = page.locator( '.interface-complementary-area' );
	if ( tab ) {
		await side.getByRole( 'tab', { name: tab, exact: true } ).click();
		await page.waitForTimeout( 500 );
	}
	return side;
}

const select = ( page, name, key ) => page.evaluate( ( [ type, value ] ) => {
	const store = window.wp.data.select( 'core/block-editor' );
	const id = store.getClientIdsWithDescendants().find( ( item ) => store.getBlockName( item ) === type && ( ! value || JSON.stringify( store.getBlockAttributes( item ) ).includes( value ) ) );
	window.wp.data.dispatch( 'core/block-editor' ).selectBlock( id );
}, [ name, key ] );

const canvas = ( page ) => page.frameLocator( 'iframe[name="editor-canvas"]' );

async function insert( page, ...names ) {
	await page.getByRole( 'button', { name: 'Block Inserter', exact: true } ).click();
	await page.getByRole( 'tab', { name: 'Patterns' } ).click();
	await page.getByRole( 'tab', { name: 'Plastc', exact: true } ).click();
	await page.waitForTimeout( 2000 );
	for ( const name of names ) {
		await page.getByRole( 'option', { name, exact: true } ).click();
		await page.waitForTimeout( 1500 );
	}
}

/* A new site */

async function fresh() {
	await start( [
		persona,
		php( 'update_option( "blogname", "Harbor Works" ); update_option( "permalink_structure", "/%postname%/" );' ),
	] );

	await picture( 'install-1.png', ( file ) => visit( 1100, 800, 2, async ( page ) => {
		await page.goto( origin + '/wp-admin/theme-install.php?browse=popular' );
		await quiet( page );
		await page.addStyleTag( { content: '#wpadminbar,#screen-meta-links,.theme-browser,.wp-filter{display:none!important}' } );
		await page.getByRole( 'button', { name: 'Upload Theme' } ).click();
		await page.locator( '#themezip' ).setInputFiles( { name: 'plastc.zip', mimeType: 'application/zip', buffer: Buffer.from( 'PK' ) } );
		await page.evaluate( () => document.activeElement.blur() );
		await page.waitForTimeout( 800 );
		await between( page, file, page.locator( '.wrap > h1' ), page.locator( '.wp-upload-form' ), { x: 160, width: 940, above: 16, below: 24 } );
	} ) );
	await seen( 'install-2.jpg', '/', async ( page, file ) => {
		await page.screenshot( { ...file, fullPage: true } );
	} );

	await edited( 'home-page-1.png', '/wp-admin/post-new.php?post_type=page', async ( page, file ) => {
		await canvas( page ).getByRole( 'textbox', { name: 'Add title' } ).fill( 'Home' );
		await insert( page );
		await page.waitForTimeout( 5000 );
		await page.screenshot( file );
	} );

	if ( wanted( 'menu-1' ) || wanted( 'home-page-2' ) ) {
		await manage( async ( call ) => {
			await call( '/wp/v2/pages/2?force=true', 'DELETE' );
			const ids = {};
			for ( const [ order, title ] of [ 'Home', 'Work', 'Journal', 'About', 'Contact' ].entries() ) {
				const content = title === 'Home' ? '<!-- wp:pattern {"slug":"plastc/hero-readout"} /--><!-- wp:pattern {"slug":"plastc/call-panel"} /-->' : '';
				ids[ title ] = ( await call( '/wp/v2/pages', 'POST', { title, content, status: 'publish', menu_order: order } ) ).id;
			}
			await call( '/wp/v2/settings', 'POST', { show_on_front: 'page', page_on_front: ids.Home, page_for_posts: ids.Journal } );
		} );
		await seen( 'home-page-2.jpg', '/', async ( page, file ) => {
			await between( page, file, page.locator( 'header' ).first(), page.locator( 'main .wp-block-group.is-style-panel' ).last(), { above: 0, below: 40 } );
		} );
		await picture( 'menu-1.png', ( file ) => visit( ...WINDOW, async ( page ) => {
			await editor( page, '/wp-admin/site-editor.php?p=/navigation' );
			await quiet( page );
			await page.getByRole( 'button', { name: 'Actions' } ).first().click();
			await page.getByRole( 'menuitem', { name: 'Edit', exact: true } ).click();
			await page.waitForTimeout( 5000 );
			await quiet( page );
			const settings = page.getByRole( 'button', { name: 'Settings', exact: true } ).first();
			if ( await settings.getAttribute( 'aria-pressed' ) === 'true' ) {
				await settings.click();
			}
			await select( page, 'core/page-list' );
			await page.waitForTimeout( 1500 );
			const list = await canvas( page ).locator( '.wp-block-page-list' ).boundingBox();
			await page.screenshot( { ...file, clip: { x: 0, y: list.y - 90, width: 720, height: list.height + 130 } } );
		} ) );
	}
	await close();
}

/* The demo site */

async function studio() {
	await start( [ demo( 'seed.php' ), persona ] );

	await edited( 'name-your-site-1.png', '/wp-admin/site-editor.php?p=/identity', async ( page, file ) => {
		await page.waitForTimeout( 5000 );
		await page.screenshot( file );
	} );
	await seen( 'menu-2.jpg', '/work/', async ( page, file ) => {
		await page.locator( 'header' ).first().screenshot( file );
	}, HEADER );
	await seen( 'first-post-2.jpg', '/ferry-timetable/', async ( page, file ) => {
		await between( page, file, page.locator( 'header' ).first(), page.locator( '.plastc-cover' ), { above: 0, below: 32 } );
	} );
	await seen( 'list-of-posts-1.jpg', '/journal/', async ( page, file ) => {
		await between( page, file, page.locator( 'header' ).first(), page.locator( 'main .wp-block-post-template > li' ).nth( 2 ), { above: 0, below: 0 } );
	} );
	await seen( 'list-of-posts-2.jpg', '/ferry-timetable/', async ( page, file ) => {
		await between( page, file, page.locator( '.plastc-post-nav' ), page.locator( '.plastc-more li' ).last() );
	} );
	await seen( 'footer-1.jpg', '/about/', async ( page, file ) => {
		await page.locator( 'footer' ).last().screenshot( file );
	} );
	await seen( 'small-screens-1.jpg', '/journal/', async ( page, file ) => {
		await page.screenshot( file );
	}, PHONE );

	await picture( 'first-post-1.png', ( file ) => manage( async ( call ) => {
		const [ author ] = await call( '/wp/v2/users?slug=nora-quist' );
		const [ category ] = await call( '/wp/v2/categories?search=Studio' );
		const [ image ] = await call( '/wp/v2/media?search=studio' );
		const content = [ 'We moved the studio one floor down, to the room with the north windows. The desks went in on a Friday, and by Monday the plotter was running again.', 'The light is even all day, which matters when two people are arguing about a shade of gray. There is also a kettle that nobody has to queue for.', 'Come by on a weekday afternoon. The door on Pier Street is open, and the stairs are shorter than they were.' ].map( ( text ) => `<!-- wp:paragraph --><p>${ text }</p><!-- /wp:paragraph -->` ).join( '' );
		const { id } = await call( '/wp/v2/posts', 'POST', { title: 'We have moved downstairs', content, excerpt: 'Same building, better windows, and a kettle that nobody has to queue for.', author: author.id, categories: [ category.id ], featured_media: image.id, status: 'draft' } );
		await visit( ...WINDOW, async ( page ) => {
			await editor( page, `/wp-admin/post.php?post=${ id }&action=edit` );
			await quiet( page );
			await sidebar( page, 'Post' );
			await page.waitForTimeout( 3000 );
			await page.screenshot( file );
		} );
		await call( `/wp/v2/posts/${ id }?force=true`, 'DELETE' );
	} ) );

	await edited( 'build-a-page-1.png', '/wp-admin/post-new.php?post_type=page', async ( page, file ) => {
		await canvas( page ).getByRole( 'textbox', { name: 'Add title' } ).fill( 'Visit us' );
		await insert( page, 'Call to action panel' );
		await page.addStyleTag( { content: '.block-editor-block-popover{display:none!important}' } );
		await page.getByRole( 'button', { name: 'Block Inserter', exact: true } ).click();
		await sidebar( page, 'Block' );
		await page.getByRole( 'button', { name: 'Edit pattern' } ).first().waitFor();
		await page.waitForTimeout( 2500 );
		await page.screenshot( { ...file, clip: { x: 0, y: 0, width: 1200, height: 800 } } );
	} );
	await edited( 'build-a-page-2.png', '/wp-admin/post-new.php?post_type=page', async ( page, file ) => {
		await canvas( page ).getByRole( 'textbox', { name: 'Add title' } ).fill( 'Visit us' );
		const side = await sidebar( page, 'Page' );
		await side.getByRole( 'button', { name: 'Edit Template' } ).click();
		await page.waitForTimeout( 800 );
		await page.locator( '.components-popover' ).getByRole( 'combobox' ).click();
		await page.waitForTimeout( 500 );
		await page.getByRole( 'option', { name: 'Page, no title' } ).hover();
		await page.waitForTimeout( 500 );
		await page.screenshot( { ...file, clip: { x: 540, y: 60, width: 660, height: 500 } } );
	} );

	await picture( 'logo-1.png', ( file ) => manage( async ( call, admin ) => {
		const { site_logo: logo } = await call( '/wp/v2/settings' );
		const wordmark = await visit( 520, 120, 1, async ( page ) => {
			await page.setContent( '<body style="margin:0;background:transparent;width:520px;height:120px;display:flex;align-items:center;gap:22px;font:700 62px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:-0.03em;color:#26262a;white-space:nowrap"><span style="width:84px;height:84px;border-radius:22px;background:#b23c0a;box-shadow:inset 0 0 0 20px #b23c0a,inset 0 0 0 42px #fff"></span>halden studio</body>' );
			return ( await page.screenshot( { omitBackground: true } ) ).toString( 'base64' );
		} );
		const id = await admin.evaluate( async ( data ) => {
			const bytes = Uint8Array.from( atob( data ), ( letter ) => letter.charCodeAt( 0 ) );
			const body = new FormData();
			body.append( 'file', new File( [ bytes ], 'halden-studio.png', { type: 'image/png' } ) );
			body.append( 'alt_text', 'Halden Studio' );
			return ( await window.wp.apiFetch( { path: '/wp/v2/media', method: 'POST', body } ) ).id;
		}, wordmark );
		await call( '/wp/v2/settings', 'POST', { site_logo: id } );
		await visit( 1440, 760, 2, async ( page ) => {
			await editor( page, '/wp-admin/site-editor.php?p=/wp_template_part/plastc//header&canvas=edit' );
			await quiet( page );
			await select( page, 'core/site-logo' );
			await sidebar( page, 'Block' );
			await page.waitForTimeout( 1000 );
			const width = page.getByRole( 'spinbutton', { name: 'Image width' } );
			await width.fill( '150' );
			await width.blur();
			await select( page, 'core/site-logo' );
			await page.waitForTimeout( 3000 );
			await page.screenshot( file );
		} );
		await call( '/wp/v2/settings', 'POST', { site_logo: logo } );
		await call( `/wp/v2/media/${ id }?force=true`, 'DELETE' );
	} ) );

	await edited( 'templates-1.png', '/wp-admin/site-editor.php?p=/template', async ( page, file ) => {
		await page.waitForTimeout( 10000 );
		await page.screenshot( file );
	}, [ 1200, 900, 2 ] );
	await edited( 'light-and-dark-1.png', '/wp-admin/site-editor.php?p=/styles', async ( page, file ) => {
		await page.getByRole( 'button', { name: 'Browse styles' } ).click();
		await page.waitForTimeout( 5000 );
		await page.evaluate( () => document.activeElement.blur() );
		await page.screenshot( file );
	} );
	await edited( 'colors-1.png', '/wp-admin/site-editor.php?p=/styles', async ( page, file ) => {
		await page.getByRole( 'button', { name: 'Colors', exact: true } ).click();
		await page.getByRole( 'button', { name: /edit palette/i } ).click();
		await page.waitForTimeout( 1500 );
		const panel = page.getByRole( 'tabpanel' ).filter( { hasText: 'Theme' } ).first();
		const box = await panel.boundingBox();
		const { y } = await page.getByRole( 'heading', { name: 'Styles', exact: true } ).first().boundingBox();
		await page.evaluate( () => document.activeElement.blur() );
		await page.mouse.move( 0, 0 );
		await page.waitForTimeout( 500 );
		await page.screenshot( { ...file, clip: { x: box.x, y: y - 18, width: box.width, height: box.y + box.height + 34 - y } } );
	} );

	const styled = ( name, change ) => picture( name, ( file ) => manage( async ( call, admin ) => {
		const id = await admin.evaluate( () => window.wp.data.resolveSelect( 'core' ).__experimentalGetCurrentGlobalStylesId() );
		await call( '/wp/v2/global-styles/' + id, 'POST', await change( call ) );
		await reader( DESKTOP, async ( page ) => {
			await show( page, '/' );
			await page.screenshot( file );
		} );
		await call( '/wp/v2/global-styles/' + id, 'POST', { styles: {}, settings: {} } );
	} ) );
	await styled( 'light-and-dark-2.jpg', async ( call ) => {
		const variations = await call( '/wp/v2/global-styles/themes/plastc/variations' );
		const { settings, styles } = variations.find( ( { title } ) => title === 'Dark' );
		return { settings, styles };
	} );
	await styled( 'colors-2.jpg', async ( call ) => {
		const { settings } = await call( '/wp/v2/global-styles/themes/plastc' );
		const blue = { signal: '#1d4fa8', 'signal-up': '#2a63c4' };
		return { settings: { color: { palette: { theme: settings.color.palette.theme.map( ( color ) => ( { ...color, color: blue[ color.slug ] ?? color.color } ) ) } } } };
	} );

	if ( [ 'buttons-', 'block-styles-', 'page-sections-' ].some( ( group ) => ! only.length || only.some( ( word ) => word.startsWith( group ) || group.startsWith( word ) ) ) ) {
		await manage( async ( call ) => {
			const button = ( label, style ) => `<!-- wp:button ${ style ? `{"className":"is-style-${ style }"} ` : '' }--><div class="wp-block-button${ style ? ' is-style-' + style : '' }"><a class="wp-block-button__link wp-element-button" href="#">${ label }</a></div><!-- /wp:button -->`;
			const buttons = `<!-- wp:buttons --><div class="wp-block-buttons">${ button( 'Fill' ) }${ button( 'Signal', 'signal' ) }${ button( 'Go', 'go' ) }${ button( 'Quiet', 'quiet' ) }${ button( 'Danger', 'danger' ) }</div><!-- /wp:buttons -->`;
			await sample( call, buttons, ( path ) => seen( 'buttons-1.jpg', path, async ( page, file ) => {
				const boxes = await page.locator( 'main .wp-block-button' ).evaluateAll( ( items ) => items.map( ( item ) => item.getBoundingClientRect().toJSON() ) );
				const x = boxes[ 0 ].x - 24;
				const y = boxes[ 0 ].y - 20;
				await page.screenshot( { ...file, clip: { x, y, width: boxes.at( -1 ).right + 24 - x, height: boxes[ 0 ].height + 40 } } );
			}, [ 700, 500, 2 ] ), { template: 'page-no-title' } );
			await sample( call, pattern( 'parts' ), async ( path ) => {
				const section = ( page, text ) => page.locator( '#shot .plastc-seam-top' ).filter( { hasText: text } ).last();
				await seen( 'block-styles-1.jpg', path, async ( page, file ) => {
					const boxes = page.locator( '#shot .wp-block-columns' ).filter( { has: page.locator( '.wp-block-column.is-style-lcd' ) } ).last();
					await between( page, file, boxes, boxes, { above: 12, below: 12 } );
				}, [ 1200, 900, 1.5 ] );
				await seen( 'block-styles-2.jpg', path, async ( page, file ) => {
					await framed( page, file, section( page, 'Labels:' ) );
				}, [ 900, 900, 1.5 ] );
				await seen( 'block-styles-3.jpg', path, async ( page, file ) => {
					await framed( page, file, section( page, /Lists/ ) );
				}, [ 1200, 900, 1.5 ] );
			}, { template: 'page-no-title' } );
			await patterns( call, [ 'hero-readout', 'feature-rows', 'stats', 'logo-strip', 'quotes', 'plans', 'compare', 'questions', 'call-panel', 'notice' ].map( ( slug, index ) => [ `page-sections-${ index + 1 }.jpg`, slug ] ) );
		} );
	}
	await close();
}

/* The demo shop */

async function shop() {
	await start( [
		{ step: 'installPlugin', pluginData: { resource: 'url', url: 'https://downloads.wordpress.org/plugin/woocommerce.11.4.1.zip' }, options: { activate: true } },
		demo( 'seed.php' ),
		demo( 'seed-shop.php' ),
		demo( 'seed.php' ),
		persona,
		php( `$id = wp_insert_user( array( "user_login" => "marin", "user_pass" => "${ password }", "user_email" => "marin@yourgroovydomain.com", "first_name" => "Marin", "last_name" => "Holt", "display_name" => "Marin Holt", "role" => "customer" ) );
			$order = wc_create_order( array( "customer_id" => $id ) );
			foreach ( array( "dial-timer", "key-rack" ) as $slug ) { $order->add_product( wc_get_product( get_page_by_path( $slug, OBJECT, "product" )->ID ) ); }
			$order->set_payment_method( "bacs" ); $order->calculate_totals(); $order->update_status( "on-hold" );` ),
	] );

	const product = ( call, slug ) => call( '/wc/store/v1/products?slug=' + slug ).then( ( [ found ] ) => found.id );
	const ids = await manage( async ( call ) => ( { timer: await product( call, 'dial-timer' ), clock: await product( call, 'gauge-clock' ) } ) );
	const fill = async ( page, ...products ) => {
		for ( const id of products ) {
			await page.goto( `${ origin }/?add-to-cart=${ id }` );
		}
		// The next page takes the "added to your cart" notices with it.
		await page.goto( origin + '/cart/' );
	};

	await picture( 'header-1.jpg', ( file ) => reader( HEADER, async ( page ) => {
		await fill( page, ids.timer );
		await show( page, '/' );
		await page.waitForTimeout( 1500 );
		await page.locator( 'header' ).first().screenshot( file );
	} ) );
	await seen( 'small-screens-2.jpg', '/shop/', async ( page, file ) => {
		await page.locator( 'header' ).getByRole( 'button', { name: /menu/i } ).click();
		await page.waitForTimeout( 1000 );
		await page.screenshot( file );
	}, PHONE );
	await seen( 'catalog-1.jpg', '/shop/', async ( page, file ) => {
		await between( page, file, page.locator( 'header' ).first(), page.locator( '.wc-block-product-template > li, main ul.products > li' ).nth( 3 ), { above: 0 } );
	} );
	await seen( 'catalog-2.jpg', '/shop/', async ( page, file ) => {
		const price = page.getByRole( 'button', { name: 'Price', exact: true } );
		await price.click();
		await page.waitForTimeout( 1000 );
		const top = await price.boundingBox();
		await page.addStyleTag( { content: '.wc-block-product-template,.wp-block-woocommerce-product-collection{visibility:hidden}' } );
		await page.screenshot( { ...file, clip: { x: 0, y: top.y - 24, width: 1400, height: 190 } } );
	} );
	await seen( 'product-page-1.jpg', '/product/tuner-radio/', async ( page, file ) => {
		await page.locator( 'main .is-style-panel' ).first().screenshot( file );
	} );
	await seen( 'product-page-2.jpg', '/product/dial-timer/', async ( page, file ) => {
		await between( page, file, page.getByRole( 'heading', { name: 'Description' } ), page.locator( '#review_form_wrapper, .wp-block-woocommerce-product-review-form' ).first() );
	} );
	await picture( 'cart-and-checkout-1.jpg', ( file ) => reader( DESKTOP, async ( page ) => {
		await fill( page, ids.timer, ids.clock );
		await show( page, '/shop/' );
		await page.locator( '.wc-block-mini-cart__button' ).click();
		await page.locator( '.wc-block-mini-cart__drawer .wc-block-cart-items' ).waitFor();
		await page.waitForTimeout( 1500 );
		await page.screenshot( file );
	} ) );
	await picture( 'cart-and-checkout-2.jpg', ( file ) => reader( DESKTOP, async ( page ) => {
		await fill( page, ids.timer, ids.clock );
		await show( page, '/checkout/' );
		const place = page.getByRole( 'button', { name: /place order/i } );
		await place.waitFor();
		await page.waitForTimeout( 3000 );
		await between( page, file, page.locator( 'header' ).first(), place, { above: 0, below: 40 } );
	} ) );
	await picture( 'cart-and-checkout-3.jpg', ( file ) => reader( DESKTOP, async ( page ) => {
		await page.goto( origin + '/my-account/' );
		await page.locator( '#username' ).fill( 'marin' );
		await page.locator( '#password' ).fill( password );
		await page.getByRole( 'button', { name: 'Log in' } ).click();
		await page.waitForLoadState( 'networkidle' );
		await show( page, '/my-account/' );
		await hideHeader( page );
		await page.locator( 'main' ).screenshot( file );
	} ) );

	await edited( 'catalog-3.png', '/wp-admin/site-editor.php?p=/wp_template/plastc//archive-product&canvas=edit', async ( page, file ) => {
		await page.waitForTimeout( 5000 );
		await select( page, 'woocommerce/product-filters' );
		await sidebar( page, 'Block' );
		await page.getByRole( 'button', { name: 'Edit pattern' } ).first().click();
		await page.waitForTimeout( 2000 );
		await select( page, 'woocommerce/product-filter-price' );
		const styles = page.locator( '.interface-complementary-area' ).getByRole( 'tab', { name: 'Styles' } );
		if ( await styles.count() ) {
			await styles.click();
		}
		await page.addStyleTag( { content: '.block-editor-block-popover{display:none!important}' } );
		await canvas( page ).locator( '.wp-block-woocommerce-product-filter-price' ).first().evaluate( ( block ) => block.scrollIntoView( { block: 'center' } ) );
		await page.waitForTimeout( 3000 );
		await page.screenshot( file );
	} );

	await manage( async ( call ) => {
		await patterns( call, [ 'shop-hero', 'shop-new-arrivals', 'shop-best-sellers', 'shop-featured', 'shop-categories', 'shop-sale-band', 'shop-reviews', 'shop-shipping' ].map( ( slug, index ) => [ `shop-sections-${ index + 2 }.jpg`, slug ] ) );
		if ( wanted( 'open-your-shop-1' ) ) {
			await sample( call, '<!-- wp:pattern {"slug":"plastc/shop-home"} /-->', async ( path ) => {
				const { page_on_front: before } = await call( '/wp/v2/settings' );
				const [ { id } ] = await call( '/wp/v2/pages?slug=' + path.replaceAll( '/', '' ) );
				await call( '/wp/v2/settings', 'POST', { page_on_front: id } );
				await seen( 'open-your-shop-1.jpg', '/', async ( page, file ) => {
					await page.screenshot( { ...file, fullPage: true, clip: { x: 0, y: 0, width: 1400, height: 1800 } } );
				} );
				await call( '/wp/v2/settings', 'POST', { page_on_front: before } );
			}, { title: 'Store' } );
		}
	} );
	await close();
}

const groups = [
	[ fresh, [ 'install-', 'home-page-', 'menu-1' ] ],
	[ studio, [ 'name-your-site-', 'menu-2', 'first-post-', 'list-of-posts-', 'footer-', 'small-screens-1', 'build-a-page-', 'logo-', 'templates-', 'light-and-dark-', 'colors-', 'buttons-', 'block-styles-', 'page-sections-' ] ],
	[ shop, [ 'header-', 'small-screens-2', 'catalog-', 'product-page-', 'cart-and-checkout-', 'shop-sections-', 'open-your-shop-' ] ],
];
for ( const [ site, names ] of groups ) {
	if ( ! only.length || only.some( ( word ) => names.some( ( name ) => name.startsWith( word ) || word.startsWith( name ) ) ) ) {
		await site();
	}
}
finish( failed );
