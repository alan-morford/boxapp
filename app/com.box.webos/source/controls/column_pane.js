/**
 * BoxNet.Widgets.ColumnPane — static column layout for the file and search
 * browsers, replacing enyo.SlidingPane. Modelled on Preware 2's
 * preware.ColumnPanels (../preware2/preware2-src/source/ColumnPanels.js),
 * ported to Enyo 1.0.
 *
 * The panes are a stack: All Files, then each folder opened from it, then
 * (maybe) a file preview. The deepest pane is the active one.
 *
 *  - Wide (>= narrowWidth, e.g. a TouchPad either way up): the active pane
 *    takes the rest of the width, and as many panes before it as fit are
 *    shown to its left as fixed-width columns (folder lists).
 *  - Narrow (a phone): only the active pane is shown, full width. Back (the
 *    grabber or the back gesture) closes it.
 *
 * The grabber (grip handle at the left of a pane's toolbar, every pane but
 * the first) works like Preware 2's: on a wide screen tapping it closes the
 * panes to the right of its own; on the active pane, or on a phone, it goes
 * back one pane. (In Enyo 1.0 it was only a drag handle for SlidingPane.)
 *
 * Panes are simply shown and hidden — no sliding or dragging, which the old
 * WebKit renders badly and which can't work on a phone-width screen anyway.
 *
 * Pane config properties read here:
 *   columnWidth     width when shown as a column left of the active pane
 *   columnMinWidth  the least width the pane needs when it is the active one
 *   columnOptional  only shown beside another pane, never on its own (the
 *                   empty "select a file" placeholder)
 *
 * Owners call layoutColumns() after adding or removing panes. A window
 * resize (rotation) lays them out again by itself.
 */
enyo.kind({
	name: "BoxNet.Widgets.ColumnPane",
	kind: enyo.Control,
	className: "boxColumnPane",

	published: {
		// width of a column left of the active pane
		columnWidth: 320,
		// below this width only one pane is shown at a time
		narrowWidth: 700
	},

	events: {
		// close every pane after the one at this index (grabber tapped);
		// handler gets (inSender, inIndex)
		onCloseAfter: ""
	},

	statics: {
		// Called by a pane's grabber: finds the ColumnPane and the pane the
		// control is in, and lets the ColumnPane decide what to close.
		grabberTapped: function (inControl) {
			var c = inControl, pane = null;
			while (c && !(c instanceof BoxNet.Widgets.ColumnPane)) {
				pane = c;
				c = c.parent;
			}
			if (c && pane) {
				c.grabberTappedIn(pane);
			}
		}
	},

	grabberTappedIn: function (inPane) {
		var panes = this.getPanes();
		var i = -1, last = panes.length - 1;
		for (var k = 0; k < panes.length; k++) {
			if (panes[k] === inPane) { i = k; break; }
		}
		if (i < 0) return;
		if (panes[last].columnOptional) last--;
		// wide: close the columns right of this one; otherwise back one pane
		if (!this.isNarrow() && i < last) {
			this.doCloseAfter(i);
		} else if (last > 0) {
			this.doCloseAfter(last - 1);
		}
	},

	rendered: function () {
		this.inherited(arguments);
		this.layoutColumns();
		// the first layout can run before the page is shown (no width yet)
		enyo.job(this.id + ':layout', enyo.bind(this, 'layoutColumns'), 50);
	},

	resizeHandler: function () {
		// layoutColumns resizes the panes it shows; hidden ones are resized
		// when they are shown again.
		this.layoutColumns();
	},

	// The panes (child controls) in order, skipping any being destroyed.
	getPanes: function () {
		var panes = [];
		for (var i = 0, cs = this.controls, c; c = cs[i]; i++) {
			if (!c.destroyed) {
				panes.push(c);
			}
		}
		return panes;
	},

	getWidth: function () {
		var w = this.hasNode() ? this.node.clientWidth : 0;
		return w || window.innerWidth;
	},

	// true if only one pane is shown at a time (phone).
	isNarrow: function () {
		return this.getWidth() < this.narrowWidth;
	},

	layoutColumns: function () {
		if (this.destroyed || !this.hasNode()) {
			return;
		}
		var panes = this.getPanes();
		if (!panes.length) {
			return;
		}
		var width = this.getWidth();
		var narrow = width < this.narrowWidth;
		this.addRemoveClass("boxColumnPaneNarrow", narrow);

		// the active pane: the deepest one, unless that is a placeholder
		// that is only meant to sit beside another pane.
		var active = panes.length - 1;
		if (narrow && active > 0 && panes[active].columnOptional) {
			active--;
		}

		// panes to show, left to right
		var visible = [active];
		if (!narrow) {
			var minActive = panes[active].columnMinWidth || this.columnWidth;
			var used = 0;
			for (var i = active - 1; i >= 0; i--) {
				var cw = panes[i].columnWidth || this.columnWidth;
				if (width - used - cw < minActive) {
					break;
				}
				used += cw;
				visible.unshift(i);
			}
		}

		var left = 0;
		for (var j = 0; j < panes.length; j++) {
			var p = panes[j];
			// (not enyo.indexOf: Enyo 1.0's stops at a falsy element, so it
			// never finds pane 0)
			var pos = -1;
			for (var v = 0; v < visible.length; v++) {
				if (visible[v] === j) { pos = v; break; }
			}
			p.addClass("boxColumn");
			if (pos < 0) {
				p.addClass("boxColumnHidden");
				continue;
			}
			var w = (j == active) ? width - left : (p.columnWidth || this.columnWidth);
			p.removeClass("boxColumnHidden");
			p.addRemoveClass("boxColumnDivider", pos > 0);
			p.applyStyle("left", left + "px");
			p.applyStyle("width", w + "px");
			left += w;
		}

		// let the shown panes' lists and scrollers adapt to their new size
		for (var k = 0; k < visible.length; k++) {
			panes[visible[k]].resized();
		}
	}
});

/**
 * BoxNet.Widgets.EmptyPane — what fills the space right of All Files on a
 * wide screen before anything is opened (like Preware 2's EmptyPanel). It
 * replaces the old "tour" WebView, whose page (sites.box.net) is long gone.
 * It is columnOptional, so a phone never shows it on its own.
 */
enyo.kind({
	name: "BoxNet.Widgets.EmptyPane",
	kind: enyo.VFlexBox,
	className: "boxEmptyPane",
	pack: "center",
	align: "center",
	components: [
		{ kind: "Image", src: "icon.png", className: "boxEmptyPaneIcon" },
		{ content: "Select a folder or file", className: "boxEmptyPaneText" }
	]
});
