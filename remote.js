// Legacy TV browsers may turn the D-pad into mouse movement before it reaches JS.
// The dedicated entry point shares account storage with the normal bookmark.
// It also loads independently of any stale Application Cache entry for the home page.
var tvRemoteEntry = /\/r\/(?:index\.html)?$/.test(location.pathname);
if (tvRemoteEntry) lsRawSet('saphiMotion','1');
var tvMotion = tvRemoteEntry || lsRaw('saphiMotion','1') === '1', tvLastKey = 0, tvMoveAt = 0, tvStepAt = 0;
var tvX, tvY, tvStartX, tvStartY, tvLastDirection, tvFade;
var tvPad = document.createElement('div');
tvPad.id = 'tvPad';
document.body.appendChild(tvPad);
function tvButton(host,label,action) {
  var el = document.createElement('button');
  el.type = 'button';
  el.tabIndex = -1;
  el.textContent = label;
  el.onclick = function(e){e.preventDefault();e.stopPropagation();el.blur();action();};
  host.appendChild(el);
  return el;
}
function tvPress(k) {
  var action = function(name) {
    var ev = document.createEvent('Event');
    ev.initEvent(name,true,true);
    ev.keyCode = k;
    ev.tvVirtual = true;
    document.dispatchEvent(ev);
  };
  action('keydown');
  action('keyup');
}
function tvKey(e) {
  var k = e.keyCode || e.which;
  if (e.tvVirtual || /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName)) return k;
  if (k>=96 && k<=105) k-=48;
  if (k===13 || k>=37 && k<=40) tvLastKey=Date.now();
  if (k === 13 && e.key === 'Back') return 27;
  return ({48:27,50:38,52:37,53:13,54:39,56:40,29460:27,10009:27})[k] ||
    ({ArrowLeft:37,ArrowRight:39,ArrowUp:38,ArrowDown:40,Enter:13,Back:27,GoBack:27})[e.key] || k;
}
function tvDrawPad() {
  tvPad.innerHTML = '';
  tvPad.className = tvMotion ? 'motion' : '';
  if(tvMotion)document.documentElement.setAttribute('data-motion','on');
  else document.documentElement.removeAttribute('data-motion');
  if (saphiVideo && !saphiTest) {
    tvButton(tvPad,'Hide pointer',tvHidePointer);
    tvButton(tvPad,'CC  Subtitles',function(){tvPanelOpen('subs');});
    tvButton(tvPad,'Options',function(){tvPanelOpen('main');});
  }
  if (tvMotion || saphiVideo) tvButton(tvPad,'Back',function(){tvPress(27);});
  var toggle=tvButton(tvPad,tvMotion ? 'Remote ON' : 'Remote OFF',function(){
    tvMotion = !tvMotion;
    lsRawSet('saphiMotion',tvMotion?'1':'0');
    tvDrawPad();
    var note = tvMotion ? 'Tap an arrow to move. Press OK anywhere to select. 0 goes back.' : 'Pointer mode';
    if (saphiVideo) saphiTell(note); else toast(note,5000);
  });
  toggle.setAttribute('aria-pressed',tvMotion?'true':'false');
  toggle.setAttribute('title',tvMotion?'Switch to pointer':'Turn on remote mode');
  tvWakePad();
}
// Keep receiving SAPHI's mouse movements as remote input even with the cursor hidden.
var tvCursorTimer;
function tvSyncCursor(pointerMoved) {
  var root = document.documentElement;
  clearTimeout(tvCursorTimer);
  if (!saphiVideo || saphiVideo.paused || saphiVideo.ended || tvSection || saphiVideo.error) {
    root.removeAttribute('data-hide-cursor');
  } else if (pointerMoved && !tvMotion) {
    root.removeAttribute('data-hide-cursor');
    tvCursorTimer=setTimeout(function(){tvSyncCursor(false);},1600);
  } else if (!root.hasAttribute('data-hide-cursor')) {
    root.setAttribute('data-hide-cursor','1');
  }
}
function tvWakePad() {
  if(tvParking)return;
  tvSyncCursor(false);
  tvPad.style.visibility='visible';
  clearTimeout(tvFade);
  if (saphiVideo && !saphiVideo.paused) tvFade=setTimeout(function(){tvPad.style.visibility='hidden';},4100);
}
function tvInsidePad(target) { return target && (tvPad.contains(target) || (tvPanel && tvPanel.contains(target))); }
function tvEditing() { return /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName); }
window.addEventListener('mousemove',function(e) {
  var x=e.clientX,y=e.clientY,now=Date.now(),gap=now-tvMoveAt,px=tvX,py=tvY;
  if(tvParking)return;
  if(saphiVideo && tvLocked()===saphiVideo){
    px=px||0;py=py||0;
    if(tvX==null){tvStartX=px;tvStartY=py;}
    x=px+(e.movementX||e.webkitMovementX||e.mozMovementX||0);
    y=py+(e.movementY||e.webkitMovementY||e.mozMovementY||0);
  }
  tvMoveAt=now;tvX=x;tvY=y;
  if (saphiVideo && (gap>250 || tvPad.style.visibility==='hidden')) tvWakePad();
  if (saphiVideo && !tvMotion) tvSyncCursor(true);
  if (!tvMotion || tvEditing() || tvPad.contains(e.target) || now-tvLastKey<300 || px==null) {
    tvStartX=x;tvStartY=y;return;
  }
  if (gap>220) { tvStartX=px;tvStartY=py; }
  // Repositioning the pointer by a long distance should not scroll through titles.
  if(Math.abs(x-px)>window.innerWidth/5 || Math.abs(y-py)>window.innerHeight/5) {tvStartX=x;tvStartY=y;return;}
  var dx=x-tvStartX,dy=y-tvStartY;
  if (Math.max(Math.abs(dx),Math.abs(dy))<2) return;
  var k=Math.abs(dx)>Math.abs(dy)?(dx>0?39:37):(dy>0?40:38);
  if (now-tvStepAt<185 && gap<100 && tvLastDirection===k) return;
  tvStepAt=now;tvLastDirection=k;tvStartX=x;tvStartY=y;
  tvPress(k);
},true);
window.addEventListener('click',function(e) {
  if(tvParking){e.preventDefault();e.stopPropagation();tvParkingKey(13);return;}
  if (tvInsidePad(e.target) || tvEditing() || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  if (tvMotion) {
    e.preventDefault();e.stopPropagation();
    if (Date.now()-tvLastKey>240) tvPress(13);
  }
},true);
window.addEventListener('keydown',function(e) {
  if (e.tvVirtual || tvEditing() || saphiVideo) return;
  if (e.keyCode===57 || e.keyCode===105) {
    e.preventDefault();e.stopPropagation();
    if (!e.repeat) tvPad.lastChild.click();
  }
},true);
tvDrawPad();
