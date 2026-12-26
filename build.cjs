// SAPHI browser adaptation of StremCompat, GPL-3.0-only. Keep upstream unmodified.
const fs = require('node:fs');
const file = path => fs.readFileSync('upstream/service/' + path);
let html = file('interface.html').toString();
let js = file('interface.js').toString();
function replace(pattern, value) {
  const next = js.replace(pattern, () => value);
  if (next === js) throw Error('Upstream changed: ' + pattern);
  js = next;
}
function section(start, end, text) {
  const i = js.indexOf(start), j = js.indexOf(end, i + 1);
  if (i < 0 || j <= i) throw Error(start);
  js = js.slice(0,i) + text + '\n' + js.slice(j);
}
const profile = {id:'saphi-browser',lowMemory:true,sourceCap:160,libraryCap:500,catalogCap:10,catalogRowsCap:14,discoverCap:40};
replace('var HAS_MEDIA_TOOLS = true;', 'var HAS_MEDIA_TOOLS = false;');
replace('return k === 461', 'return k === 10009 || k === 461');
section('function xhrGetUrl(', '/* cb(json, failure', 'function xhrGetUrl(u) { return u; }');
section('function apiPostUrl(', 'function postJson(', 'function apiPostUrl(u) { return u; }');
replace('function postJson(u, body, cb, tmo) {', `function postJson(u, body, cb, tmo) {
  if (u.indexOf(API + '/api/') !== 0) return setTimeout(function(){ cb(null); },0);`);
replace('function xhrJson(u, cb, tmo, slow) {', `function xhrJson(u, cb, tmo, slow) {
  if (!/^https?:\\/\\//i.test(u)) {
    setTimeout(function(){ cb(null, 'unavailable', 404); },0);
    return null;
  }`);
section('function clientDiag(', 'var runtimeRecovering', 'function clientDiag() {}');
section('function runtimeRecover()', 'window.__SC_RESUME_CHECK__', 'function runtimeRecover() {}');
section('function handOverToNative()', 'function boot()', '');
replace('    handOverToNative();','');
replace("appUrl('/beta')", 'location.pathname');
replace('else location.reload();', `else if (window.localStorage && lsJson('user')) {
        PRE = libPrefix();
        if (hasStremioProfiles()) startProfiles(startHome);
        else startHome();
      } else {
        $('lgErr').textContent = 'Sign-in failed. Check browser storage and the connection to Stremio.';
        login.startQr();
      }`);
replace('if (!url && s.infoHash)\n    url = \'http://127.0.0.1:11470/\' + s.infoHash + \'/\' + (s.fileIdx || 0) + torrentTrackers(s);',
  "if (!/^https?:\\/\\//i.test(url) || (h.proxyHeaders && h.proxyHeaders.request && Object.keys(h.proxyHeaders.request).length)) return null;");
section('function playUrl(', 'function resumeSearch(', ['modes.js','captions.js','direct.js','pointer.js','remote.js'].map(name=>fs.readFileSync(name,'utf8')).join('\n'));
replace('    filename: h.filename ||', '    subtitles: s.subtitles || [],\n    filename: h.filename ||');
replace('    var k = e.keyCode;\n    idleTouch();', '    var k = tvKey(e);\n    idleTouch();');
replace('if (e.keyCode !== 13) return;\n    menuGuard', 'if (tvKey(e) !== 13 || saphiVideo) return;\n    menuGuard');
replace("  return lsRaw('pointer', 'on') === 'off';", "  return !!saphiVideo || tvMotion || lsRaw('pointer', 'off') === 'off';");
replace('if (pointerOff() || saverOn()) {', 'if (saphiVideo || saverOn()) {');
replace("pointerLabel: 'Magic Remote pointer'", "pointerLabel: 'Hover to focus'");
replace(/(k: 'pointer',[\s\S]{0,330}?)d: 'on'/, js.match(/(k: 'pointer',[\s\S]{0,330}?)d: 'on'/)[1]+"d: 'off'");
replace("  }, 140);\n}\n/* moving the Magic Remote", "  }, 50);\n}\n/* moving the Magic Remote");

section('function resumeSearch(', '/* ---------- live channels', 'function resumeSearch() { return null; }');
replace("  goBackScr();\n});\n\nwindow.__SC_PHASE__('M4');", "  if (tvSection) tvPanelBack(); else if (saphiVideo) saphiClose(); else goBackScr();\n});\n\nwindow.__SC_PHASE__('M4');");
replace('function playChannel(ch, backHash) {', "function playChannel(ch, backHash) { if(ch.id) return streamsUI.show(ch.type,ch.id,ch.id,ch.name || ch.title,'','',backHash);");
section('  doEmail: function () {', '  finish: function (ak, user) {','');
replace('function boot() {', fs.readFileSync('login.js','utf8') + '\nfunction boot() {');
replace(/'\/app\/img\?w=' \+ w \+ '&u=' \+ encodeURIComponent\(u\)/g, 'u');
js = js.replace(/'\/app\/img\?w=(?:' \+ w \+ '&|\d+&)u=' \+ encodeURIComponent\(([\w.]+)\)/g,'$1');
const langs = {};
for (const lang of fs.readdirSync('upstream/service/lang')) {
  if(lang.endsWith('.json')) langs[lang.slice(0,-5)] = file('lang/'+lang).toString();
}
section('function loadUILanguage(code)', 'var UI_LANG =', `function loadUILanguage(code) {
  if (UI_TEXT[code]) return;
  var texts = ${JSON.stringify(langs)};
  if (texts[code]) UI_TEXT[code] = JSON.parse(texts[code]);
}`);
// Hide navigation and options that require the native helper.
replace("  $('chipCal'),\n  $('chipTv'),\n  $('chipAddons'),\n", "");
replace("'lib', 'cal', 'tv', 'addons', 'set'", "'lib', 'set'");
replace('if (saver.el || !minutes', 'if (saphiVideo || saver.el || !minutes');
replace("noSources: 'No sources found.'","noSources: 'No direct video links found. Check your Stremio add-ons.'");
replace('  var cats = [];\n  for (var i = 0; i < defs.length; i++) {', `  defs = defs.filter(function (d) {
    return d.head || /^(preferredSourceQuality|preferredSourceLanguage|seekStep|uiLanguage|uiMode|uiLook|uiTextSize|screensaver|spoilers|episodeDates|discoverMax|pointer|__rows|__profile|__sync|noHistory|__clearSearches|__clearCw|__showNew|__logout)$/.test(d.k);
  });
  var cats = [];
  for (var i = 0; i < defs.length; i++) {`);
replace('function reloadWithProfile() {\n  rememberProfileAsked();', `function reloadWithProfile() {
  if (SCR === 'login') {
    rememberProfileAsked();
    profilePanel.close();
    paintProfileChip();
    PRE = libPrefix();
    startHome();
    return;
  }
  rememberProfileAsked();`);
new Function(js);
const logo = 'data:image/png;base64,'+file('app-logo.png').toString('base64');
html = html.replace('<html>', '<html manifest="tv.appcache">')
  .replace('<title>StremCompat</title>', '<title>StremCompat TV</title>')
  .replace('<title>', '<link rel="icon" href="data:,"><title>')
  .replace(/^[ \t]*<input class="lgin"[^>]+>/gm, '')
  .replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src https: http:; media-src 'self' data: blob: https: http:; font-src data:; img-src data: https: http:; manifest-src 'self'; base-uri 'none'; form-action 'none'">`)
  .replace('<head>','<head>\n<!-- StremCompat for SAPHI, unofficial browser adaptation, GPL-3.0-only. See upstream/LICENSE. -->\n<meta name="referrer" content="no-referrer">')
  .replace(/\/logo\.png/g,logo)
  .replace(/\/fonts\/([\w-]+\.woff)/g, (_,name) => 'data:font/woff;base64,'+file('fonts/'+name).toString('base64'))
  .replace('</style>', () => fs.readFileSync('direct.css','utf8')+'\n</style>')
  .replace('<!--@profile-->','<script>window.__SC_PROFILE__='+JSON.stringify(profile)+';</script>')
  .replace(/<script src="\/interface.js[^\n]+/, () => '<script>\n'+js.replace(/<\/script/gi,'<\\/script')+'\n</script>')
  .replace(/      '<img alt="" .*report-qr.*\n      .*Scan with your phone to report it.*;/,"      'Please share the error above when requesting help.';")
  .replace('<div id="lgErr"></div>','<div id="tvInfo"></div><div id="tvRefresh">Get a new QR code</div><a id="tvFile" href="test.mp4">Open MP4 directly</a><div id="lgErr"></div><div id="tvCache"></div>');
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/index.html',html);
fs.copyFileSync('test.mp4','dist/test.mp4');
fs.mkdirSync('dist/r',{recursive:true});
fs.writeFileSync('dist/r/index.html',html.replace('<html manifest="tv.appcache">','<html>'));
fs.copyFileSync('test.mp4','dist/r/test.mp4');
const version = require('node:crypto').createHash('sha256').update(html).digest('hex');
fs.writeFileSync('dist/tv.appcache','CACHE MANIFEST\n# '+version+'\nCACHE:\n./\ntest.mp4\nNETWORK:\n*\n');
console.log('Built standalone StremCompat page ('+Buffer.byteLength(html)+' bytes)');
