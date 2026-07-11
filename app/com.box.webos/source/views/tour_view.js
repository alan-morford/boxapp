enyo.kind({
	name: "BoxNet.Widgets.TourView",
	kind: enyo.Control,
	vertical: false,
	horizontal:false,
	components: [{
			kind: enyo.WebView, 
			layoutKind:"HFlexLayout",
			name: "webview",
			className:"webView",
			url: BoxNet.TOUR_URL,
			vertical: false,
			horizontal:false,
			
			//onLoadStarted: "handlerLoadStart",
			//onLoadComplete: "handlerLoadComplete",
			//showing: false,
			
			//width:"704px",
			//height: "570px",
			flex:1
	}],
	
	/*
	handlerLoadStart: function(){
		console.log("handlerLoadStart");
		this.$.webview.hide();
	},
	
	handlerLoadComplete: function(){
		console.log("handlerLoadComplete");
		this.$.webview.show();
	}*/
	
});
