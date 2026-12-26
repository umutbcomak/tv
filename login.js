// Keep upstream's Stremio QR flow. No email/password form on the LAN page.
function tvCacheStatus() {
  var el = $('tvCache'), cache;
  if (location.protocol === 'https:') {
    el.textContent = 'Save this page in your TV bookmarks.';
    return;
  }
  try { cache = window.applicationCache; } catch (err) {}
  if (!cache) { el.textContent = 'Keep this tab open. Reopening may need the Mac.'; return; }
  function update() {
    var ready = cache.status === 1 || cache.status === 4;
    el.textContent = ready ? 'Page cached. Bookmark this address and test reopening it.' :
      'Keep this tab open. Reopening may need the Mac.';
  }
  update();
  var events = ['cached','noupdate','updateready','error','obsolete'];
  for (var i=0; i<events.length;i++) cache.addEventListener(events[i],update,false);
}
tvCacheStatus();
login.zone = 'btn';
login.paint = function() {
  $('lgAccount').textContent = 'Use your Stremio account to access your library and add-ons.';
  $('lgNote').textContent = 'Unofficial client for direct video links. Only link a TV you trust.';
  $('lgEmailTitle').textContent = 'StremCompat for SAPHI';
  $('lgBtn').textContent = 'Test picture';
  $('tvRefresh').className = this.zone === 'refresh' ? 'f' : '';
  $('tvFile').className = this.zone === 'file' ? 'f' : '';
  $('lgBtn').className = this.zone === 'btn' ? 'f' : '';
  $('lgLang').className = this.zone === 'lang' ? 'f' : '';
  $('tvInfo').textContent = 'Press OK when you see moving colors. The second mode starts after 4 seconds.';
};
login.doEmail = function() {
  if (!saphiVideo) saphiPlay('test.mp4',true,null);
};
function refreshQr() {
  login.stopQr();
  $('lgQrImg').removeAttribute('src');
  $('lgCode').textContent = '';
  login.setStatus('generatingCode');
  login.startQr();
}
$('tvRefresh').onclick = refreshQr;
login.key = function(k) {
  var zones = ['lang','btn','refresh','file'], i = zones.indexOf(this.zone);
  if (k === 38 || k === 40) {
    this.zone = zones[(i + (k === 38 ? -1 : 1) + zones.length) % zones.length];
    this.paint();
  } else if (k === 13) {
    if (this.zone === 'lang') this.chooseLanguage();
    else if (this.zone === 'refresh') refreshQr();
    else if (this.zone === 'file') location.assign('test.mp4');
    else this.doEmail();
  }
  return true;
};
