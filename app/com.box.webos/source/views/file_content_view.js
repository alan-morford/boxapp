enyo.kind ({
	name: "BoxNet.Widgets.ImageView",
	kind: "VFlexBox",
	content:'Hi',
	// style: 'background-color: blue;',
	components: [
		{ name:'imgView', kind: enyo.ImageView, flex:1, width:'100%', height:'100%' }
	],
   	
 	published: {
		//* URL of the file whose content to render in the web view.
		fileUrl: 'images/box-logo.png'
	},
	
	// Ctor
	constructor: function () {
		this.inherited (arguments);
	},
	
	// Creation
	create: function () {
		this.inherited (arguments);
		this.fileUrlChanged ();
	},
	
	fileUrlChanged: function () {
		// this.$.imgView.setImages ([this.fileUrl]);
		this.$.imgView.setCenterSrc (this.fileUrl);
	}
});