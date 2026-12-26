// Browser-readable SRT/WebVTT files and media tracks exposed by the TV.
// Only the viewer's configured Stremio add-ons receive subtitle requests.
var tvCC, tvPanel, tvSection, tvIndex, tvChoices, tvWasPlaying, tvReturnIndex;
function tvLang(s) {
  var code=String(s||'und').toLowerCase().split(/[-_]/)[0];
  var short={eng:'en',english:'en',tur:'tr',turkish:'tr',ita:'it',jpn:'ja',ara:'ar',spa:'es',por:'pt',deu:'de',ger:'de',fra:'fr',fre:'fr',rus:'ru',nld:'nl',kor:'ko',zho:'zh',chi:'zh',pol:'pl'};
  return Object.prototype.hasOwnProperty.call(short,code)?short[code]:code;
}
function tvLabel(lang) {return lang==='und'?'Unknown language':String(sourceLanguageLabel(lang));}
function tvParse(text) {
  var blocks=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split(/\n[ \t]*\n/), list=[];
  function time(t){
    var parts=t.replace(',','.').split(':'), n=0;
    for(var j=0;j<parts.length;j++) n=n*60+Number(parts[j]);
    return n;
  }
  for(var i=0;i<blocks.length && list.length<25000;i++){
    var m=blocks[i].match(/(?:^|\n)\s*([\d:]+[.,]\d+)\s*-->\s*([\d:]+[.,]\d+)[^\n]*\n([\s\S]+)/);
    if (!m) continue;
    var line=m[3].replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>|\{\\[^}]*\}/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ').replace(/&#39;/g,"'").replace(/&quot;/g,'"').trim();
    if(line && time(m[2])>time(m[1]))list.push({a:time(m[1]),b:time(m[2]),text:line.slice(0,600)});
  }
  return list.sort(function(a,b){return a.a-b.a;});
}
function tvRenderCaption() {
  if (!tvCC || !saphiVideo) return;
  var c=tvCC,t=saphiVideo.currentTime-c.delay,lo=0,hi=c.cues.length,lines=[];
  while(lo<hi){var mid=(lo+hi)>>1;if(c.cues[mid].a<=t)lo=mid+1;else hi=mid;}
  for(var j=Math.max(0,lo-4);j<lo;j++)if(c.cues[j].b>t)lines.push(c.cues[j].text);
  var next=lines.join('\n');
  if(c.last!==next){c.box.textContent=next;c.last=next;}
}
function tvTracks(kind){
  var list=saphiVideo && saphiVideo[kind], out=[];
  if(list)for(var j=0;j<list.length;j++){
    if(kind==='textTracks' && !/^(captions|subtitles)$/.test(list[j].kind))continue;
    out.push(list[j]);
  }
  return out;
}
function tvCcInit(v,frame,info) {
  var box=document.createElement('span');
  box.id='tvCaptions';frame.appendChild(box);
  tvPanel=document.createElement('aside');tvPanel.id='tvOptions';frame.appendChild(tvPanel);
  tvPanel.style.display='none';
  tvSection='';tvReturnIndex=0;
  var c=tvCC={box:box,info:info,cues:[],last:'',track:null,delay:0,request:0,
    size:Number(lsRaw('tvSubSize','1')),pending:0,asked:false,failed:0,tracks:[],seen:{},status:'',manual:false};
  box.className='size'+c.size;
  c.timer=setInterval(tvRenderCaption,120);
  tvDrawPad();
  if (info && info.stream) tvAddSubs(c,info.stream.subtitles,'Stream');
  if (info && lsRaw('tvSubPref','')) tvFindSubs();
}
function tvAddSubs(c,list,provider) {
  if(!Array.isArray(list))return;
  for(var j=0;j<list.length && c.tracks.length<600;j++){
    var s=list[j]||{}, u=s.url;
    if (!/^https?:\/\//i.test(u) || c.seen[u])continue;
    c.seen[u]=true;
    var lang=tvLang(s.lang||s.language);
    c.tracks.push({url:u,lang:lang,provider:provider,label:s.subtitleFileName||s.releaseName||s.title||''});
  }
}
function tvFindSubs(){
  var c=tvCC;
  if(!c || c.asked || !c.info)return;
  c.asked=true;
  var i=c.info,ads=addonsForVideo(remoteAddons(),'subtitles',i.type,i.vid,knownTwin(i.vid));
  c.pending=ads.length;
  function done(){
    if(c!==tvCC)return;
    if(!c.pending && !c.manual && lsRaw('tvSubPref','')){
      var lang=lsRaw('tvSubPref',''),tracks=tvSubtitleTracks();
      for(var n=0;n<tracks.length;n++)if(tracks[n].lang===lang){tvPickSub(tracks[n],true);break;}
    }
    if(tvSection==='subs') tvPanelPaint();
  }
  if(!ads.length)done();
  ads.forEach(function(ad){
    var file=i.stream.filename;
    function ask(extra) {
      xhrJson(addonResourceUrl(ad,'subtitles',ad.type,ad.vid,extra),function(data){
        if(tvCC!==c)return;
        if(extra && !(data && data.subtitles && data.subtitles.length))return ask(null);
        if(!data)c.failed++;
        tvAddSubs(c,data && data.subtitles,ad.name);
        c.pending--;done();
      },9000);
    }
    ask(file?{filename:file}:null);
  });
}
function tvSubtitleTracks() {
  var tracks=tvTracks('textTracks').map(function(t){
    return {native:t,lang:tvLang(t.language||t.label),provider:'In video',label:t.label};
  }).concat(tvCC.tracks);
  function rank(t){return t.lang==='en'?0:t.lang==='tr'?1:2;}
  tracks.forEach(function(t,i){t.order=i;});
  tracks.sort(function(a,b){return rank(a)-rank(b)||a.lang.localeCompare(b.lang)||a.order-b.order;});
  return tracks;
}
function tvPickSub(track,automatic){
  var c=tvCC,req=++c.request;
  if(!automatic)c.manual=true;
  function active(){return c===tvCC && req===c.request;}
  function use(cues){
    if(!active())return;
    tvTracks('textTracks').forEach(function(t){try{t.mode='disabled';}catch(e){}});
    if(track && track.native)track.native.mode='showing';
    c.track=track;c.cues=cues;c.status='';tvRenderCaption();
    if(!automatic)lsRawSet('tvSubPref',track?track.lang:'');
    if(tvSection==='subs' && !automatic) tvPanelClose();
    if(!automatic) saphiTell(track?'Subtitles · '+tvLabel(track.lang):'Subtitles off');
  }
  if(!track||track.native)return use([]);
  function fail(){
    if(!active())return;
    c.status='Could not read this subtitle. Try another track.';
    if(tvSection==='subs')tvPanelPaint();else saphiTell(c.status);
  }
  c.status='Loading '+tvLabel(track.lang)+'…';
  if(tvSection==='subs')tvPanelPaint();
  try{
    var x=new XMLHttpRequest();
    x.open('GET',track.url,true);x.timeout=12000;
    x.onload=function(){
      if(!active())return;
      if(x.status<200||x.status>=300||x.responseText.length>4000000)return fail();
      var cues=tvParse(x.responseText);
      if(cues.length)use(cues);else fail();
    };
    x.onerror=x.ontimeout=fail;x.send();
  }catch(e){fail();}
}
function tvPanelOpen(section){
  if(!tvSection) {
    tvReturnIndex=0;
    tvWasPlaying=!saphiVideo.paused;
    saphiVideo.pause();
    saphiMessage.style.display='none';
  }
  tvSection=section;tvIndex=0;
  if(section==='subs'){tvCC.manual=true;tvFindSubs();}
  tvWakePad();
  tvPanelPaint();
}
function tvPanelClose(){
  if(!tvSection)return;
  tvSection='';
  tvPanel.style.display='none';
  if(tvWasPlaying && saphiVideo.paused)saphiToggle();
  tvWakePad();
}
function tvPanelBack(){
  if(tvSection==='main')tvPanelClose();
  else {tvSection='main';tvIndex=tvReturnIndex||0;tvPanelPaint();}
}
function tvPanelPaint(){
  if(!tvCC||!tvSection)return;
  var c=tvCC,heading='Playback',hint='↑ ↓   Choose       OK   Select       0   Back';
  tvChoices=[];
  function add(label,value,fn){tvChoices.push({label:label,value:value,fn:fn});}
  if(tvSection==='main'){
    add('Subtitles',c.track?tvLabel(c.track.lang):'Off',function(){tvReturnIndex=0;tvPanelOpen('subs');});
    var audio=tvTracks('audioTracks'),active='Default';
    audio.forEach(function(t){if(t.enabled)active=t.label||tvLabel(tvLang(t.language));});
    add('Audio',active,function(){tvReturnIndex=1;tvPanelOpen('audio');});
    add('Subtitle size',['Small','Medium','Large','Extra large'][c.size],function(d){
      c.size=(c.size+(d||1)+4)%4;c.box.className='size'+c.size;
      lsRawSet('tvSubSize',String(c.size));tvPanelPaint();
    });
    add('Subtitle delay',(c.delay>0?'+':'')+c.delay.toFixed(1)+' s',function(d){
      c.delay=d?Math.max(-15,Math.min(15,c.delay+d*0.5)):0;
      tvRenderCaption();tvPanelPaint();
    });
    add('Picture',tvMode?'Canvas':'Video',function(){
      tvShowMode(tvMode?0:1);lsRawSet('tvPicture',String(tvMode));tvPanelClose();
    });
    add('Hide pointer','1',tvHidePointer);
    add('Park pointer','3',tvParkPointer);
    add('Fullscreen','',function(){tvPanelClose();tvFullscreen();});
    add('Return to title','',saphiClose);
    if(tvIndex===3)hint='← Earlier   → Later   OK resets   ·   External files only';
    if(tvIndex===2)hint='← Smaller   → Larger   ·   External files only';
  }else if(tvSection==='audio'){
    heading='Audio';
    var aud=tvTracks('audioTracks');
    if(!aud.length)hint='This browser only provides the default audio.';
    aud.forEach(function(t,i){
      add(t.label||tvLabel(tvLang(t.language))+' '+(i+1),t.enabled?'Playing':'',function(){
        aud.forEach(function(a){a.enabled=a===t;});tvPanelClose();
      });
    });
  }else{
    heading='Subtitles';
    add('Off',!c.track?'Selected':'',function(){tvPickSub(null);});
    var items=tvSubtitleTracks(),counts={};
    items.forEach(function(t){
      var label=tvLabel(t.lang),key=label+' '+t.provider;
      counts[key]=(counts[key]||0)+1;
      var selected=c.track && (t.native?t.native===c.track.native:t.url===c.track.url);
      add(label+'  ·  '+t.provider+' '+counts[key],selected?'Selected':t.label||'',function(){tvPickSub(t);});
    });
    if(c.pending)hint='Checking your subtitle add-ons…';
    else if(!items.length)hint=c.failed?'The TV could not reach the subtitle add-ons.':'No accessible tracks. Check your Stremio subtitle add-ons.';
    else hint='English first   ·   ← →   Jump 5 tracks';
    if(c.status)hint=c.status;
  }
  tvPanel.innerHTML='';
  tvPanel.style.display='block';
  var h=document.createElement('header');h.textContent=heading;
  tvButton(h,'×',tvPanelClose);tvPanel.appendChild(h);
  var list=document.createElement('section');tvPanel.appendChild(list);
  var chosen;
  tvIndex=Math.max(0,Math.min(tvChoices.length-1,tvIndex));
  var first=tvSection==='subs'?Math.floor(tvIndex/7)*7:0;
  var last=tvSection==='subs'?Math.min(tvChoices.length,first+7):tvChoices.length;
  tvChoices.slice(first,last).forEach(function(item,pos){
    var i=pos+first;
    var row=tvButton(list,item.label,function(){tvIndex=i;item.fn(0);});
    if(tvSection==='main' && i===3){
      row.onclick=function(e){e.preventDefault();e.stopPropagation();tvIndex=i;
        var rect=row.getBoundingClientRect(),f=(e.clientX-rect.left)/rect.width;
        item.fn(f<0.4?-1:f>0.6?1:0);
      };
      row.textContent='−  Delay  +';
    }
    var value=document.createElement('span');value.textContent=item.value;row.appendChild(value);
    if(i===tvIndex){row.className='picked';chosen=row;}
  });
  if(tvSection==='subs' && tvChoices.length>7){
    var pages=document.createElement('nav');tvPanel.appendChild(pages);
    if(first)tvButton(pages,'‹ Previous',function(){tvIndex=first-7;tvPanelPaint();});
    if(last<tvChoices.length)tvButton(pages,'Next ›',function(){tvIndex=last;tvPanelPaint();});
  }
  var foot=document.createElement('footer');foot.textContent=hint;tvPanel.appendChild(foot);
  if(chosen)list.scrollTop=Math.max(0,chosen.offsetTop-(list.clientHeight-chosen.offsetHeight)/2);
}
function tvPanelKey(k){
  if(isBackKey(k)||k===413)return tvPanelBack();
  if(k===13 && tvChoices[tvIndex])return tvChoices[tvIndex].fn(0);
  if(k===37||k===39){
    if(tvSection==='main' && (tvIndex===2 || tvIndex===3))return tvChoices[tvIndex].fn(k===37?-1:1);
    if(tvSection==='subs')tvIndex+=k===37?-5:5;
    else if(k===37)return tvPanelBack();
    else if(tvChoices[tvIndex])return tvChoices[tvIndex].fn(0);
  }
  if(k===38||k===40)tvIndex+=k===38?-1:1;
  tvPanelPaint();
}
