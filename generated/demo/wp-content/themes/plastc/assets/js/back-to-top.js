/**
 * Scrolls to the top when a visitor follows a Back to top link in the footer.
 *
 * The browser makes its own jump first, so the address, the history and the
 * keyboard focus are as without this script. The page then moves over the last
 * two screens only, in the time and along the curve of a large thing that opens.
 */

const LINK = 'footer.wp-block-template-part a:is([href="#"], [href="#top"])';
const SCREENS = 2;

const value = ( name ) =>
	window
		.getComputedStyle( document.documentElement )
		.getPropertyValue( `--wp--custom--motion--${ name }` )
		.trim();

const milliseconds = ( time ) =>
	parseFloat( time ) * ( time.endsWith( 'ms' ) ? 1 : 1000 ) || 0;

document.addEventListener( 'click', ( event ) => {
	const duration = milliseconds( value( 'large' ) );
	if (
		! event.target.closest?.( LINK ) ||
		event.defaultPrevented ||
		event.ctrlKey ||
		event.metaKey ||
		event.shiftKey ||
		! duration
	) {
		return;
	}

	const start = Math.min( window.scrollY, SCREENS * window.innerHeight );
	const clock = document.documentElement.animate( null, {
		duration,
		easing: value( 'ease-out' ) || 'ease-out',
	} );
	const visitor = new AbortController();
	const stop = () => {
		clock.cancel();
		visitor.abort();
	};
	for ( const type of [ 'wheel', 'touchstart', 'pointerdown', 'keydown' ] ) {
		window.addEventListener( type, stop, {
			passive: true,
			signal: visitor.signal,
		} );
	}

	const move = () => {
		// A listener that runs after this one can cancel the click too.
		if ( event.defaultPrevented ) {
			stop();
		}
		if ( visitor.signal.aborted ) {
			return;
		}
		const progress = clock.effect.getComputedTiming().progress ?? 1;
		window.scrollTo( {
			top: start * ( 1 - progress ),
			behavior: 'instant',
		} );
		if ( progress < 1 ) {
			window.requestAnimationFrame( move );
		} else {
			visitor.abort();
		}
	};
	window.requestAnimationFrame( move );
} );
