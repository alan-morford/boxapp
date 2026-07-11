enyo.kind ({
	name: "BoxNet.Widgets.TourView_ImageView",
	kind: "VFlexBox",
	//content:'Hi',
	//style: 'background-color: sky-blue;',
	components: [
		{ name:'tour_imgView', 
		  kind: enyo.ImageView, 
		  className: "tourImageView",
		  flex:1, 
		  width:'100%', 
		  height:'100%' 
		 }
	],
   	
 	published: {
		//* URL of the file whose content to render in the web view.
		fileUrl: 'images/allfiles_folder.png'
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
		this.$.tour_imgView.setCenterSrc (this.fileUrl);
	}
});