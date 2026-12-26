// Some TV browsers composite HTML above the video plane. Hide the app underneath.
// Canvas is an optional fallback and may be too slow for large videos.
var tvCanvas, tvDraw, tvMode, tvSwitched, tvWatchdog, tvReady;
function tvStopDrawing() {
  clearInterval(tvDraw);
  if (tvCanvas && tvCanvas.parentNode) tvCanvas.parentNode.removeChild(tvCanvas);
  tvCanvas = null;
}
function tvModeName() { return tvMode ? '2 · Canvas' : '1 · Video'; }
function tvShowMode(n) {
  var v = saphiVideo;
  tvStopDrawing();
  tvMode = n;
  if (n) {
    try {
      tvCanvas = document.createElement('canvas');
      tvCanvas.width = 640;
      tvCanvas.height = 360;
      v.parentNode.insertBefore(tvCanvas, saphiMessage);
      var ctx = tvCanvas.getContext('2d');
      if (!ctx) throw Error('canvas');
      var draw = function() {
        if (!tvCanvas || v !== saphiVideo || v.readyState < 2 || !v.videoWidth) return;
        var w = Math.min(v.videoWidth, 960), h = Math.round(w * v.videoHeight / v.videoWidth);
        if (tvCanvas.width !== w || tvCanvas.height !== h) {
          tvCanvas.width = w;
          tvCanvas.height = h;
          var ratio = (w/h) / (window.innerWidth/window.innerHeight);
          tvCanvas.style.width = Math.min(1,ratio)*100+'%';
          tvCanvas.style.height = Math.min(1,1/ratio)*100+'%';
          tvCanvas.style.left = Math.max(0,(1-ratio)*50)+'%';
          tvCanvas.style.top = Math.max(0,(1-1/ratio)*50)+'%';
        }
        try { ctx.drawImage(v,0,0,w,h); }
        catch(e) {
          tvStopDrawing(); tvMode = 0;
          saphiTell('Canvas unavailable. Press Up for fullscreen.',true);
        }
      };
      draw();
      if (tvCanvas) tvDraw = setInterval(draw,42);
    } catch(e) { tvStopDrawing(); tvMode = 0; }
  }
  tvHint();
}
function tvHint() {
  if (saphiTest) saphiTell(tvModeName() + '   ·   Press OK only if you see moving colors',true);
  else saphiTell(tvModeName() + '   ·   OK pauses   ·   Down changes picture mode   ·   Up for fullscreen');
}
function tvStartPicture() {
  var v = saphiVideo;
  if (!v || tvReady) return;
  tvReady = true;
  clearTimeout(tvWatchdog);
  tvShowMode(saphiTest ? 0 : Number(lsRaw('tvPicture','0') === '1'));
  if (!saphiTest) return;
  $('lgErr').textContent = 'Waiting for you to confirm the picture.';
  v.ontimeupdate = function() {
    if (!tvSwitched && v.currentTime >= 4) { tvSwitched = true; tvShowMode(1); }
  };
}
function tvConfirm() {
  if (!saphiTest || !tvReady) return saphiToggle();
  lsRawSet('tvPicture',String(tvMode));
  $('lgErr').textContent = tvModeName() + ' saved. You can now link your Stremio account.';
  saphiClose();
}
function tvFullscreen() {
  var v = saphiVideo;
  var go = v.requestFullscreen || v.webkitRequestFullscreen || v.webkitEnterFullscreen || v.mozRequestFullScreen;
  function failed() { if (v === saphiVideo) saphiTell('Fullscreen unavailable. Try Down for the other picture mode.'); }
  if (!go) return failed();
  try {
    var p = go.call(v);
    if (p && p.catch) p.catch(failed);
  } catch(e) { failed(); }
}
