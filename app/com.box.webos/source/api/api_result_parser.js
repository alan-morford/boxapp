/**
 * api_result_parser.js — JSON response parsers for Box Platform API v2.0
 *
 * Views still call these as e.g. BoxNet.Api.parseGetAccountTreeResponse(xhr.responseXML)
 * but xhr.responseXML is null for JSON responses. All parsers ignore their argument
 * and instead read BoxNet.Api._lastXhr (set by getCall/postCall) directly.
 *
 * Exception: parseUploadResponse() is called with the raw response string from the
 * Palm download manager, so it accepts a string argument.
 */

BoxNet.Api._parseJson = function (xhr) {
    try {
        var text = xhr && xhr.responseText;
        return text ? JSON.parse(text) : null;
    } catch (e) {
        console.log('BoxNet: JSON parse error: ' + e);
        return null;
    }
};

// ─── Auth ────────────────────────────────────────────────────────

// Called after OAuth token exchange (POST /oauth2/token)
BoxNet.Api.parseGetAuthTokenResponse = function (ignored) {
    var json = BoxNet.Api._parseJson(BoxNet.Api._lastXhr);
    var result = {};

    if (!json || json.error) {
        result.status = (json && json.error) ? json.error : 'not_logged_in';
        return result;
    }

    result.status       = 'get_auth_token_ok';
    result.authToken    = json.access_token;
    result.refreshToken = json.refresh_token;
    result.expiresIn    = json.expires_in;
    result.user         = { loginId: '', emailId: '', userId: '', accessId: '' };

    return result;
};

// ─── User info ───────────────────────────────────────────────────

BoxNet.Api.parseGetAccountInfo = function (ignored) {
    var xhr  = BoxNet.Api._lastXhr;
    var json = BoxNet.Api._parseJson(xhr);
    var result = {};

    if (!json || json.error) {
        // Only treat this as a genuine "not logged in" if Box actually told
        // us so (401/403). Any other failure (status 0/timeout, 5xx,
        // malformed response) is an inconclusive network hiccup, not proof
        // the session is invalid — checkUserSession_callBack must not clear
        // stored tokens for this, or a brief connectivity blip logs the user
        // out even though their Box session was fine.
        var httpStatus = xhr && xhr.status;
        result.status = (httpStatus === 401 || httpStatus === 403) ? 'not_logged_in' : 'network_error';
        return result;
    }

    result.status = 'get_account_info_ok';
    result.user = {
        loginId:       json.login || '',
        emailId:       json.login || '',
        accessId:      json.id    || '',
        userId:        json.id    || '',
        spaceAmount:   json.space_amount   || 0,
        spaceUsed:     json.space_used     || 0,
        maxUploadSize: json.max_upload_size || 0
    };

    return result;
};

// ─── Folder / file listing ───────────────────────────────────────

BoxNet.Api.parseGetAccountTreeResponse = function (ignored) {
    var json = BoxNet.Api._parseJson(BoxNet.Api._lastXhr);
    var result = {};

    if (!json || json.error) {
        result.status = 'e_listing_failed';
        return result;
    }

    result.status = 'listing_ok';

    var folderId   = json.id   || '0';
    var folderName = (folderId === '0') ? 'All Files' : (json.name || 'All Files');
    var entries    = (json.item_collection && json.item_collection.entries) || json.entries || [];

    result.folder = {
        id:          folderId,
        name:        folderName,
        shared:      !!(json.shared_link),
        created:     json.created_at  ? new Date(json.created_at)  : new Date(),
        updated:     json.modified_at ? new Date(json.modified_at) : new Date(),
        fileCount:   entries.length,
        parentId:    json.parent ? json.parent.id   : null,
        parentName:  json.parent ? json.parent.name : null,
        subFolders:  [],
        files:       [],
        tags:        []
    };

    for (var i = 0; i < entries.length; i++) {
        var e = entries[i];
        if (e.type === 'folder') {
            result.folder.subFolders.push({
                id:         e.id,
                name:       e.name,
                shared:     !!(e.shared_link),
                created:    e.created_at  ? new Date(e.created_at)  : new Date(),
                updated:    e.modified_at ? new Date(e.modified_at) : new Date(),
                fileCount:  e.item_count  || 0,
                parentId:   folderId,
                parentName: folderName,
                subFolders: [],
                files:      [],
                tags:       []
            });
        } else if (e.type === 'file') {
            result.folder.files.push({
                id:          e.id,
                name:        e.name,
                shared:      !!(e.shared_link),
                size:        e.size || 0,
                created:     e.created_at  ? new Date(e.created_at)  : new Date(),
                updated:     e.modified_at ? new Date(e.modified_at) : new Date(),
                permissions: 'read',
                parentId:    folderId,
                parentName:  folderName,
                tags:        []
            });
        }
    }

    return result;
};

// ─── Create folder ───────────────────────────────────────────────

BoxNet.Api.parseCreateFolderResponse = function (ignored) {
    var json = BoxNet.Api._parseJson(BoxNet.Api._lastXhr);
    var result = {};

    if (!json || json.error) {
        result.status = (json && json.error) ? json.error : 'e_create_failed';
        return result;
    }

    result.status = 'create_ok';
    result.folder = {
        id:             json.id,
        name:           json.name,
        userId:         json.created_by ? json.created_by.id : '',
        path:           '',
        shared:         !!(json.shared_link),
        publicName:     json.shared_link ? json.shared_link.url : '',
        showComments:   false,
        parentFolderId: json.parent ? json.parent.id : '0',
        password:       ''
    };

    return result;
};

// ─── Upload ──────────────────────────────────────────────────────

// Called with inResp.responseString (raw text from Palm upload manager)
BoxNet.Api.parseUploadResponse = function (responseStringOrXmlDoc) {
    var result = {};
    var text;

    if (typeof responseStringOrXmlDoc === 'string') {
        text = responseStringOrXmlDoc;
    } else {
        // Fallback: use lastXhr (shouldn't normally happen for uploads)
        text = BoxNet.Api._lastXhr && BoxNet.Api._lastXhr.responseText;
    }

    if (!text) {
        result.status = 'e_no_response';
        return result;
    }

    var json;
    try {
        json = JSON.parse(text);
    } catch (e) {
        result.status = 'e_parse_error';
        return result;
    }

    if (json.entries && json.entries.length > 0) {
        result.status = 'upload_ok';
        result.files  = json.entries.map(function (f) {
            return {
                name:      f.name,
                id:        f.id,
                folderId:  f.parent ? f.parent.id : '0',
                shared:    !!(f.shared_link),
                publicName: f.shared_link ? f.shared_link.url : '',
                size:      f.size
            };
        });
    } else if (json.error) {
        result.status = json.error;
    } else {
        result.status = 'e_upload_failed';
    }

    return result;
};

// ─── File info ───────────────────────────────────────────────────

BoxNet.Api.parseGetFileInfo = function (ignored) {
    var json = BoxNet.Api._parseJson(BoxNet.Api._lastXhr);
    var result = {};

    if (!json || json.error) {
        result.status = (json && json.error) ? json.error : 'e_get_file_info_failed';
        return result;
    }

    result.status = 's_get_file_info';
    result.info = {
        id:          json.id,
        name:        json.name,
        folderId:    json.parent ? json.parent.id : '0',
        parentId:    json.parent ? json.parent.id : '0',
        shared:      !!(json.shared_link),
        sharedName:  json.shared_link ? json.shared_link.url : '',
        size:        json.size        || 0,
        description: json.description || '',
        sha1:        json.sha1        || '',
        created:     json.created_at  ? new Date(json.created_at)  : new Date(),
        updated:     json.modified_at ? new Date(json.modified_at) : new Date()
    };

    return result;
};

// ─── Sharing ─────────────────────────────────────────────────────

// Shared by both the XHR-based path (parsePublicShare) and the curl-based
// path (parseCurlShareResponse — see CurlPutCommandAssistant, used because
// Box rejects this device's direct XHR writes with a CORS origin error).
// Box v2 error bodies look like {type:"error", status:403, code:"...",
// message:"..."} — there is no top-level `error` field (that's a v1/OAuth
// shape), so json.error alone never catches a real Box API error here. Fall
// back to the HTTP status so a 4xx/5xx isn't misread as success.
BoxNet.Api._parseShareJson = function (json, httpStatus) {
    var result = {};
    var isError = !json || json.error || json.type === 'error' ||
                  (httpStatus && (httpStatus < 200 || httpStatus >= 300));

    if (isError) {
        result.status  = (json && (json.error || json.code)) || 'e_share_failed';
        result.message = (json && json.message) || '';
        return result;
    }

    result.status     = 'share_ok';
    result.publicName = json.shared_link ? json.shared_link.url : '';

    return result;
};

BoxNet.Api.parsePublicShare = function (ignored) {
    var xhr = BoxNet.Api._lastXhr;
    return BoxNet.Api._parseShareJson(BoxNet.Api._parseJson(xhr), xhr && xhr.status);
};

// responseText/httpStatus come straight from the CurlPut service command's
// result (see file_preview.js curlShareSuccess).
BoxNet.Api.parseCurlShareResponse = function (responseText, httpStatus) {
    var json = null;
    try {
        json = responseText ? JSON.parse(responseText) : null;
    } catch (e) {
        console.log('BoxNet: JSON parse error: ' + e);
    }
    return BoxNet.Api._parseShareJson(json, httpStatus);
};

// ─── Search ──────────────────────────────────────────────────────

BoxNet.Api.parseSearchResponse = function (ignored) {
    var json = BoxNet.Api._parseJson(BoxNet.Api._lastXhr);
    var result = {};

    if (!json || json.error) {
        result.status = (json && json.error) ? json.error : 'e_search_failed';
        return result;
    }

    result.status  = 's_search';
    result.folders = [];
    result.files   = [];

    var entries = json.entries || [];
    for (var i = 0; i < entries.length; i++) {
        var e = entries[i];
        var matchType = { name: 'name', description: '', searchText: '' };

        if (e.type === 'folder') {
            result.folders.push({
                name:              e.name,
                id:                e.id,
                path:              '',
                updated:           e.modified_at ? new Date(e.modified_at) : new Date(),
                fileCount:         e.item_count  || 0,
                has_collaborators: '0',
                matchType:         matchType
            });
        } else {
            result.files.push({
                name:      e.name,
                id:        e.id,
                path:      '',
                updated:   e.modified_at ? new Date(e.modified_at) : new Date(),
                size:      e.size || 0,
                matchType: matchType
            });
        }
    }

    return result;
};

// ─── Update check (GitHub Releases) ───────────────────────────────

// Silent-by-design: a GitHub API hiccup, rate limit, missing .ipk asset, or
// the device being offline all just fall through to 'e_update_check_failed'
// — splash.js skips the popup rather than showing an error, so this never
// interrupts app launch.
BoxNet.Api.parseUpdateCheckResponse = function (ignored) {
    var json = BoxNet.Api._parseJson(BoxNet.Api._lastXhr);
    var result = {};

    if (!json || !json.tag_name) {
        result.status = 'e_update_check_failed';
        return result;
    }

    var ipkAsset = null;
    var assets = json.assets || [];
    for (var i = 0; i < assets.length; i++) {
        if (/\.ipk$/i.test(assets[i].name || '')) {
            ipkAsset = assets[i];
            break;
        }
    }
    if (!ipkAsset) {
        result.status = 'e_update_check_failed';
        return result;
    }

    result.status     = 's_update_check';
    result.version    = String(json.tag_name).replace(/^v/i, '');
    result.changelog  = json.body || '';
    result.downloadUrl = ipkAsset.browser_download_url;
    return result;
};

// ─── Comments (v2 stub) ──────────────────────────────────────────

BoxNet.Api.parseGetComments = function (ignored) {
    var json = BoxNet.Api._parseJson(BoxNet.Api._lastXhr);
    var result = { status: 'get_comments_ok', comments: [] };

    if (!json || !json.entries) return result;

    result.comments = json.entries.map(function (c) {
        return {
            id:           c.id,
            message:      c.message || '',
            userId:       c.created_by ? c.created_by.id   : '',
            userName:     c.created_by ? c.created_by.name : '',
            createDate:   c.created_at || '',
            avatarUrl:    '',
            replyComments: []
        };
    });

    return result;
};

BoxNet.Api.parseAddCommentResponse = function (ignored) {
    var json = BoxNet.Api._parseJson(BoxNet.Api._lastXhr);
    if (!json || json.error) return { status: 'e_add_comment_failed' };
    return {
        status: 'add_comment_ok',
        comment: {
            commentId: json.id,
            message:   json.message  || '',
            userId:    json.created_by ? json.created_by.id   : '',
            userName:  json.created_by ? json.created_by.name : '',
            created:   json.created_at || '',
            avatarUrl: ''
        }
    };
};

BoxNet.Api.parseDeleteCommentResponse = function (ignored) {
    return { status: 'delete_comment_ok' };
};

BoxNet.Api.parseLogoutResponse = function (ignored) {
    return { status: 'logout_ok' };
};

// ─── Stubs for removed v1 features ───────────────────────────────

BoxNet.Api.parseGetTicketResponse         = function () { return { status: 'e_not_supported' }; };
BoxNet.Api.parseVerifyRegistrationEmailResponse = function () { return { status: 'e_not_supported' }; };
BoxNet.Api.parseRegisterNewUserResponse   = function () { return { status: 'e_not_supported' }; };
BoxNet.Api.parseGetReferrerCodeResponse   = function () { return { status: 'e_referrer_code_not_found', referrer_code: '' }; };
BoxNet.Api.parseUpgradeResponse           = function () { return { status: 'e_not_supported' }; };
BoxNet.Api.parseFolderNode                = function () { return {}; };
