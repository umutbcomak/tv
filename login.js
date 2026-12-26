// Keep upstream's Stremio QR flow. No email/password form on the LAN page.
function tvCacheStatus() {
  var el = $('tvCache'), cache;
  if (location.protocol === 'https:') {
    el.textContent = 'Bookmark this page to open it directly on the TV.';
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
  $('lgEmailTitle').textContent = 'StremCompat for SAPHI';
  $('lgBtn').textContent = 'Test picture · 2 modes';
  $('lgBtn').className = this.zone === 'btn' ? 'f' : '';
  $('lgLang').className = this.zone === 'lang' ? 'f' : '';
  $('tvInfo').textContent = 'Watch for moving colors. The picture mode changes after 4 seconds. Press OK when you see the colors.';
};
login.doEmail = function() {
  if (!saphiVideo) saphiPlay('test.mp4',true,null);
};
login.key = function(k) {
  if (k === 38 || k === 40) { this.zone = this.zone === 'lang' ? 'btn' : 'lang'; this.paint(); }
  else if (k === 13) {
    if (this.zone === 'lang') this.chooseLanguage();
    else this.doEmail();
  }
  return true;
};
