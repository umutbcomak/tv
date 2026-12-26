// Request pointer lock only from a deliberate button press. On TV browsers that
// draw a separate cursor, let the viewer move it aside without seeking instead.
var tvParking=false, tvLockVideo=null, tvLockTimer, tvLockPending=false;
function tvLocked(){
  return document.pointerLockElement || document.webkitPointerLockElement || document.mozPointerLockElement;
}
function tvReleaseLock(){
  clearTimeout(tvLockTimer);
  tvLockPending=false;
  var exit=document.exitPointerLock || document.webkitExitPointerLock || document.mozExitPointerLock;
  if(exit && tvLocked() && tvLocked()===tvLockVideo){
    try {exit.call(document);} catch(ignore){}
  }
}
function tvEndParking(){
  if(!tvParking)return;
  tvParking=false;
  tvX=tvY=tvStartX=tvStartY=null;
  if(saphiVideo){
    saphiMessage.style.display='none';
    tvWakePad();
  }
}
function tvParkPointer(){
  if(!saphiVideo)return;
  tvReleaseLock();
  if(tvSection)tvPanelClose();
  tvParking=true;
  if(!saphiVideo.paused)saphiVideo.pause();
  clearTimeout(tvFade);
  clearTimeout(tvCursorTimer);
  document.documentElement.removeAttribute('data-hide-cursor');
  tvPad.style.visibility='hidden';
  saphiTell('Move the pointer to the bottom right. Press OK to resume.',true);
}
function tvParkingKey(k){
  if(k===13 || k===32 || k===49 || k===51 || k===415 || isBackKey(k)) {
    tvEndParking();
    if(saphiVideo.paused)saphiToggle();
  }
}
function tvLockFailed(){
  if(!tvLockPending || !tvLockVideo || tvLockVideo!==saphiVideo)return;
  tvLockPending=false;
  if(!tvLocked())tvParkPointer();
}
function tvLockChanged(){
  tvX=tvY=tvStartX=tvStartY=null;
  if(!tvLocked())return;
  if(tvLocked()!==tvLockVideo)return;
  if(!tvLockPending || tvLockVideo!==saphiVideo || tvParking || tvSection || saphiVideo.paused){
    tvReleaseLock();
    return;
  }
  tvLockPending=false;
  clearTimeout(tvLockTimer);
  saphiTell('Pointer locked. Pause to release.');
}
function tvHidePointer(){
  var v=saphiVideo;
  if(!v)return;
  if(tvLocked()===v || tvLockPending){tvReleaseLock();return;}
  if(tvSection)tvPanelClose();
  var lock=v.requestPointerLock || v.webkitRequestPointerLock || v.mozRequestPointerLock;
  if(!lock || !tvMotion)return tvParkPointer();
  if(v.paused)saphiToggle();
  tvLockVideo=v;
  tvLockPending=true;
  tvLockTimer=setTimeout(tvLockFailed,3000);
  try{
    var p=lock.call(v);
    if(p && p.catch)p.catch(function(){if(tvLockVideo===v)tvLockFailed();});
  }catch(ignore){tvLockFailed();}
}
['pointerlockchange','webkitpointerlockchange','mozpointerlockchange'].forEach(function(n){
  document.addEventListener(n,tvLockChanged,false);
});
['pointerlockerror','webkitpointerlockerror','mozpointerlockerror'].forEach(function(n){
  document.addEventListener(n,tvLockFailed,false);
});
