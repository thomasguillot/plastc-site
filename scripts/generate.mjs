// Reads the theme and writes what the site states as fact about it, and the design that the site takes from it.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from 'documentation-site/config';
import { collect, folderOf, needFiles } from 'documentation-site/files';
import { palettesOf, stylesOf, themeDesign, themeFacts } from 'documentation-site/wordpress';
import look from '../look.mjs';

needFiles( { plastc: [ 'theme.json', 'style.css', 'readme.txt' ] } );
const folder = folderOf( 'plastc' );
const parts = join( root, 'generated/parts.json' );
const choices = ( first, list ) => ( list.length ? [ first, ...list.map( ( { slug, title } ) => ( { slug, title } ) ) ] : [] );
// The theme says "light", which a browser that forces dark mode overrides.
const onlyLight = ( css ) => css.replace( /(color-scheme[\w-]*: )light\b/g, '$1only light' );
const { save, saveFont, write } = collect();
const design = themeDesign( { folder, look, scheme: 'var(--wp--custom--color-scheme)', prefix: '--k-', parts: existsSync( parts ) ? readFileSync( parts, 'utf8' ) : '', saveFont } );

save( 'styles/look.css', onlyLight( design.look ) );
save( 'styles/choices.css', onlyLight( design.choices ) );
save( 'data/product.json', themeFacts( folder ) );
save( 'data/choices.json', { styles: choices( { slug: 'light', title: 'Light' }, stylesOf( folder ) ), palettes: choices( { slug: 'neutral', title: 'Neutral' }, palettesOf( folder ) ) } );
write( [ 'plastc' ] );
