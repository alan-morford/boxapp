// BasicScroller scrolls its content via a CSS transform on its "client"
// (scrollee) node, not the DOM's real scrollTop — it actively resets
// node.scrollTop/scrollLeft to 0 on every native 'scroll' event (see
// BasicScroller.js's scrollHandler). So a plain CSS overflow:auto +
// ::-webkit-scrollbar on a BasicScroller shows a scrollbar track, but its
// thumb can never move: the browser has no real scrollTop to draw it from.
//
// This draws its own thumb instead, synced to BasicScroller's actual
// (transform-based) position via the same createChrome-overlay technique
// the framework's own enyo.ScrollFades/BasicFadeScroller use for scroll
// position indicators (see devkit's com.palm.app.email/controls/
// BasicFadeScroller.js) — a chrome item added this way is a DOM sibling of
// the scrollee, not a child of it, so it doesn't get swept along by the
// scroll transform.
enyo.kind ({
	name: 'BoxNet.Widgets.ThumbScroller',
	kind: 'BasicScroller',

	initComponents: function () {
		this.createChrome ([
			{ name: 'thumbTrack', className: 'thumbScrollerTrack', components: [
				{ name: 'thumb', className: 'thumbScrollerThumb' }
			]}
		]);
		this.inherited (arguments);
	},

	scroll: function (inSender) {
		this.inherited (arguments);
		this.updateThumb ();
	},

	rendered: function () {
		this.inherited (arguments);
		this.updateThumb ();
	},

	updateThumb: function () {
		if (!this.hasNode ()) return;

		var viewportHeight = this.node.clientHeight;
		var maxScroll = this.getBoundaries ().bottom; // px still scrollable; 0 if content fits
		var contentHeight = viewportHeight + maxScroll;

		if (maxScroll <= 0 || contentHeight <= 0) {
			this.$.thumbTrack.hide ();
			return;
		}
		this.$.thumbTrack.show ();

		// Floor the thumb size so it stays visible/grabbable even when the
		// content is very long relative to the viewport.
		var thumbHeightPct = Math.max ((viewportHeight / contentHeight) * 100, 8);
		var scrollPct = Math.min (1, Math.max (0, this.scrollTop / maxScroll));
		var thumbTopPct = scrollPct * (100 - thumbHeightPct);

		this.$.thumb.applyStyle ('height', thumbHeightPct + '%');
		this.$.thumb.applyStyle ('top', thumbTopPct + '%');
	}
});
