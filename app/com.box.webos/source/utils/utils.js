// File path utilities
BoxNet.Utils.splitFilePath = function (path) {
	// Returned info object can contain following fields:	
	// fileName:		file name only (with extension e.g. test.txt)
	// fileTitle:		file title only (without extension e.g. test)
	// fileExtension:	file extension only (without a period e.g. txt)
	var info = {};
	
	var PATH_SEPARATOR = '/';
		
	var EXTENSION_SEPARATOR = '.';
		
	// search for the last path separator from the file path
	// e.g. /media/internal/downloads/boxnet/test.txt; / before test.txt
	var index = path.lastIndexOf (PATH_SEPARATOR);
		
	// extract the file name
	info.fileName = index > 0 ? path.substr(index + 1) : path;
	
	// Extract the file title and extension from the file name
	index = info.fileName.lastIndexOf (EXTENSION_SEPARATOR);
	
	if (index > 0) {
		info.fileTitle = info.fileName.substr (0, index);
		info.fileExtension = info.fileName.substr (index + 1);
	} else {
		info.fileTitle = info.fileName;
	}
	
	return info;
}

BoxNet.Utils._fileTypeIcons = [
	'7z.png', 'gdoc.png',			'mpp.png',			'rar-76.png',
	'ai.png', 'generic.png',		'msg.png',			'rar.png',
	'app.png', 'gif.png',			'odp.png',			'raw.png',
	'asp.png', 'gpresentation.png',	'ods.png',			'rtf.png',
	'avi.png', 'gspreadsheet.png',	'odt.png',			'sql.png',
	'bat.png', 'html.png',			'ogg.png',			'svg.png',
	'bmp.png', 'indd.png',			'otf.png',			'swf.png',
	'cdr.png', 'iso.png',			'pdd.png',			'tiff.png',
	'css.png', 'jpeg.png',			'pdf.png',			'tt.png',
	'csv.png', 'jpg.png',			'php.png',			'ttf.png',
	'dmg.png', 'js.png',			'png.png',			'txt.png',
	'doc.png', 'jsp.png',			'ppt.png',			'vsd.png',
	'dwf.png', 'midi.png',			'psb.png',			'wav.png',
	'dwg.png', 'mind.png',			'psd.png',			'webdoc.png',
	'eps.png', 'mm.png',			'qbb.png',			'wma.png',
	'exe.png', 'mmap.png',			'qfx.png',			'wmv.png',
	'fla.png', 'mov.png',			'qif.png',			'wpd.png',
	'flv.png', 'mp3.png',			'qt.png',			'xls.png',
	'fnt.png', 'mp4.png',			'ra.png',			'xml.png',
	'fon.png', 'mpeg.png',			'ram.png',			'zip.png'
];

// Returns the relative URL of the icon image for the specified file type
BoxNet.Utils.getFileTypeSmallIconUrl = function (fileExtension) {
	var name = fileExtension.toLowerCase() + '.png';
	for (var i=0; i < BoxNet.Utils._fileTypeIcons.length; i++) {
		if (name == BoxNet.Utils._fileTypeIcons[i]) {
			return 'images/small-icons/' + name;
		}
	}
	
	return 'images/small-icons/generic.png';
}

BoxNet.Utils.getFileTypeLargeIconUrl = function (fileExtension) {
	var name = fileExtension.toLowerCase() + '.png';
	for (var i=0; i < BoxNet.Utils._fileTypeIcons.length; i++) {
		if (name == BoxNet.Utils._fileTypeIcons[i]) {
			return 'images/large-icons/' + name;
		}
	}
	
	return 'images/large-icons/generic.png';
}

BoxNet.Utils.getFilePreviewDefaultImageUrl = function () {
	return 'images/large-icons/generic.png';
}

//* Map of file extensions and associated web os apps
BoxNet.Utils._appIds = {
	"txt":	"com.quickoffice.webos",
	"doc":	"com.quickoffice.webos",
	"xls":	"com.quickoffice.webos",
	"ppt":	"com.quickoffice.webos",
	"docx":	"com.quickoffice.webos",
	"xlsx":	"com.quickoffice.webos",
	"pptx":	"com.quickoffice.webos",
	"rtf": "com.quickoffice.webos",
	
	"pdf":	"com.quickoffice.ar",
	
	"jpg":	"com.palm.app.photos",
	"gif":	"com.palm.app.photos",
	"png":	"com.palm.app.photos",
	"bmp":	"com.palm.app.photos",
	
	"mp3":	"com.palm.app.streamingmusicplayer",
	"wmv":	"com.palm.app.musicplayer",
	"ogg":	"com.palm.app.musicplayer",
	"mp4":	"com.palm.app.videoplayer"
}

//* Map of mime types
BoxNet.Utils._mimeTypes = {
	"3gp": "video/3gpp",
	"a": "application/octet-stream",
	"aab": "application/x-authorware-bin",
	"aam": "application/x-authorware-map",
	"aas": "application/x-authorware-seg",
	"ai": "application/postscript",
	"aif": "audio/x-aiff",
	"aifc": "audio/x-aiff",
	"aiff": "audio/x-aiff",
	"amr": "audio/amr",
	"asc": "text/plain",
	"asf": "video/x-ms-asf",
	"asx": "video/x-ms-asf",
	"au": "audio/basic",
	"avi": "video/x-msvideo",
	"bcpio": "application/x-bcpio",
	"bin": "application/octet-stream",
	"bmp": "image/bmp",
	"cdf": "application/x-netcdf",
	"class": "application/x-java-vm",
	"cpio": "application/x-cpio",
	"cpt": "application/mac-compactpro",
	"crl": "application/x-pkcs7-crl",
	"crt": "application/x-x509-ca-cert",
	"csh": "application/x-csh",
	"css": "text/css",
	"csv": "text/csv",
	"dcr": "application/x-director",
	"dir": "application/x-director",
	"djv": "image/vnd.djvu",
	"djvu": "image/vnd.djvu",
	"dll": "application/octet-stream",
	"dms": "application/octet-stream",
	"doc": "application/msword",
	"docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
	"dtd": "text/xml",
	"dump": "application/octet-stream",
	"dvi": "application/x-dvi",
	"dxr": "application/x-director",
	"eps": "application/postscript",
	"etx": "text/x-setext",
	"exe": "application/octet-stream",
	"ez": "application/andrew-inset",
	"fgd": "application/x-director",
	"fh": "image/x-freehand",
	"fh4": "image/x-freehand",
	"fh5": "image/x-freehand",
	"fh7": "image/x-freehand",
	"fhc": "image/x-freehand",
	"gif": "image/gif",
	"gdoc": "text/html",
	"gsheet": "application/vnd.ms-excel",
	"gtar": "application/x-gtar",
	"hdf": "application/x-hdf",
	"hqx": "application/mac-binhex40",
	"htm": "text/html",
	"html": "text/html",
	"ice": "x-conference/x-cooltalk",
	"ief": "image/ief",
	"iges": "model/iges",
	"igs": "model/iges",
	"iv": "application/x-inventor",
	"jad": "text/vnd.sun.j2me.app-descriptor",
	"jar": "application/java-archive",
	"java": "text/java",
	"jfif": "image/jpeg",
	"jpe": "image/jpeg",
	"jpeg": "image/jpeg",
	"jpg": "image/jpeg",
	"js": "application/x-javascript",
	"kar": "audio/midi",
	"latex": "application/x-latex",
	"lha": "application/octet-stream",
	"lzh": "application/octet-stream",
	"m3u": "audio/x-mpegurl",
	"m4a": "audio/x-m4a",
	"man": "application/x-troff-man",
	"mathml": "application/mathml+xml",
	"me": "application/x-troff-me",
	"mesh": "model/mesh",
	"mid": "audio/midi",
	"midi": "audio/midi",
	"mif": "application/vnd.mif",
	"mime": "message/rfc822",
	"mml": "application/mathml+xml",
	"mov": "video/quicktime",
	"movie": "video/x-sgi-movie",
	"mp2": "audio/mpeg",
	"mp3": "audio/mpeg",
	"mp4": "video/mp4",
	"mpe": "video/mpeg",
	"mpeg": "video/mpeg",
	"mpg": "video/mpeg",
	"mpga": "audio/mpeg",
	"ms": "application/x-troff-ms",
	"msh": "model/mesh",
	"mv": "video/x-sgi-movie",
	"mxu": "video/vnd.mpegurl",
	"nc": "application/x-netcdf",
	"o": "application/octet-stream",
	"oda": "application/oda",
	"odt": "application/vnd.oasis.opendocument.text",
	"ods": "application/vnd.oasis.opendocument.spreadsheet",
	"odp": "application/vnd.oasis.opendocument.presentation",
	"ogg": "application/x-ogg",
	"pac": "application/x-ns-proxy-autoconfig",
	"pbm": "image/x-portable-bitmap",
	"pdb": "chemical/x-pdb",
	"pdf": "application/pdf",
	"pgm": "image/x-portable-graymap",
	"pgn": "application/x-chess-pgn",
	"php": "text/php",
	"png": "image/png",
	"pnm": "image/x-portable-anymap",
	"ppm": "image/x-portable-pixmap",
	"ppt": "application/vnd.ms-powerpoint",
	"pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
	"ps": "application/postscript",
	"psd": "image/psd",
	"qt": "video/quicktime",
	"ra": "audio/x-realaudio",
	"ram": "audio/x-pn-realaudio",
	"ras": "image/x-cmu-raster",
	"rdf": "application/rdf+xml",
	"rgb": "image/x-rgb",
	"rm": "audio/x-pn-realaudio",
	"roff": "application/x-troff",
	"rpm": "audio/x-pn-realaudio-plugin",
	"rss": "application/rss+xml",
	"rtf": "text/rtf",
	"rtx": "text/richtext",
	"sgm": "text/sgml",
	"sgml": "text/sgml",
	"sh": "application/x-sh",
	"shar": "application/x-shar",
	"silo": "model/mesh",
	"sit": "application/x-stuffit",
	"skd": "application/x-koan",
	"skm": "application/x-koan",
	"skp": "application/x-koan",
	"skt": "application/x-koan",
	"smi": "application/smil",
	"smil": "application/smil",
	"snd": "audio/basic",
	"so": "application/octet-stream",
	"spl": "application/x-futuresplash",
	"sql": "text/sql",
	"src": "application/x-wais-source",
	"stc": "application/vnd.sun.xml.calc.template",
	"std": "application/vnd.sun.xml.draw.template",
	"sti": "application/vnd.sun.xml.impress.template",
	"stw": "application/vnd.sun.xml.writer.template",
	"sv4cpio": "application/x-sv4cpio",
	"sv4crc": "application/x-sv4crc",
	"svg": "image/svg+xml",
	"svgz": "image/svg+xml",
	"swf": "application/x-shockwave-flash",
	"sxc": "application/vnd.sun.xml.calc",
	"sxd": "application/vnd.sun.xml.draw",
	"sxg": "application/vnd.sun.xml.writer.global",
	"sxi": "application/vnd.sun.xml.impress",
	"sxm": "application/vnd.sun.xml.math",
	"sxw": "application/vnd.sun.xml.writer",
	"t": "application/x-troff",
	"tar": "application/x-tar",
	"tcl": "application/x-tcl",
	"tex": "application/x-tex",
	"texi": "application/x-texinfo",
	"texinfo": "application/x-texinfo",
	"tif": "image/tiff",
	"tiff": "image/tiff",
	"tr": "application/x-troff",
	"tsp": "application/dsptype",
	"tsv": "text/tab-separated-values",
	"txt": "text/plain",
	"ustar": "application/x-ustar",
	"vcd": "application/x-cdlink",
	"vrml": "model/vrml",
	"vx": "video/x-rad-screenplay",
	"wav": "audio/x-wav",
	"wax": "audio/x-ms-wax",
	"wbmp": "image/vnd.wap.wbmp",
	"wbxml": "application/vnd.wap.wbxml",
	"wm": "video/x-ms-wm",
	"wma": "audio/x-ms-wma",
	"wmd": "application/x-ms-wmd",
	"wml": "text/vnd.wap.wml",
	"wmlc": "application/vnd.wap.wmlc",
	"wmls": "text/vnd.wap.wmlscript",
	"wmlsc": "application/vnd.wap.wmlscriptc",
	"wmv": "video/x-ms-wmv",
	"wmx": "video/x-ms-wmx",
	"wmz": "application/x-ms-wmz",
	"wpd": "application/wordperfect",
	"wrl": "model/vrml",
	"wsrc": "application/x-wais-source",
	"wvx": "video/x-ms-wvx",
	"xbm": "image/x-xbitmap",
	"xht": "application/xhtml+xml",
	"xhtml": "application/xhtml+xml",
	"xls": "application/vnd.ms-excel",
	"xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
	"xml": "text/xml",
	"xpm": "image/x-xpixmap",
	"xsl": "text/xml",
	"xwd": "image/x-xwindowdump",
	"xyz": "chemical/x-xyz",
	"zip": "application/zip",
	"webdoc": "text/html"
};
	
//* Returns the mime-type based on file extension.
BoxNet.Utils.getMimeType = function (fileExtension) {
	// _mimeTypes keys are all lowercase (see getFileType*IconUrl below, which
	// already lowercases before its own lookup) — an uppercase extension
	// like "JPG" fell through to application/octet-stream here, which made
	// isImageType() wrongly say false for any .JPG/.PNG/etc. file.
	var ext = fileExtension ? fileExtension.toLowerCase () : fileExtension;
	if (ext in BoxNet.Utils._mimeTypes) {
		return BoxNet.Utils._mimeTypes[ext];
	}

	return 'application/octet-stream';
}

//* Returns the app-id used to open a file extension
BoxNet.Utils.getAppIdForFileExt = function (fileExtension) {
	if (fileExtension in BoxNet.Utils._appIds) {
		return BoxNet.Utils._appIds[fileExtension];
	}
	
	// return default app id...
	return BoxNet.BROWSER_APP_ID;
}


// Checks if mime type is image based on passed extension
BoxNet.Utils.isImageType = function (fileExtension) {
	var mimeType = BoxNet.Utils.getMimeType (fileExtension);
	return (mimeType.indexOf ('image/') == 0);
}

// Copies `text` to the system clipboard via enyo.dom.setClipboard — the
// real built-in webOS clipboard write (source/dom/dom.js in the SDK). It
// already wraps the focus/select it needs in enyo.keyboard.suspend()/
// resume() (plus a blur()) specifically so the on-screen keyboard doesn't
// pop up just from copying — do NOT reimplement this by hand without that
// wrapping, or the OSK will flash on every copy (confirmed on-device).
// `inputControl`/hidden-textarea fallback only runs if enyo.dom itself
// isn't present at all, which shouldn't happen in this framework.
BoxNet.Utils.copyToClipboard = function (text, inputControl) {
	var copied = false;

	if (window.enyo && enyo.dom && typeof enyo.dom.setClipboard == 'function') {
		try {
			enyo.dom.setClipboard (text);
			copied = true;
		} catch (e) {
			copied = false;
		}
	}

	if (!copied) {
		var suspended = false;
		try {
			if (window.enyo && enyo.keyboard && typeof enyo.keyboard.suspend == 'function') {
				enyo.keyboard.suspend ();
				suspended = true;
			}
			var node = inputControl && inputControl.hasNode && inputControl.hasNode ();
			var tempNode = null;
			if (!node) {
				tempNode = document.createElement ('textarea');
				tempNode.style.position = 'fixed';
				tempNode.style.top = '-1000px';
				tempNode.style.left = '-1000px';
				document.body.appendChild (tempNode);
				node = tempNode;
			}
			node.value = text;
			node.select ();
			try {
				if (document.execCommand) {
					copied = document.execCommand ('copy');
				}
			} catch (e) {
				copied = false;
			}
			node.blur ();
			if (tempNode) {
				document.body.removeChild (tempNode);
			}
		} finally {
			if (suspended) {
				try { enyo.keyboard.resume (); } catch (e) {}
			}
		}
	}

	// This is the real webOS "Copied to Clipboard" system notification
	// (the banner in the top status bar) — window.PalmSystem only exposes
	// it as a fire-and-forget hook with no custom-text parameter, so the
	// banner's wording is whatever webOS itself uses, not something this
	// app controls.
	if (copied && window.PalmSystem && window.PalmSystem.copiedToClipboard) {
		try { window.PalmSystem.copiedToClipboard (); } catch (e) {}
	}

	return copied;
}

// Numeric-segment compare so "1.10.0" correctly beats "1.9.0" — a plain
// string compare would get that backwards.
BoxNet.Utils.isNewerVersion = function (remote, local) {
	var r = String (remote).split ('.');
	var l = String (local).split ('.');
	var len = Math.max (r.length, l.length);
	for (var i = 0; i < len; i++) {
		var rv = parseInt (r[i], 10) || 0;
		var lv = parseInt (l[i], 10) || 0;
		if (rv > lv) return true;
		if (rv < lv) return false;
	}
	return false;
};

// GitHub release bodies are GitHub-flavored markdown; this app has no
// markdown renderer, but UpdateDialog's changelog control already renders
// raw HTML (allowHtml:true, same as BoxNet.Widgets.MsgBoxDialog's message
// label), so a small, safe subset covers the plain "## heading" / "- bullet"
// / "**bold**" style release notes this project's releases actually use.
//
// Markdown treats a single newline as a soft wrap, not a real line break —
// only a blank line (or a new heading/bullet) starts a new visual line.
// Turning every source "\n" into "<br>" (as an earlier version of this did)
// meant the changelog wrapped at whatever column the release notes
// happened to be hand-typed at, instead of at the popup's own width — this
// walks line by line and folds wrapped continuation text back onto the
// heading/bullet/paragraph line it belongs to.
//
// Each heading, bullet and paragraph becomes its own block (.updateNote*,
// css/box.css) at normal line spacing, like vitayt's popup. As there, when
// the notes have a "What's new" heading only that section is shown (up to
// the next heading of the same or a higher level).
BoxNet.Utils.formatChangelog = function (markdown) {
	var text = String (markdown)
		.replace (/&/g, '&amp;')
		.replace (/</g, '&lt;')
		.replace (/>/g, '&gt;')
		.replace (/\r\n/g, '\n');

	var lines = text.split ('\n');

	// Only the "What's new" section, if there is one.
	for (var w = 0; w < lines.length; w++) {
		var wm = /^(#+)\s*what(?:'|\u2019)?s new\b/i.exec (lines[w]);
		if (wm) {
			var end = lines.length;
			for (var e = w + 1; e < lines.length; e++) {
				var em = /^(#+)\s/.exec (lines[e]);
				if (em && em[1].length <= wm[1].length) { end = e; break; }
			}
			lines = lines.slice (w + 1, end);
			break;
		}
	}

	var blocks = [];   // { cls, html }
	var canContinue = false;

	for (var i = 0; i < lines.length; i++) {
		var line = lines[i];

		if (/^\s*$/.test (line)) {
			canContinue = false;
			continue;
		}

		var headingMatch = /^#+\s*(.*)$/.exec (line);
		if (headingMatch) {
			blocks.push ({ cls: 'updateNoteHeading', html: headingMatch[1] });
			canContinue = false; // never fold plain text into a heading
			continue;
		}

		var bulletMatch = /^\s*[-*]\s+(.*)$/.exec (line);
		if (bulletMatch) {
			blocks.push ({ cls: 'updateNoteBullet', html: bulletMatch[1] });
			canContinue = true;
			continue;
		}

		var trimmed = line.replace (/^\s+/, '');
		if (canContinue && blocks.length) {
			blocks[blocks.length - 1].html += ' ' + trimmed;
		} else {
			blocks.push ({ cls: 'updateNoteText', html: trimmed });
			canContinue = true;
		}
	}

	var out = '';
	for (var k = 0; k < blocks.length; k++) {
		out += '<div class="' + blocks[k].cls + '">' +
			blocks[k].html
				.replace (/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
				.replace (/`([^`]*)`/g, '$1') +
			'</div>';
	}
	return out;
};