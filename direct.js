// A single-page player uses the television's built-in decoder. Never send links to the Mac.
var saphiVideo = null, saphiMessage, saphiTimer, saphiTest, saphiPosition;
function saphiTell(text, keep) {
  clearTimeout(saphiTimer);
  saphiMessage.textContent = text;
  saphiMessage.style.display = 'block';
  if (!keep) saphiTimer = setTimeout(function(){ saphiMessage.style.display = 'none'; },3200);
}
function saphiClose() {
  if (!saphiVideo) return;
  clearTimeout(saphiTimer);
  var v = saphiVideo;
  tvEndParking();
  tvReleaseLock();
  clearTimeout(tvWatchdog);
  if(tvCC)clearInterval(tvCC.timer);
  tvSection='';tvPanel=null;tvCC=null;tvChoices=[];
  v.onplay = v.onpause = null;
  tvStopDrawing();
  v.ontimeupdate = null;
  document.documentElement.removeAttribute('data-tv-playing');
  saphiVideo = null;
  tvDrawPad();
  idleTouch();
  if (saphiPosition && v.currentTime > 0 && lsRaw('noHistory','false') !== 'true')
    lsRawSet(saphiPosition, v.ended ? '0' : String(Math.floor(v.currentTime)));
  v.onplaying = v.onerror = v.onended = v.onloadedmetadata = null;
  v.pause();
  v.removeAttribute('src');
  v.load();
  document.body.removeChild(v.parentNode);
  if (saphiTest) login.paint();
}
function saphiToggle() {
  var v = saphiVideo;
  if (!v) return;
  if (!v.paused) {
    v.pause();
    saphiTell('Paused   ·   OK to resume   ·   Back to close',true);
  } else {
    if (tvReady) saphiMessage.style.display='none';
    var p = v.play();
    if (p && p.catch) p.catch(function(){
      if (saphiVideo === v && !v.error) saphiTell('Press OK to play',true);
    });
  }
}
function saphiPlay(url, test, key, info) {
  saphiClose();
  stopIdleTrailer();
  var frame = document.createElement('div'), v = document.createElement('video');
  saphiVideo = v;
  tvReady = tvSwitched = false;
  document.documentElement.setAttribute('data-tv-playing','1');
  saphiPosition = key;
  saphiTest = test;
  frame.id = 'tvPlayer';
  frame.appendChild(v);
  saphiMessage = document.createElement('div');
  saphiMessage.id='tvNotice';
  frame.appendChild(saphiMessage);
  document.body.appendChild(frame);
  v.onplay = tvWakePad;
  v.onpause = function(){if(v.paused)tvReleaseLock();tvWakePad();};
  tvCcInit(v,frame,info);
  saphiTell('Loading video…   ·   Back to close',true);
  v.onloadedmetadata = function(){
    var resume = key && lsRaw('noHistory','false') !== 'true' && parseInt(lsRaw(key,'0'),10);
    if (resume > 15 && resume < v.duration - 10) {
      try { v.currentTime = resume; } catch (e) {}
    }
  };
  v.onplaying = tvStartPicture;
  tvWatchdog = setTimeout(function(){
    if (v !== saphiVideo || tvReady) return;
    if (test) {
      $('lgErr').textContent = 'Video did not start. Try the direct MP4 link.';
      saphiClose();
    } else saphiTell('Still loading. Press Back to choose another source.',true);
  },20000);
  v.onerror = function(){
    tvEndParking();tvReleaseLock();tvWakePad();
    var msg = 'Cannot play this video (error ' + (v.error ? v.error.code : '?') + ').';
    if (test) { $('lgErr').textContent = msg; saphiClose(); return; }
    saphiTell(msg + '   Press Back.',true);
  };
  v.onended = function(){
    if (test) $('lgErr').textContent = 'No picture confirmed. Try the direct MP4 link below.';
    saphiClose();
  };
  v.onclick = function(e){e.stopPropagation();if(tvSection)tvPanelClose();else tvConfirm();};
  v.width = window.innerWidth || 1280;
  v.height = window.innerHeight || 720;
  v.preload = 'auto';
  v.src = url;
  saphiToggle();
}
function playUrl(source,type,id,vid) {
  var s = typeof source === 'string' ? {url:source} : source;
  if (!s || !/^https?:\/\//i.test(s.url) || (s.headers && Object.keys(s.headers).length))
    return toast('Choose a direct video link supported by the TV.',5000);
  saphiPlay(s.url,false,'beta_saphiTime_'+PRE+type+'_'+id+'_'+vid,{stream:s,type:type,vid:vid||id});
}
window.addEventListener('keydown',function(e) {
  if (!saphiVideo) return;
  var k = tvKey(e), v = saphiVideo;
  if (tvParking) {
    if(k>=37 && k<=40)return;
    if(!e.repeat)tvParkingKey(k);
  }
  else if(!saphiTest && (k===49 || k===97)){if(!e.repeat)tvHidePointer();}
  else if(!saphiTest && (k===51 || k===99)){if(!e.repeat)tvParkPointer();}
  else if (tvSection) tvPanelKey(k);
  else if (!saphiTest && (k===55 || k===103 || k===403 || k===460)) tvPanelOpen('subs');
  else if (!saphiTest && (k===40 || k===57 || k===105)) tvPanelOpen('main');
  else if (k === 40) {
    tvSwitched = true;
    tvShowMode(tvMode ? 0 : 1);
    if (!saphiTest) lsRawSet('tvPicture',String(tvMode));
  }
  else if (k === 38) tvFullscreen();
  else if (k === 13) { if (!e.repeat) tvConfirm(); }
  else if (k === 32 || k === 415 || k === 19 || k === 179) saphiToggle();
  else if (isBackKey(k) || k === 413) saphiClose();
  else if (k === 37 || k === 39 || k === 412 || k === 417) {
    try {
      v.currentTime = Math.max(0,Math.min(v.duration || Infinity,v.currentTime + (k === 37 || k === 412 ? -1 : 1) * (parseInt(lsRaw('seekStep','10'),10) || 10)));
      saphiTell(Math.floor(v.currentTime/60)+'m '+Math.floor(v.currentTime%60)+'s');
    } catch (err) {}
  } else return;
  e.preventDefault();
  e.stopPropagation();
},true);
