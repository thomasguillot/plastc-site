/** What images/social.png shows: the live parts of the home page, below the title. */
export const html = `<main style="display:grid;grid-template-rows:auto 1fr;gap:36px;height:630px;padding:44px 56px 0;overflow:hidden">
	<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:30px">
		<h1 style="margin:0;font-family:var(--display-font);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);line-height:var(--display-leading);text-transform:var(--display-case);max-width:none;font-size:76px;max-width:9em">A site you want to press</h1>
		<p style="font:500 24px/1.35 var(--font-ui);text-align:right;margin:0 0 6px;flex:none"><b style="font:var(--wordmark-weight) 40px/1 var(--wordmark-font);text-transform:var(--wordmark-case)">Plastc</b><br>A theme for WordPress.<br>Free and open source.</p>
	</div>
	<div><div data-put="parts"></div></div></main>`;

export const arrange = () => ( { parts: document.querySelector( '.parts > [aria-hidden]' ) } );
