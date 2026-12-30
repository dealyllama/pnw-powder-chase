'use strict';
/* PNW Powder Chase — blind rebuild from SPEC.md. Classic script; no modules. */

/* ============================ data (§4, verbatim) ============================ */
var resorts=[
['Snoqualmie Pass','WA','Silver Fir','I-90 • Cascade foothills','#65539d','#ffa084','#777fc1',.64,1,'Summit Cruiser','Silver Fir Glades','Alpental Chutes'],
['Crystal Mountain','WA','Mt. Rainier Gondola','White River Valley • Rainier','#2685db','#ffeec6','#739bcc',.33,.63,'Forest Queen Express','Green Valley Powder','Northway Drops'],
['Stevens Pass','WA','Skyline','Skykomish Valley • Night skiing','#101848','#9c76bc','#454481',.65,1.25,'Skyline Nights','Backside Woods','Seventh Heaven'],
['Mission Ridge','WA','Wenatchee Express','Wenatchee • Columbia River','#19a4ce','#fff0b6','#87a8bb',.72,.48,'Wenatchee Flyer','Larch Lane','Bomber Cliffs'],
['Whistler','BC','Whistler Village Gondola','Whistler Village • Coast Mountains','#55439b','#ffb4a1','#756fbc',.38,.68,'Olympic Rush','Harmony Glades','Peak to Creek Drops'],
['Revelstoke','BC','Revelation Gondola','Columbia River • Mount Mackenzie','#3188a7','#ffe4b5','#5691a5',.71,1.1,'Mackenzie Mile','Selkirk Stash','North Bowl'],
['Mt Baker','WA','Chair 8','Heather Meadows • Mount Shuksan','#637a96','#ecf6ff','#8c9db6',.38,1.35,'Heather Dash','Hemlock Heaven','Shuksan Cornices']];

var parks=[
 ['Central Session','Boxes & mellow tables','#00c9c1',19,68,2,'B0 T0 R2 B-2 T1 A0 R-3/B3 T0 K2 H-2 C0 T0 R-3/A3 J0'],
 ['Rainier Airspace','Hips & step-downs','#ff732b',24,91,5,'L0 H-3 J2 T0 C-2 H3 L-1 J0 R-3/H3 H2 A0 J0'],
 ['Skykomish Afterglow','Neon night rails','#ed57fa',21,72,3,'R0 K2 T-1 A-3 C2 R-3/K3 H0 C-2 A2 B0 K-2 T1 R3 J0'],
 ['Hundredth Lap','Quick rope-tow laps','#ff5141',18,57,1,'B0 R-2/B2 T0 K1 R-2 C2 T0 A-1 K-2/B2 T1 R0 H-2 T0'],
 ['Blackcomb Flight Deck','Big air & spines','#fe3269',27,104,2,'R0 T0 J0 J0 A-2 S1 K0 J-2/H4 C2 S-2 T0 J0 J0'],
 ['Revy Switchyard','Split lines & long slides','#00bca4',22,83,4,'B0 B-3/R3 H1 C-2/T4 K0 T2 R-3/A3 H0 B-3/C3 J-1 A0 K-2/B3 T0 R2 J0'],
 ['Heather Sticks','Log rides & snow pillows','#dc822f',20,78,5,'L0 P-2 H2 L-3/P3 P1 C0 P-3 L2 H0 L-3/L3 P2 A-1 P0 J0']
];
for(var _pi=0;_pi<parks.length;_pi++)resorts[_pi][12]=parks[_pi][0];

var tricks=['Straight air','Tuck','Spread eagle','Daffy','Twister','Crossed skis','Safety grab','360','Backflip'];
var slides=['Rail slide','Nose press','Tail press','Switch-up','One-foot slide','Pretzel out'];
var features={B:'Funbox',R:'Down rail',L:'Log ride',C:'C rail',A:'Rainbow rail',K:'Kink rail',T:'Tabletop',H:'Hip jump',J:'Big air',P:'Pillow',S:'Spine'};
var apres=[
 ['snoqualmie','Apres in the hot tub?','A skier in a steaming outdoor hot tub surrounded by snowy firs'],
 ['crystal','Apres at Snorting Elk?','A skier raising a beer in a warm timber lodge'],
 ['stevens','Apres in Leavenworth?','A woman in a traditional dirndl in a snowy Bavarian village'],
 ['mission','Apres in my Camper Van?','A skier welcoming you to her camper van'],
 ['whistler','Apres at Longhorn','A DJ playing to a lively après-ski crowd'],
 ['revelstoke','Apres in my igloo?','A skier beside a glowing igloo under the northern lights'],
 ['baker','Apres in the Lot with the boys!!!','Ski buddies gathered around a campfire in the snowy parking lot']
];
var GEAR8=['#fa5530','#ffbc23','#27dfcd','#3787ff','#c278ff','#ff5195','#f4fbff','#27314d'];

/* ============================ state (§3) ============================ */
var phase='home', mode=0, m=0;
var speed=0, pos=0, x=0, stars=0, hits=0, elapsed=0;
var colors=['#fa5530','#ffbc23','#27dfcd'];
var alaska=false, take=0, paused=false;
var ak={slides:0,drops:0,carve:0,next:0,outcrops:[],lips:[],track:[],dust:[],text:'',textT:0,wrap:0,flip:false,camX:0,slide:null};

/* run-local physics */
var clock=0, vx=0, jump=0, vy=0, lean=0, skid=0, brakeSide=1, immune=0, airtime=0, flash=0, air=false;
var lengthRun=1200, trail=[], spray=[], snowP=[];
var objects=[], parkFeatures=[];
var grind=null, grinds=0, styleId=0, stance=1, bonus=0, callout=null;
var trickIdx=0, trick=0, parkSeq=[];
var camX=0;
var keys={};
var sound=true, actx=null, windGain=null;
var W=0, H=0, cv=null, g=null;
var skyCanvas=null, skyKey='', treeSprites=[], chugImg=null, faceImg=null;
var lastHud='', liftPing800=false;
var HOR=.31, SKY=.72, FOCD=26;

/* ============================ helpers ============================ */
function clamp(v,a,b){return v<a?a:(v>b?b:v);}
function fmtTime(t){var s=Math.floor(t),mm=Math.floor(s/60),ss=s%60;return mm+':'+(ss<10?'0':'')+ss;}
function hexRGB(hx){return [parseInt(hx.slice(1,3),16),parseInt(hx.slice(3,5),16),parseInt(hx.slice(5,7),16)];}
function mixc(a,b,t){
  var A=hexRGB(a),B=hexRGB(b);
  return 'rgb('+Math.round(A[0]+(B[0]-A[0])*t)+','+Math.round(A[1]+(B[1]-A[1])*t)+','+Math.round(A[2]+(B[2]-A[2])*t)+')';
}
function lcg(seed){var s=seed>>>0;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}

/* ============================ audio (§10) ============================ */
function audioInit(){
  if(actx){ if(actx.state==='suspended'){try{actx.resume();}catch(e){}} return; }
  try{
    var AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    actx=new AC();
    var len=Math.floor(actx.sampleRate*2);
    var buf=actx.createBuffer(1,len,actx.sampleRate);
    var d=buf.getChannelData(0);
    for(var i=0;i<len;i++)d[i]=Math.random()*2-1;
    var src=actx.createBufferSource();
    src.buffer=buf;src.loop=true;
    var filt=actx.createBiquadFilter();
    filt.type='lowpass';filt.frequency.value=900;
    windGain=actx.createGain();
    windGain.gain.value=0;
    src.connect(filt);filt.connect(windGain);windGain.connect(actx.destination);
    src.start();
  }catch(e){actx=null;}
}
function ping(freq){
  if(!sound||!actx)return;
  try{
    var o=actx.createOscillator(),gn=actx.createGain();
    o.type='sine';o.frequency.value=freq;
    gn.gain.setValueAtTime(0.09,actx.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.0001,actx.currentTime+0.36);
    o.connect(gn);gn.connect(actx.destination);
    o.start(actx.currentTime);o.stop(actx.currentTime+0.4);
  }catch(e){}
}
function toggle(){
  sound=!sound;
  audioInit();
  var b=document.getElementById('audioBtn');
  if(b)b.textContent=sound?'🔊':'🔇';
  ping(660);
}
function updateWind(){
  if(!actx||!windGain)return;
  var t=0;
  if(sound&&!paused){
    if(phase==='ski'){
      t=.05+speed*.004+Math.abs(lean)*.13+Math.abs(skid)*.2;
      if(grind)t+=.17;
      if(alaska&&ak.slide)t+=.24;
    }else if(phase==='lift'){
      t=alaska?.2+.12*Math.sin(clock*44):.07;
    }
  }
  try{windGain.gain.setTargetAtTime(t,actx.currentTime,.06);}catch(e){}
}
function firstGesture(){
  audioInit();
  window.removeEventListener('pointerdown',firstGesture);
  window.removeEventListener('keydown',firstGesture);
}

/* ============================ DOM refs ============================ */
var homeEl,menuEl,logoEl,listEl,gearBtn,shootBtn,playEl,hudEl,introEl,skipEl,controlsEl,
    topEl,audioBtnEl,helpBtnEl,overlayEl,cardEl;

function boot(){
  cv=document.getElementById('screenGame');
  g=cv.getContext('2d');
  homeEl=document.getElementById('home');
  menuEl=document.getElementById('menu');
  logoEl=document.getElementById('logo');
  listEl=document.getElementById('list');
  gearBtn=document.getElementById('gear');
  shootBtn=document.getElementById('shoot');
  playEl=document.getElementById('play');
  hudEl=document.getElementById('hud');
  introEl=document.getElementById('intro');
  skipEl=document.getElementById('skip');
  controlsEl=document.getElementById('controls');
  topEl=document.getElementById('top');
  audioBtnEl=document.getElementById('audioBtn');
  helpBtnEl=document.getElementById('help');
  overlayEl=document.getElementById('overlay');
  cardEl=document.getElementById('card');

  /* persisted gear (§5) */
  try{
    var gs=localStorage.getItem('powderGear');
    if(gs){
      var arr=JSON.parse(gs);
      if(Array.isArray(arr)&&arr.length===3){
        var ok=true;
        for(var i=0;i<3;i++)if(!/^#[0-9a-f]{6}$/i.test(String(arr[i])))ok=false;
        if(ok)colors=[String(arr[0]),String(arr[1]),String(arr[2])];
      }
    }
  }catch(e){}

  makeTreeSprites();
  chugImg=new Image();chugImg.src='chugach.webp';
  faceImg=new Image();faceImg.src='face.webp';
  buildLogo();
  buildMenu();
  bindEvents();
  resize();
  window.addEventListener('resize',resize);
  window.addEventListener('blur',function(){if(phase==='ski'&&!paused&&overlayEl.hidden)assist();});
  requestAnimationFrame(frame);
}

/* ============================ modal (§3) ============================ */
function modal(html){
  cardEl.innerHTML=html;
  cardEl.classList.remove('posterHelp');
  overlayEl.hidden=false;
  releaseAll();
}
function closePanel(){
  overlayEl.hidden=true;
  paused=false;
  releaseAll();
}
var HELP_HTML='<h1>How to ski</h1>'
 +'<p><b>◀ ▶</b> carve · <b>Brake</b> slow down &amp; skid · <b>Space</b> jump / pop out of rails</p>'
 +'<p>Freestyle: roll onto rails to grind, pop out for style points. Stars and airtime pay too.</p>'
 +'<p>Alaska: cut left / right to escape avalanche slides. Hit snow lips for natural drops.</p>'
 +'<p><small>Esc pauses · ? opens this help · blur auto-pauses</small></p>'
 +'<div class="btnrow"><button type="button" class="gold" onclick="closePanel()">Ride on</button></div>';
function assist(){
  if(paused||!overlayEl.hidden){closePanel();return;}
  if(phase==='ski'||phase==='lift')paused=true;
  modal(HELP_HTML);
  ping(520);
}

/* ============================ logo (§9) ============================ */
function buildLogo(){
  var lines=[['PNW','#ffd34d',25],['POWDER','#fffaf0',25],['CHASE','#ffcb38',25]];
  var s='<g transform="skewX(-10)" font-family="game, sans-serif" font-weight="bold" text-anchor="start">';
  /* three short orange accent lines above the title */
  s+='<g stroke="#ff8250" stroke-width="3.4" stroke-linecap="round">';
  s+='<line x1="150" y1="4" x2="196" y2="4"/>';
  s+='<line x1="204" y1="9" x2="250" y2="9"/>';
  s+='<line x1="258" y1="14" x2="304" y2="14"/>';
  s+='</g>';
  for(var i=0;i<3;i++){
    var y=27+i*24, c=lines[i][1];
    s+='<text x="31" y="'+(y+2.5)+'" font-size="'+lines[i][2]+'" fill="#0a1128" stroke="#0a1128" stroke-width="4" opacity=".9">'+lines[i][0]+'</text>';
    s+='<text x="29" y="'+y+'" font-size="'+lines[i][2]+'" fill="'+c+'" stroke="#0a1128" stroke-width="1.1">'+lines[i][0]+'</text>';
  }
  s+='</g>';
  logoEl.innerHTML=s;
}

/* ============================ home menu ============================ */
function thumbSVG(r){
  return '<svg class="thumb" width="46" height="30" viewBox="0 0 46 30" aria-hidden="true">'
   +'<rect width="46" height="30" rx="4" fill="'+r[4]+'"/>'
   +'<circle cx="35" cy="8" r="4" fill="'+r[5]+'"/>'
   +'<path d="M0 30 L14 10 L22 20 L30 6 L46 30 Z" fill="'+r[6]+'"/>'
   +'<path d="M14 10 L18 15 L10 15 Z M30 6 L34 12 L26 12 Z" fill="'+r[5]+'" opacity=".85"/>'
   +'</svg>';
}
function buildMenu(){
  var h='';
  for(var i=0;i<resorts.length;i++){
    var r=resorts[i];
    h+='<button type="button" class="row" data-i="'+i+'">'
     +thumbSVG(r)
     +'<span class="rname"><b>'+r[0]+'</b><small>'+r[1]+' · '+r[2]+'</small></span>'
     +'<b>›</b></button>';
  }
  listEl.innerHTML=h;
  var rows=listEl.querySelectorAll('.row');
  for(var j=0;j<rows.length;j++){
    rows[j].addEventListener('click',function(){selectResort(+this.getAttribute('data-i'));});
  }
  gearBtn.addEventListener('click',custom);
  shootBtn.addEventListener('click',shoot);
}

/* ============================ flow (§6) ============================ */
function selectResort(i){
  m=clamp(i|0,0,resorts.length-1);
  var r=resorts[m];
  var icons=['●','■','◆','★'];
  var icolors=['#61e89e','#60c4ff','#ffc745','#ff8ce7'];
  var types=['Fast groomer','Fresh powder','Cliff line','Freestyle'];
  var terrain=['Wide &amp; fast','Tighter trees','Steep drops',parks[m][1]];
  var h='<h1>'+r[0]+'</h1><p>'+r[2]+' · '+r[1]+'</p>';
  for(var j=0;j<4;j++){
    var best=+localStorage.getItem('pb'+m+j)||0;
    var sub=terrain[j]+(best>0?' · Best '+best:'');
    h+='<button type="button" class="choice" onclick="ride('+j+')">'
     +'<span class="ic" style="color:'+icolors[j]+'">'+icons[j]+'</span>'+types[j]+' — '+r[9+j]
     +'<small>'+sub+'</small></button>';
  }
  modal(h);
  ping(520);
}

function ride(j){
  closePanel();
  mode=clamp(j|0,0,3);
  alaska=false;
  build();
  phase='lift';
  clock=0;
  var r=resorts[m];
  introEl.innerHTML='<small>'+r[2].toUpperCase()+'</small><h2>'+r[0]+'</h2>'
   +'<p>'+(mode===3?parks[m][0]+' · Ride onto rails to grind':r[3])+'</p>';
  introEl.hidden=false;
  skipEl.textContent='Skip ride »';
  skipEl.hidden=false;
  homeEl.hidden=true;
  playEl.hidden=false;
  hudEl.hidden=true;
  controlsEl.hidden=true;
  helpBtnEl.textContent='Ⅱ';
  ping(770);
}

function shoot(){
  var h='<img class="filmcover" src="chugach.webp" alt="Chugach Range, Alaska">'
   +'<span class="aklabel">ALASKA / HELI DROP</span>'
   +'<h2>Warren Miller Movie Shoot</h2>'
   +'<p>Heli-drop onto the Chugach face and ski 3.6 km of open powder. Dodge rock outcrops, cut out of avalanche slides, and hit the snow lips for backflips. The crew is filming — make it cinematic.</p>'
   +'<div class="bar"><i style="width:100%"></i></div>'
   +'<div class="btnrow"><button type="button" class="gold" onclick="flyIn()">Board heli</button>'
   +'<button type="button" onclick="home()">Back</button></div>';
  modal(h);
  ping(520);
}

function flyIn(){
  closePanel();
  alaska=true;
  phase='lift';
  clock=0;
  liftPing800=false;
  prepareFace();
  introEl.innerHTML='<small>ALASKA / CHUGACH RANGE</small><h2>Warren Miller Movie Shoot</h2>'
   +'<p>HELI DROP • OPEN FACE • 3.6 KM</p>';
  introEl.hidden=false;
  skipEl.textContent='Drop in »';
  skipEl.hidden=false;
  homeEl.hidden=true;
  playEl.hidden=false;
  hudEl.classList.add('filming');
  hudEl.hidden=true;
  controlsEl.hidden=true;
  helpBtnEl.textContent='Ⅱ';
  ping(380);
}

function start(){
  if(phase!=='lift'&&phase!=='end')return;
  overlayEl.hidden=true;
  if(alaska){take++;rollCamera();}
  phase='ski';
  pos=0;elapsed=0;vx=0;jump=0;vy=0;lean=0;skid=0;
  stars=0;hits=0;immune=0;airtime=0;flash=0;air=false;
  x=alaska?0:bend(0);
  speed=alaska?11:9;
  trail=[];spray=[];
  grind=null;grinds=0;styleId=0;bonus=0;callout=null;trickIdx=0;
  for(var i=0;i<objects.length;i++)objects[i].hit=false;
  introEl.hidden=true;
  skipEl.hidden=true;
  hudEl.hidden=false;
  controlsEl.hidden=false;
  hudEl.classList.toggle('filming',!!alaska);
  ping(880);
}

function home(){
  phase='home';
  alaska=false;
  paused=false;
  trail=[];spray=[];
  overlayEl.hidden=true;
  homeEl.hidden=false;
  playEl.hidden=true;
  hudEl.hidden=true;
  introEl.hidden=true;
  skipEl.hidden=true;
  controlsEl.hidden=true;
  helpBtnEl.textContent='?';
  releaseAll();
}

/* ============================ gear customization ============================ */
function custom(){
  var names=['Jacket','Helmet','Skis'];
  var h='<h1>Customize gear</h1>';
  for(var s=0;s<3;s++){
    h+='<p><small>'+names[s]+'</small></p><div class="swatchrow">';
    for(var c=0;c<GEAR8.length;c++){
      var sel=(colors[s]===GEAR8[c])?' sel':'';
      h+='<button type="button" class="swatch'+sel+'" style="background:'+GEAR8[c]+'" data-slot="'+s+'" data-c="'+GEAR8[c]+'" aria-label="'+names[s]+' '+GEAR8[c]+'"></button>';
    }
    h+='</div>';
  }
  h+='<canvas id="preview" width="340" height="125"></canvas>';
  h+='<div class="btnrow"><button type="button" class="gold" onclick="saveGear()">Done ✓</button>'
   +'<button type="button" onclick="home()">Back</button></div>';
  modal(h);
  var sw=cardEl.querySelectorAll('.swatch');
  for(var i=0;i<sw.length;i++){
    sw[i].addEventListener('click',function(){
      colors[+this.getAttribute('data-slot')]=this.getAttribute('data-c');
      var all=cardEl.querySelectorAll('.swatch');
      for(var k=0;k<all.length;k++)all[k].classList.remove('sel');
      this.classList.add('sel');
      drawPreview();
      ping(520);
    });
  }
  drawPreview();
}
function drawPreview(){
  var pc=document.getElementById('preview');
  if(!pc)return;
  var pg=pc.getContext('2d');
  pg.clearRect(0,0,340,125);
  pg.fillStyle='#dfe9f5';
  pg.fillRect(0,98,340,27);
  pg.fillStyle='#b9c9de';
  pg.fillRect(0,98,340,3);
  drawSkier(pg,95,98,30,{air:false},false);
  drawSkier(pg,225,72,30,{air:true,trick:0,airtime:.45,lean:.2},false);
}
function saveGear(){
  try{localStorage.setItem('powderGear',JSON.stringify(colors));}catch(e){}
  home();
  ping(660);
}

/* ============================ track shape (§7) ============================ */
function bend(z){
  if(mode===3)return parkBend(z);
  return (Math.sin(z*.017+m)+.32*Math.sin(z*.041))*([3,6,8][mode]+z/450);
}
function width(z){
  return [13,10,9,13][mode]-Math.min(3,z/500);
}
function parkBend(z){
  var q=Math.max(0,z-90);
  return parks[m][5]*(Math.sin(q*(.011+m*.0009))+.28*Math.sin(q*.032));
}
function parkScale(){return Math.min(H*.63,W*.58)/(7*H*.08);}

/* ============================ run construction (§7) ============================ */
function build(){
  objects=[];parkFeatures=[];
  var r=resorts[m];
  var rand=lcg(555+m*37+mode);
  lengthRun=[1200,1050,1350][mode]+m*35;
  /* freestyle park overrides lengthRun (and adds its stars) */
  if(mode===3){
    buildPark();
    parkTrick();
  }

  /* tree walls every 3 m on both sides */
  for(var z=0;z<lengthRun+60;z+=3){
    var w=width(z);
    objects.push({z:z,x:bend(z)+w+2+rand()*11,type:'wall',size:4+rand()*7});
    objects.push({z:z,x:bend(z)-w-2-rand()*11,type:'wall',size:4+rand()*7});
  }
  /* flags every z%15==1 */
  for(var zf=1;zf<lengthRun;zf++){
    if(zf%15===1){
      var side=((zf/15)|0)%2?1:-1;
      objects.push({z:zf,x:bend(zf)+side*width(zf)*.62,type:'flag'});
    }
  }
  /* lamps on cliff runs every z%45==1 */
  if(mode===2){
    for(var zl=1;zl<lengthRun;zl++){
      if(zl%45===1)objects.push({z:zl,x:bend(zl)-width(zl)-1.5,type:'lamp'});
    }
  }
  /* stars every 21 m from z=32 */
  var starZ=[];
  for(var zs=32;zs<lengthRun;zs+=21){
    var sx=Math.sin(zs*.021)*width(zs)*.42;
    starZ.push(zs);
    objects.push({z:zs,x:sx,type:'star',hit:false});
  }
  /* obstacles (groomer/powder/cliff only) */
  if(mode<3){
    var zo=65;
    while(zo<lengthRun-20){
      var gate=true;
      if(mode===2){var mo=zo%150;if(mo<55||mo>105)gate=false;}
      if(gate){
        var ox=(rand()*2-1)*width(zo)*.8;
        for(var s2=0;s2<starZ.length;s2++){
          if(Math.abs(zo-starZ[s2])<2){
            ox=Math.sin(starZ[s2]*.021)*width(starZ[s2])*.42+(rand()<.5?-2:2);
            break;
          }
        }
        var otype=(mode===0||rand()<.29)?'rock':'tree';
        objects.push({z:zo,x:ox,type:otype,size:otype==='rock'?1.4+rand()*1.6:4+rand()*7,hit:false});
      }
      zo+=Math.max(10,[42,22,23][mode]/(.7+r[8]*.35)-zo/105);
    }
  }
  /* cliff lips every 150 m from z=125 */
  if(mode===2){
    for(var zp=125;zp<lengthRun;zp+=150)objects.push({z:zp,x:bend(zp),type:'lip'});
  }
  /* finish */
  objects.push({z:lengthRun,x:0,type:'finish'});
  objects.sort(function(a,b){return b.z-a.z;});
}

function buildPark(){
  var p=parks[m];
  var pace=p[3],spacing=p[4];
  var plan=p[6].split(' ');
  var z=42;
  for(var i=0;i<plan.length;i++){
    var st=plan[i];
    var parallel=st.indexOf('/')>=0;
    var toks=st.split('/');
    for(var t=0;t<toks.length;t++){
      var tok=toks[t];
      var shape=tok.charAt(0);
      var off=parseInt(tok.slice(1),10)||0;
      var rail='BRLCAK'.indexOf(shape)>=0;
      var len=rail?Math.round(pace*(m===5?1.67:(shape==='B'?1.05:1.34))):(shape==='J'?16:11);
      var wide=rail?(shape==='B'?1.05:.36):(parallel?2.4:3.2);
      var f={z:z,x:off,shape:shape,len:len,wide:wide,rail:rail,popped:false,launched:false,_pq:-1,_pj:-99};
      parkFeatures.push(f);
      for(var s=1;s<=3;s++)objects.push({z:z-8*s,x:bend(z-8*s)+off,type:'star',hit:false});
    }
    z+=spacing;
  }
  lengthRun=z+20;
}

/* 8-slot trick sequence; rotation tricks 7 (360) & 8 (Backflip) at slots 1-2 and 4-5 */
function parkTrick(){
  parkSeq=[];
  for(var i=0;i<8;i++){
    if(i===1||i===2)parkSeq.push(7);
    else if(i===4||i===5)parkSeq.push(8);
    else parkSeq.push(Math.floor(Math.random()*7));
  }
}
function nextTrick(){
  trickIdx++;
  trick=mode===3?parkSeq[trickIdx%8]:trickIdx%8;
}

function deck(o,q){
  if(o.rail){
    var A=o.shape==='A',K=o.shape==='K';
    return (.66+(A?.85*Math.sin(Math.PI*q):K?.48*clamp((q-.28)*3,0,1):0))*Math.min(1,q*9,(1-q)*8);
  }
  var h={J:2.1,H:1.45,T:1.25,S:1.85,P:1.6}[o.shape]||1.2;
  return h*(o.shape==='P'?Math.sin(q*Math.PI*.58):q*q);
}
function pathX(o,q){return bend(o.z+q*o.len)+o.x;}
function flightDuration(v,j,flight){return (flight||0)+(v+Math.sqrt(v*v+24*j))/12;}

function shout(label,points){
  bonus+=points;
  callout={text:label+'   +'+points,t:1.2};
}
function enterRail(f){
  grind=f;
  grinds++;
  styleId=(styleId+1)%6;
  stance=Math.random()<.5?-1:1;
  jump=0;vy=0;air=false;
  ping(370);
}
function popOut(){
  var f=grind;
  grind=null;
  if(!f.popped)shout('Pop out',100);
  f.popped=true;
  launch(5.7);
}
function launch(v){
  vy=v;
  if(v===8)jump+=.35;
  air=true;
  if(alaska)ak.flip=Math.random()<.32;
  nextTrick();
}

/* ============================ main physics (§7) ============================ */
function tick(dt){
  if(phase!=='ski')return;
  elapsed+=dt;
  var dir=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0);
  var brake=!!keys.ArrowDown;

  if(grind){
    var q=(pos-grind.z)/grind.len;
    if(q>=1){
      grind=null;
      shout(slides[styleId],250);
      ping(930);
    }else{
      x=pathX(grind,clamp(q,0,1));
      jump=0;vy=0;air=false;
    }
  }
  if(!grind){
    lean+=(dir-lean)*Math.min(1,dt*17);
    vx+=(dir*(brake?9:13)-vx)*Math.min(1,dt*(jump?3:15));
    x+=vx*dt;
  }
  var base=mode===3?parks[m][3]:[32,22,27][mode];
  var target=brake?5:base+3*Math.sin(pos*.024);
  speed+=(target-speed)*dt*(brake?3:.42);

  if(air){
    vy-=12*dt;
    jump+=vy*dt;
    airtime+=dt;
    if(jump<=0){jump=0;vy=0;air=false;ping(106);spawnSpray(6);}
  }
  if(!grind){
    var b=bend(pos),w=width(pos);
    if(Math.abs(x-b)>w){
      x=b+(x>b?w:-w);
      speed=Math.max(6,speed-dt*16);
    }
  }
  skid+=((brake&&jump<=0&&vy<=0?brakeSide:0)-skid)*(1-Math.exp(-13*dt));

  var oldPos=pos;
  pos+=speed*dt;
  sweep(oldPos);
  if(mode===3)parkSweep(oldPos);

  if(!air&&!grind&&(trail.length===0||pos-trail[trail.length-1].z>.5)){
    trail.push({z:pos,x:x});
    if(trail.length>140)trail.shift();
  }
  if(immune>0)immune-=dt;
  if(flash>0)flash=Math.max(0,flash-dt*.55);
  if(callout){callout.t-=dt;if(callout.t<=0)callout=null;}
  updSpray(dt);
  if(pos>=lengthRun)finish();
}

function sweep(oldPos){
  for(var i=0;i<objects.length;i++){
    var o=objects[i];
    if(o.z<=oldPos||o.z>pos)continue;
    if(o.type==='star'){
      if(!o.hit&&Math.abs(x-o.x)<1.65){o.hit=true;stars++;ping(780+stars%4*110);}
    }else if(o.type==='lip'){
      launch(8);
      ping(400);
    }else if(o.type==='tree'){
      if(Math.abs(x-o.x)<1)crashHit();
    }else if(o.type==='rock'){
      if(Math.abs(x-o.x)<1.25&&jump<.88)crashHit();
    }
  }
}
function crashHit(){
  if(immune<=0){
    hits++;speed=4;immune=1.55;flash=.25;
    ping(74);
    spawnSpray(10);
  }
}

/* freestyle rail / jump logic */
function parkSweep(oldPos){
  for(var i=0;i<parkFeatures.length;i++){
    var f=parkFeatures[i];
    var dz=pos-f.z;
    var q=dz/f.len;
    if(f.rail){
      if(!grind&&!air&&!f.popped&&q>=0&&q<=.34&&Math.abs(x-pathX(f,q))<=1.65)enterRail(f);
      if(!grind&&air&&vy<=0&&q>=0&&q<=1&&Math.abs(x-pathX(f,q))<=f.wide+.85){
        var d=deck(f,q);
        if(f._pq>=0&&f._pj-deck(f,f._pq)>=-.06&&jump-d<=.015)enterRail(f);
      }
    }else if(!f.launched&&!air&&!grind&&dz>=f.len-.85&&dz<=f.len+.5){
      if(Math.abs(x-pathX(f,1))<=f.wide+.85){
        f.launched=true;
        launch({T:7,H:7.7,P:7.3,J:9.2,S:8.5}[f.shape]||7);
        jump=deck(f,1)*parkScale();
        shout(tricks[trick],f.shape==='J'?220:150);
        ping(560);
      }
    }
    if(q>=0&&q<=1){f._pq=q;f._pj=jump;}
  }
}

function parkHint(){
  if(grind)return slides[styleId]+' · '+features[grind.shape];
  if(callout)return callout.text;
  if(air)return tricks[trick];
  var nf=null;
  for(var i=0;i<parkFeatures.length;i++){
    if(parkFeatures[i].z+parkFeatures[i].len>pos+1){nf=parkFeatures[i];break;}
  }
  if(!nf)return 'Finish · '+bonus+' style pts';
  var dx=pathX(nf,0)-x;
  var arrow=dx<-1.2?'◀ ':dx>1.2?'▶ ':'◆ ';
  return arrow+features[nf.shape]+' · '+Math.max(0,Math.round(nf.z-pos))+' m';
}

/* ============================ finish & scoring (§5, §7) ============================ */
function calcScore(){
  return Math.max(0,Math.round(lengthRun*4-elapsed*32+stars*120+airtime*60-hits*100+bonus));
}
function finish(){
  if(phase!=='ski')return;
  phase='end';
  var score=calcScore();
  var key='pb'+m+mode;
  var prev=+localStorage.getItem(key)||0;
  var best=Math.max(prev,score);
  try{localStorage.setItem(key,String(best));}catch(e){}
  var a=apres[m];
  var stats='Time '+fmtTime(elapsed)+' · ★ '+stars+' · '+hits+' hit'+(hits===1?'':'s');
  if(mode===3)stats+=' · '+grinds+' slides · '+bonus+' style pts';
  var html='<figure class="postcard"><img src="apres/'+a[0]+'.webp" alt="'+a[2]+'"><figcaption>'+a[1]+'</figcaption></figure>'
   +'<div class="results"><small>'+resorts[m][0]+'</small><h2>'+resorts[m][9+mode]+'</h2>'
   +'<h1>'+score+' pts</h1><p>'+stats+' · Best '+best+'</p>'
   +'<div class="btnrow"><button type="button" class="gold" onclick="start()">Ski again</button>'
   +'<button type="button" onclick="selectResort('+m+')">Change line</button>'
   +'<button type="button" onclick="home()">Back</button></div></div>';
  modal(html);
  ping(990);
}

/* ============================ spray particles ============================ */
function spawnSpray(n){
  for(var i=0;i<n;i++){
    spray.push({x:x+(Math.random()-.5),z:pos-.4,vx:(Math.random()-.5)*3,vz:-(1+Math.random()*3),vy:1+Math.random()*3,h:.15,t:.4+Math.random()*.35});
  }
  if(spray.length>90)spray.splice(0,spray.length-90);
}
function updSpray(dt){
  for(var i=spray.length-1;i>=0;i--){
    var s=spray[i];
    s.t-=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;s.h+=s.vy*dt;s.vy-=9*dt;
    if(s.t<=0||s.h<0)spray.splice(i,1);
  }
}

/* ============================ Alaska (§11) ============================ */
function prepareFace(){
  var rand=lcg(1479);
  ak={slides:0,drops:0,carve:0,next:140,outcrops:[],lips:[],track:[],dust:[],text:'',textT:0,wrap:0,flip:false,camX:0,slide:null};
  var fixed=[[-32,34,16],[28,40,14],[-12,95,8],[9,125,6],[50,111,11],[-55,148,20],[0,230,9]];
  for(var i=0;i<fixed.length;i++)addOutcrop(fixed[i][0],fixed[i][1],fixed[i][2],rand);
  var z=50;
  while(z<3550){
    var dense=(z>650&&z<1300)||(z>1730&&z<2220)||(z>2700&&z<3310);
    var X=-320;
    while(X<320){
      X+=(dense?47:68)+rand()*40;
      if(z<205&&Math.abs(X)<75)continue;
      if(rand()<.18)continue;
      addOutcrop(X,z,5+rand()*(dense?13:10),rand);
    }
    z+=48+rand()*32;
  }
  var zl=64;
  while(zl<3530){
    var XL=-340;
    while(XL<340){
      XL+=80+(rand()*40-20);
      var skip=false;
      for(var k=0;k<ak.outcrops.length;k++){
        if(Math.abs(ak.outcrops[k].X-XL)<ak.outcrops[k].w+16){skip=true;break;}
      }
      if(!skip)ak.lips.push({X:XL,z:zl,w:12+rand()*10,hit:false});
    }
    zl+=108+rand()*48;
  }
  lengthRun=3600;
}
function addOutcrop(X,z,w,rand){
  var rocks=[];
  for(var i=0;i<10;i++)rocks.push({dx:(rand()*2-1)*w*1.1,dz:(rand()*2-1)*7,r:1+rand()*2.2});
  ak.outcrops.push({X:X,z:z,w:w,rocks:rocks,flip:rand()<.5?-1:1,height:.8+rand()*.68});
}
function rollCamera(){
  ak.camX=0;
  ak.wrap=0;
  ak.text='';
  ak.textT=0;
  ak.slides=0;ak.drops=0;ak.carve=0;
  ak.next=140;
  ak.track=[];ak.dust=[];ak.slide=null;ak.flip=false;
  for(var li=0;li<ak.lips.length;li++)ak.lips[li].hit=false;
}
function akNotice(t){ak.text=t;ak.textT=1.35;}
function akCrash(msg){
  hits++;immune=2;flash=.28;speed=7;vx*=.2;
  akNotice(msg);
  ping(75);
}

function akTick(dt){
  if(phase!=='ski')return;
  elapsed+=dt;
  var dir=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0);
  var brake=!!keys.ArrowDown;

  lean+=(dir-lean)*Math.min(1,dt*10);
  vx+=(dir*(brake?13:19)-vx)*Math.min(1,dt*(jump?1.8:6.5));
  x+=vx*dt;
  var clamped=false;
  if(x<-382){x=-382;vx=0;clamped=true;}
  else if(x>382){x=382;vx=0;clamped=true;}
  var target=brake?7:28+3*Math.sin(pos*.012)-Math.abs(lean)*4;
  speed+=(target-speed)*dt*(brake?2.8:.64);

  if(air){
    vy-=12*dt;
    jump+=vy*dt;
    airtime+=dt;
    if(jump<=0){jump=0;vy=0;air=false;ak.flip=false;ping(106);}
  }
  if(dir!==0&&!clamped&&!air)ak.carve+=Math.abs(vx)*dt*.8;
  ak.camX+=(x-ak.camX)*Math.min(1,dt*3.5);
  skid+=((brake&&jump<=0&&vy<=0?brakeSide:0)-skid)*(1-Math.exp(-13*dt));

  var oldPos=pos;
  pos+=speed*dt;

  /* snow lips */
  for(var i=0;i<ak.lips.length;i++){
    var L=ak.lips[i];
    if(L.hit||L.z<=oldPos||L.z>pos)continue;
    if(!air&&Math.abs(x-L.X)<L.w){
      L.hit=true;
      launch(8);
      ak.drops++;
      akNotice((ak.flip?tricks[8]:tricks[trick])+' • Natural drop');
      ping(380);
    }
  }
  /* rock outcrops */
  for(var j=0;j<ak.outcrops.length;j++){
    var o=ak.outcrops[j];
    if(o.z<=oldPos||o.z>pos)continue;
    if(Math.abs(x-o.X)<o.w+3){
      if(jump>.5){ak.drops++;akNotice('Cleared the rocks!');}
      else if(immune<=0)akCrash('Rock hit');
    }
  }
  /* avalanche slides */
  if(!ak.slide&&pos>ak.next&&pos<lengthRun-165){
    ak.slide={X:x,z:pos-48,v:24,a:0,w:11+Math.random()*7};
    ping(140);
  }
  if(ak.slide){
    var s=ak.slide;
    s.a+=dt;
    s.v=Math.min(38,s.v+dt*8);
    s.z+=s.v*dt;
    var ddx=x-s.X;
    if(Math.abs(ddx)>1)s.X+=Math.sign(ddx)*3*dt;
    if(s.z>=pos-2&&Math.abs(x-s.X)<s.w&&s.z-pos<12&&immune<=0){
      ak.slide=null;
      akCrash('Caught in the slide');
      ak.next=pos+195+Math.random()*315;
    }else if(s.z>pos+14||s.a>9){
      ak.slide=null;
      ak.slides++;
      akNotice('Slide escaped  +500');
      ping(900);
      ak.next=pos+195+Math.random()*315;
    }
  }
  /* ski track + dust */
  if(!air&&(ak.track.length===0||pos-ak.track[ak.track.length-1].z>=.8)){
    ak.track.push({x:x,z:pos});
    while(ak.track.length&&ak.track[0].z<pos-230)ak.track.shift();
  }
  if(!air&&Math.abs(vx)>5&&Math.random()<dt*24){
    ak.dust.push({x:x-vx*.06,z:pos-.5,vx:-vx*.12+(Math.random()-.5)*2,vz:-1-Math.random()*2,t:.9});
  }
  for(var k=ak.dust.length-1;k>=0;k--){
    var d=ak.dust[k];
    d.t-=dt;d.x+=d.vx*dt;d.z+=d.vz*dt;
    if(d.t<=0)ak.dust.splice(k,1);
  }
  if(ak.textT>0){ak.textT-=dt;if(ak.textT<=0)ak.text='';}
  if(immune>0)immune-=dt;
  if(flash>0)flash=Math.max(0,flash-dt*.55);
  if(callout){callout.t-=dt;if(callout.t<=0)callout=null;}

  /* roll-out at the bottom */
  if(pos>=lengthRun){
    if(ak.wrap<=0)ak.wrap=.001;
    ak.wrap+=dt;
    speed*=Math.exp(-2.05*dt);
    lean*=Math.exp(-3*dt);
    skid*=Math.exp(-3*dt);
    vx*=Math.exp(-3*dt);
    if(ak.wrap>=3.25)akFinish();
  }
}

function akScore(){
  return Math.max(0,Math.round(18000-elapsed*47+ak.slides*500+airtime*80+ak.drops*150
    +Math.min(1200,ak.carve)-hits*270));
}
function akFinish(){
  phase='end';
  var score=akScore();
  var prev=+localStorage.getItem('akBest36')||0;
  var best=Math.max(prev,score);
  try{localStorage.setItem('akBest36',String(best));}catch(e){}
  var html='<div class="postcard cinema"><img id="moviePrint" alt="Sendin\' It — Chugach Alaska movie poster"></div>'
   +'<div class="results"><small>CHUGACH RANGE / TAKE '+('0'+take).slice(-2)+'</small>'
   +'<h2>That\'s a wrap!</h2><h1>'+score+' pts</h1>'
   +'<p>Time '+fmtTime(elapsed)+' · '+ak.drops+' drops · '+ak.slides+' slides escaped · '+hits+' hits · Best '+best+'</p>'
   +'<div class="btnrow"><button type="button" class="gold" onclick="start()">New take</button>'
   +'<button type="button" onclick="flyIn()">Heli drop</button>'
   +'<button type="button" id="keepPrint" hidden>Save poster</button>'
   +'<button type="button" onclick="home()">Back</button></div></div>';
  modal(html);
  printPoster();
}

/* ============================ poster (§11) ============================ */
var posterBlob=null,posterURL=null;
function printPoster(){
  var img=new Image();
  img.onload=function(){try{paintPoster(img);}catch(e){}};
  img.src='sendit.webp';
}
function paintPoster(img){
  var c=document.createElement('canvas');
  c.width=1000;c.height=1250;
  var pg=c.getContext('2d');
  var iw=img.width||1000,ih=img.height||950;
  var sc=Math.max(1000/iw,950/ih);
  var dw=iw*sc,dh=ih*sc;
  pg.fillStyle='#0e1a3a';
  pg.fillRect(0,0,1000,950);
  pg.drawImage(img,(1000-dw)/2,(950-dh)/2,dw,dh);
  try{
    var id=pg.getImageData(0,0,1000,950);
    recolor(id.data);
    pg.putImageData(id,0,0);
  }catch(e){}
  var gr=pg.createLinearGradient(0,890,0,1230);
  gr.addColorStop(0,'rgba(9,15,38,0)');
  gr.addColorStop(.35,'rgba(9,15,38,.92)');
  gr.addColorStop(1,'rgba(9,15,38,1)');
  pg.fillStyle=gr;
  pg.fillRect(0,890,1000,360);
  pg.textAlign='center';
  pg.save();
  pg.transform(1,0,-.18,1,0,0);
  pg.font='58px game, sans-serif';
  pg.fillStyle='#fff9df';
  pg.fillText("Warren Miller's",500,1024);
  pg.restore();
  pg.fillStyle='#ffcd33';
  pg.fillRect(230,1058,540,6);
  pg.fillRect(285,1074,430,4);
  pg.save();
  pg.transform(1,0,-.18,1,0,0);
  pg.font='bold 108px game, sans-serif';
  pg.fillStyle='#ffcd33';
  pg.fillText("Sendin' It",500,1170);
  pg.restore();
  pg.font='30px game, sans-serif';
  pg.fillStyle='#e4f7ff';
  pg.fillText('C H U G A C H  •  A L A S K A  /  TAKE '+('0'+take).slice(-2),500,1226);
  try{
    c.toBlob(function(b){
      if(!b)return;
      posterBlob=b;
      var mp=document.getElementById('moviePrint');
      if(!mp)return;
      posterURL=URL.createObjectURL(b);
      mp.src=posterURL;
      var kp=document.getElementById('keepPrint');
      if(kp){kp.hidden=false;kp.onclick=savePoster;}
    },'image/jpeg',.96);
  }catch(e){}
}
function recolor(d){
  var jacket=hexRGB(colors[0]),helmet=hexRGB(colors[1]),skic=hexRGB(colors[2]);
  for(var y=0;y<950;y++){
    for(var px=0;px<1000;px++){
      var i=(y*1000+px)*4;
      var r=d[i],gg=d[i+1],b=d[i+2];
      var t=null,a=0;
      if(y<290&&px>393&&px<626&&gg>r&&gg>b){t=helmet;a=(gg-Math.max(r,b))/255*1.7;}
      else if(y<590&&r>gg&&r>b){t=jacket;a=(r-Math.max(gg,b))/255*1.7;}
      else if(y>=570&&y<940&&b>r&&b>gg){t=skic;a=(b-Math.max(r,gg))/255*1.7;}
      if(t){
        if(a>1)a=1;
        d[i]=r+(t[0]-r)*a;
        d[i+1]=gg+(t[1]-gg)*a;
        d[i+2]=b+(t[2]-b)*a;
      }
    }
  }
}
function savePoster(){
  if(!posterBlob)return;
  var mobile=window.matchMedia&&window.matchMedia('(pointer: coarse)').matches||('ontouchstart' in window);
  if(!mobile){
    var a=document.createElement('a');
    a.href=posterURL||URL.createObjectURL(posterBlob);
    a.download='Sendin-It-Alaska.jpg';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }else if(navigator.share){
    try{
      var f=new File([posterBlob],'Sendin-It-Alaska.jpg',{type:'image/jpeg'});
      if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f],title:"Sendin' It"});
      else cardEl.classList.add('posterHelp');
    }catch(e){cardEl.classList.add('posterHelp');}
  }else{
    cardEl.classList.add('posterHelp');
  }
}

/* ============================ rendering (§9) ============================ */
function resize(){
  var w=window.innerWidth||1,h=window.innerHeight||1;
  var sc=Math.min(1.3,window.devicePixelRatio||1,1000/w,840/h);
  W=Math.max(2,Math.round(w*sc));
  H=Math.max(2,Math.round(h*sc));
  cv.width=W;cv.height=H;
  cv.style.width=w+'px';cv.style.height=h+'px';
  g.imageSmoothingEnabled=false;
  skyKey='';
}
function makeTreeSprites(){
  treeSprites=[];
  var pairs=[['#1d4a35','#153726'],['#245540','#1a4230'],['#1a4030','#122e22'],['#2a5f48','#1d4a35']];
  for(var v=0;v<4;v++){
    var c=document.createElement('canvas');
    c.width=24;c.height=36;
    var tg=c.getContext('2d');
    tg.fillStyle=pairs[v][1];
    tg.fillRect(11,28,2,8);
    for(var t=0;t<4;t++){
      var yTop=2+t*6.5,spread=5+t*3;
      tg.fillStyle=pairs[v][0];
      tg.beginPath();
      tg.moveTo(12,yTop);
      tg.lineTo(12-spread,yTop+8);
      tg.lineTo(12+spread,yTop+8);
      tg.closePath();
      tg.fill();
    }
    treeSprites.push(c);
  }
}
function foc(d){return 1/(1+d/FOCD);}
function ppm(d){return (W/26)*foc(d);}
function projY(d){return H*HOR+H*(SKY-HOR)*foc(d);}
function projX(wx,d){return W/2+(wx-camX)*ppm(d);}
function projPt(wx,wz,h){
  var d=wz-pos;
  if(d<.4)return null;
  return {x:projX(wx,d),y:projY(d)-(h||0)*ppm(d)*.85,d:d};
}
function ensureSky(){
  var key=m+'_'+W+'x'+H+'_'+(alaska?'ak':'');
  if(skyKey===key&&skyCanvas)return;
  skyKey=key;
  skyCanvas=document.createElement('canvas');
  skyCanvas.width=W;skyCanvas.height=H;
  var sg=skyCanvas.getContext('2d');
  if(alaska){
    var ag=sg.createLinearGradient(0,0,0,H*.5);
    ag.addColorStop(0,'#1b2f5e');
    ag.addColorStop(1,'#8fb4d8');
    sg.fillStyle=ag;
    sg.fillRect(0,0,W,H*.5);
    if(chugImg&&chugImg.complete&&chugImg.naturalWidth){
      sg.globalAlpha=.85;
      drawCover(sg,chugImg,0,0,W,H*.5);
      sg.globalAlpha=1;
    }
    return;
  }
  var r=resorts[m];
  var gr=sg.createLinearGradient(0,0,0,H*HOR*1.4);
  gr.addColorStop(0,r[4]);
  gr.addColorStop(1,r[5]);
  sg.fillStyle=gr;
  sg.fillRect(0,0,W,H*HOR*1.4);
  var left=r[7]>.5;
  var sx=left?W*.18:W*.82,sy=H*.15;
  var sgr=sg.createRadialGradient(sx,sy,4,sx,sy,H*.1);
  sgr.addColorStop(0,'#fff8e0');
  sgr.addColorStop(.4,'#ffe9b0');
  sgr.addColorStop(1,'rgba(255,233,176,0)');
  sg.fillStyle=sgr;
  sg.fillRect(0,0,W,H*.4);
  sg.beginPath();
  sg.arc(sx,sy,H*.032,0,6.283);
  sg.fillStyle='#fff6d8';
  sg.fill();
  var rr=lcg(1000+m*77);
  for(var L=0;L<3;L++){
    var yb=H*(.24+L*.05);
    var amp=H*(.045+L*.018);
    sg.fillStyle=L===0?mixc(r[5],r[6],.6):L===1?mixc(r[5],r[6],.3):r[6];
    sg.beginPath();
    sg.moveTo(0,H*HOR*1.35);
    var xx=0;
    while(xx<=W){
      sg.lineTo(xx,yb-amp*(.35+rr()));
      xx+=W/13;
      sg.lineTo(xx,yb+rr()*amp*.3);
      xx+=W/13;
    }
    sg.lineTo(W,H*HOR*1.35);
    sg.closePath();
    sg.fill();
  }
  drawLandmarks(sg,r);
}
function drawCover(gx,img,x,y,w,h){
  var iw=img.naturalWidth,ih=img.naturalHeight;
  if(!iw||!ih)return;
  var sc=Math.max(w/iw,h/ih);
  var dw=iw*sc,dh=ih*sc;
  gx.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
}
function drawLandmarks(sg,r){
  var hy=H*HOR;
  if(m===0){ /* Snoqualmie road */
    sg.strokeStyle='#5a6272';
    sg.lineWidth=Math.max(2,H*.006);
    sg.beginPath();
    sg.moveTo(0,hy*.86);
    sg.bezierCurveTo(W*.3,hy*.78,W*.6,hy*.94,W,hy*.84);
    sg.stroke();
  }
  if(m===3||m===5){ /* rivers */
    sg.strokeStyle='#7fc4e8';
    sg.lineWidth=Math.max(2,H*.008);
    sg.beginPath();
    sg.moveTo(0,hy*.9);
    sg.quadraticCurveTo(W*.35,hy*.8,W*.55,hy*.95);
    sg.quadraticCurveTo(W*.75,hy*1.05,W,hy*.92);
    sg.stroke();
  }
  if(m===1||m===4){ /* lodges / village */
    for(var i=0;i<5;i++){
      var lx=W*(.12+i*.17),ly=hy*.82+(i%2)*H*.012;
      var lw=W*.035,lh=H*.02;
      sg.fillStyle='#3d3226';
      sg.fillRect(lx,ly,lw,lh);
      sg.fillStyle='#5a4a38';
      sg.beginPath();
      sg.moveTo(lx-lw*.15,ly);
      sg.lineTo(lx+lw/2,ly-lh*.8);
      sg.lineTo(lx+lw*1.15,ly);
      sg.closePath();
      sg.fill();
      sg.fillStyle='#ffd98a';
      sg.fillRect(lx+lw*.3,ly+lh*.3,lw*.2,lh*.3);
    }
  }
  if(m===6){ /* Baker: a couple of big cornices */
    sg.fillStyle=mixc(r[6],'#ffffff',.35);
    sg.beginPath();
    sg.moveTo(W*.62,hy*.9);
    sg.lineTo(W*.78,hy*.62);
    sg.lineTo(W*.95,hy*.9);
    sg.closePath();
    sg.fill();
  }
}

function drawSnow(){
  g.fillStyle='rgba(255,255,255,.75)';
  for(var i=0;i<snowP.length;i++){
    var p=snowP[i];
    g.fillRect(p.x,p.y,p.s,p.s);
  }
}
function snowActive(){
  return !alaska&&(phase==='home'||m===0||m===5||m===6);
}
function updateSnow(dt){
  if(!snowActive()){snowP.length=0;return;}
  var want=m===6?240:90;
  while(snowP.length<want)snowP.push({x:Math.random()*W,y:Math.random()*H,v:30+Math.random()*60,s:1+Math.random()*2,ph:Math.random()*7});
  if(snowP.length>want)snowP.length=want;
  for(var i=0;i<snowP.length;i++){
    var p=snowP[i];
    p.y+=p.v*dt;
    p.x+=Math.sin(p.y*.02+p.ph)*20*dt;
    if(p.y>H+4){p.y-=H+8;p.x=Math.random()*W;}
    if(p.x<-4)p.x+=W+8;
    if(p.x>W+4)p.x-=W+8;
  }
}

/* slope surface + scene */
function drawSlope(){
  var hy=H*HOR;
  /* off-piste */
  var og=g.createLinearGradient(0,hy,0,H);
  og.addColorStop(0,'#c3d2e4');
  og.addColorStop(1,'#aebfd6');
  g.fillStyle=og;
  g.fillRect(0,hy,W,H-hy);
  /* on-piste polygon */
  g.beginPath();
  var first=true;
  for(var z=pos-10;z<=pos+200;z+=8){
    var d=z-pos;
    if(d<.4)continue;
    var lx=projX(bend(z)-width(z),d);
    if(first){g.moveTo(lx,projY(d));first=false;}
    else g.lineTo(lx,projY(d));
  }
  for(var z2=pos+200;z2>=pos-10;z2-=8){
    var d2=z2-pos;
    if(d2<.4)continue;
    g.lineTo(projX(bend(z2)+width(z2),d2),projY(d2));
  }
  g.closePath();
  var sg=g.createLinearGradient(0,hy,0,H);
  sg.addColorStop(0,'#e8f0fa');
  sg.addColorStop(1,'#fbfdff');
  g.fillStyle=sg;
  g.fill();
  /* texture clipped to slope */
  g.save();
  g.clip();
  if(mode===0){ /* groomer corduroy */
    g.strokeStyle='rgba(150,170,200,.35)';
    g.lineWidth=1;
    var z0=Math.floor((pos-8)/3)*3;
    for(var zc=z0;zc<pos+200;zc+=3){
      var dc=zc-pos;
      if(dc<.5)continue;
      var yy=projY(dc);
      g.beginPath();
      g.moveTo(projX(bend(zc)-width(zc),dc),yy);
      g.lineTo(projX(bend(zc)+width(zc),dc),yy);
      g.stroke();
    }
  }else{ /* snow speckle */
    g.fillStyle='rgba(160,180,210,.3)';
    var zb=Math.floor((pos-8)/7)*7;
    for(var zs=zb;zs<pos+200;zs+=7){
      var ds=zs-pos;
      if(ds<.5)continue;
      var rx=Math.sin(zs*12.9898)*43758.5453;
      rx=rx-Math.floor(rx);
      var ry=Math.sin(zs*78.233)*12345.6789;
      ry=ry-Math.floor(ry);
      g.fillRect(projX(bend(zs)+(rx*2-1)*width(zs)*.9,ds),projY(ds),2,2);
    }
  }
  g.restore();
  /* trail */
  if(trail.length>1){
    for(var pass=0;pass<2;pass++){
      var off=pass?.42:-.42;
      g.strokeStyle='rgba(150,170,200,.5)';
      g.lineWidth=Math.max(1.5,W*.002);
      g.beginPath();
      var started=false;
      for(var ti=0;ti<trail.length;ti++){
        var pt=projPt(trail[ti].x+off,trail[ti].z,0);
        if(!pt)continue;
        if(!started){g.moveTo(pt.x,pt.y);started=true;}
        else g.lineTo(pt.x,pt.y);
      }
      if(started)g.stroke();
    }
  }
}

function drawObjects(){
  var list=[];
  for(var i=0;i<objects.length;i++){
    var o=objects[i];
    var d=o.z-pos;
    if(d<.4||d>240)continue;
    list.push({z:o.z,o:o});
  }
  for(var f=0;f<parkFeatures.length;f++){
    var pf=parkFeatures[f];
    var fd=pf.z-pos;
    if(fd<.4||fd>240)continue;
    list.push({z:pf.z,f:pf});
  }
  list.sort(function(a,b){return b.z-a.z;});
  for(var li=0;li<list.length;li++){
    var it=list[li];
    if(it.o)drawObject(it.o);
    else drawFeature(it.f);
  }
}
function drawObject(o){
  var d=o.z-pos;
  var alpha=d>150?Math.max(0,1-(d-150)/80):1;
  if(alpha<=0)return;
  var p=projPt(o.x,o.z,0);
  if(!p)return;
  g.globalAlpha=alpha;
  var u=ppm(d);
  if(o.type==='tree'||o.type==='wall'){
    var h=Math.max(3,o.size*1.7*u);
    var w=h*.6;
    var spr=treeSprites[(Math.abs(o.z*7|0))%4];
    g.drawImage(spr,p.x-w/2,p.y-h,w,h);
  }else if(o.type==='rock'){
    var rr=Math.max(2,o.size*.55*u);
    g.fillStyle='#6d7a8c';
    g.beginPath();
    g.ellipse(p.x,p.y-rr*.6,rr,rr*.75,0,0,6.283);
    g.fill();
    g.fillStyle='#93a1b3';
    g.beginPath();
    g.ellipse(p.x-rr*.25,p.y-rr*.85,rr*.55,rr*.4,0,0,6.283);
    g.fill();
  }else if(o.type==='star'){
    var sr=Math.max(3,u*.5)*(1+.15*Math.sin(elapsed*6+o.z));
    g.fillStyle='#ffd34d';
    starPath(p.x,p.y-sr*1.4,sr);
    g.fill();
    g.strokeStyle='#b8860b';
    g.lineWidth=1;
    g.stroke();
  }else if(o.type==='flag'){
    var fh=Math.max(4,u*1.1);
    g.strokeStyle='#dfe8f5';
    g.lineWidth=Math.max(1,u*.06);
    g.beginPath();
    g.moveTo(p.x,p.y);
    g.lineTo(p.x,p.y-fh);
    g.stroke();
    g.fillStyle=((o.z/15|0)%2)?'#ff5141':'#3787ff';
    g.beginPath();
    g.moveTo(p.x,p.y-fh);
    g.lineTo(p.x+fh*.5,p.y-fh*.85);
    g.lineTo(p.x,p.y-fh*.6);
    g.closePath();
    g.fill();
  }else if(o.type==='lamp'){
    var lh=Math.max(6,u*2);
    g.strokeStyle='#3a4664';
    g.lineWidth=Math.max(1.5,u*.1);
    g.beginPath();
    g.moveTo(p.x,p.y);
    g.lineTo(p.x,p.y-lh);
    g.stroke();
    var lg2=g.createRadialGradient(p.x,p.y-lh,1,p.x,p.y-lh,u*.9);
    lg2.addColorStop(0,'rgba(255,220,130,.9)');
    lg2.addColorStop(1,'rgba(255,220,130,0)');
    g.fillStyle=lg2;
    g.beginPath();
    g.arc(p.x,p.y-lh,u*.9,0,6.283);
    g.fill();
  }else if(o.type==='lip'){
    drawLip(o,d);
  }else if(o.type==='finish'){
    drawFinish(o,d);
  }
  g.globalAlpha=1;
}
function starPath(cx,cy,r){
  g.beginPath();
  for(var i=0;i<10;i++){
    var a=-Math.PI/2+i*Math.PI/5;
    var rr=i%2?r*.45:r;
    var px=cx+Math.cos(a)*rr,py=cy+Math.sin(a)*rr;
    if(i)g.lineTo(px,py);else g.moveTo(px,py);
  }
  g.closePath();
}
function drawLip(o,d){
  if(d>90)return;
  var b=bend(o.z),w=width(o.z);
  var l=projPt(b-w,o.z,.5),r2=projPt(b+w,o.z,.5);
  if(!l||!r2)return;
  g.save();
  g.beginPath();
  g.moveTo(l.x,l.y);
  g.lineTo(r2.x,r2.y);
  g.lineTo(r2.x,r2.y+Math.max(3,ppm(d)*.25));
  g.lineTo(l.x,l.y+Math.max(3,ppm(d)*.25));
  g.closePath();
  g.clip();
  g.fillStyle='#ffd23e';
  g.fillRect(l.x-4,l.y-4,(r2.x-l.x)+8,ppm(d)*.4+8);
  g.strokeStyle='#141d38';
  g.lineWidth=Math.max(2,ppm(d)*.12);
  for(var sx2=l.x-ppm(d);sx2<r2.x+ppm(d);sx2+=ppm(d)*.5){
    g.beginPath();
    g.moveTo(sx2,l.y+ppm(d)*.4);
    g.lineTo(sx2+ppm(d)*.3,l.y-ppm(d)*.2);
    g.stroke();
  }
  g.restore();
  if(d<55){
    g.font='bold '+Math.max(10,ppm(d)*.7)+'px game, sans-serif';
    g.textAlign='center';
    g.fillStyle='#141d38';
    g.fillText('▲ DROP ▲',(l.x+r2.x)/2,l.y-ppm(d)*.4);
  }
}
function drawFinish(o,d){
  var b=bend(o.z),w=width(o.z)+1.5;
  var l=projPt(b-w,o.z,0),r2=projPt(b+w,o.z,0);
  if(!l||!r2)return;
  var ph=Math.max(10,ppm(d)*3.4);
  g.strokeStyle='#243456';
  g.lineWidth=Math.max(2,ppm(d)*.22);
  g.beginPath();
  g.moveTo(l.x,l.y);g.lineTo(l.x,l.y-ph);
  g.moveTo(r2.x,r2.y);g.lineTo(r2.x,r2.y-ph);
  g.stroke();
  g.fillStyle='#ffcc42';
  g.fillRect(l.x,l.y-ph,r2.x-l.x,Math.max(6,ppm(d)*.8));
  g.fillStyle='#141d38';
  g.font='bold '+Math.max(8,ppm(d)*.55)+'px game, sans-serif';
  g.textAlign='center';
  g.fillText('FINISH',(l.x+r2.x)/2,l.y-ph+Math.max(6,ppm(d)*.8)-2);
}
function drawFeature(f){
  var d=f.z-pos;
  var alpha=d>150?Math.max(0,1-(d-150)/80):1;
  if(alpha<=0)return;
  g.globalAlpha=alpha;
  var col=parks[m][2];
  if(f.rail){
    g.beginPath();
    var started=false;
    for(var q=0;q<=1.001;q+=.2){
      var pt=projPt(pathX(f,q),f.z+q*f.len,deck(f,q));
      if(!pt)continue;
      if(!started){g.moveTo(pt.x,pt.y);started=true;}
      else g.lineTo(pt.x,pt.y);
    }
    if(started){
      g.strokeStyle=col;
      g.lineWidth=Math.max(2.5,ppm(d)*.16);
      g.lineCap='round';
      g.stroke();
      g.strokeStyle='rgba(255,255,255,.75)';
      g.lineWidth=Math.max(1,ppm(d)*.06);
      g.stroke();
    }
    /* posts */
    for(var pq=0;pq<=1;pq+=.5){
      var pp=projPt(pathX(f,pq),f.z+pq*f.len,0);
      if(!pp)continue;
      var pt2=projPt(pathX(f,pq),f.z+pq*f.len,deck(f,pq));
      if(!pt2)continue;
      g.strokeStyle='#3a4664';
      g.lineWidth=Math.max(1.5,ppm(d)*.08);
      g.beginPath();
      g.moveTo(pp.x,pp.y);
      g.lineTo(pt2.x,pt2.y);
      g.stroke();
    }
  }else{
    /* jump / box wedge */
    var h1=deck(f,1);
    var l=projPt(pathX(f,0)-f.wide,f.z,.1);
    var r2=projPt(pathX(f,0)+f.wide,f.z,.1);
    var l2=projPt(pathX(f,1)-f.wide,f.z+f.len,h1);
    var r3=projPt(pathX(f,1)+f.wide,f.z+f.len,h1);
    if(!l||!r2||!l2||!r3)return;
    g.beginPath();
    g.moveTo(l.x,l.y);
    g.lineTo(l2.x,l2.y);
    g.lineTo(r3.x,r3.y);
    g.lineTo(r2.x,r2.y);
    g.closePath();
    g.fillStyle=col;
    g.fill();
    g.beginPath();
    g.moveTo(l2.x,l2.y);
    g.lineTo(r3.x,r3.y);
    g.strokeStyle='#ffffff';
    g.lineWidth=Math.max(1.5,ppm(d)*.08);
    g.stroke();
  }
  g.globalAlpha=1;
}
function drawSpray(){
  g.fillStyle='rgba(255,255,255,.8)';
  for(var i=0;i<spray.length;i++){
    var s=spray[i];
    var pt=projPt(s.x,s.z,s.h);
    if(!pt)continue;
    var r=Math.max(1.5,ppm(pt.d)*.09);
    g.beginPath();
    g.arc(pt.x,pt.y,r,0,6.283);
    g.fill();
  }
}

/* procedural skier (§9) */
function drawSkier(gx,px,py,u,o,useGlobal){
  var jacket=colors[0],helmet=colors[1],skiC=colors[2];
  gx.save();
  gx.translate(px,py);
  var rot=0,tuck=false,arms='out';
  if(o.flip||o.trick===8){rot=-o.airtime*6.5;tuck=true;}
  else if(o.air){
    if(o.trick===7)rot=o.airtime*7;
    else{
      rot=(o.lean||0)*.25+Math.sin((o.airtime||0)*9)*.12;
      tuck=(o.trick===1||o.trick===2);
    }
    if(o.trick===6)arms='grab';
    else if(o.trick===4||o.trick===5)arms='cross';
  }else if(o.grind){tuck=true;arms='balance';}
  if(rot)gx.rotate(rot);
  gx.scale(u,u);
  gx.lineJoin='round';
  gx.fillStyle=skiC;
  if(o.grind){
    gx.fillRect(-.8,-.05,1.6,.1);
  }else{
    gx.save();
    gx.rotate((o.skid||0)*.18);
    gx.fillRect(-.44,-.6,.14,.6);
    gx.fillRect(.3,-.6,.14,.6);
    gx.restore();
  }
  gx.fillStyle='#20294a';
  if(tuck){
    gx.fillRect(-.3,-.6,.24,.4);
    gx.fillRect(.06,-.6,.24,.4);
  }else{
    gx.fillRect(-.3,-.75,.2,.55);
    gx.fillRect(.1,-.75,.2,.55);
  }
  gx.fillStyle=jacket;
  var ty=tuck?-.95:-1.15;
  gx.fillRect(-.28,ty,.56,.55);
  gx.strokeStyle=jacket;
  gx.lineWidth=.14;
  gx.lineCap='round';
  gx.beginPath();
  if(arms==='out'){
    gx.moveTo(-.28,ty+.15);gx.lineTo(-.62,ty+.05);
    gx.moveTo(.28,ty+.15);gx.lineTo(.62,ty+.05);
  }else if(arms==='balance'){
    gx.moveTo(-.28,ty+.12);gx.lineTo(-.7,ty-.1);
    gx.moveTo(.28,ty+.12);gx.lineTo(.7,ty-.1);
  }else if(arms==='grab'){
    gx.moveTo(-.28,ty+.15);gx.lineTo(-.4,ty+.5);
    gx.moveTo(.28,ty+.15);gx.lineTo(.5,ty+.2);
  }else{
    gx.moveTo(-.28,ty+.15);gx.lineTo(.1,ty+.3);
    gx.moveTo(.28,ty+.15);gx.lineTo(-.1,ty+.3);
  }
  gx.stroke();
  gx.fillStyle=helmet;
  gx.beginPath();
  gx.arc(0,ty-.2,.2,0,6.283);
  gx.fill();
  gx.fillStyle='#101c3a';
  gx.fillRect(-.16,ty-.26,.32,.09);
  gx.restore();
}
function drawSkierMain(){
  var u=ppm(0);
  var py=projY(0)-jump*u*.85;
  var px=W/2+lean*u*.25;
  drawSkier(g,px,py,u,{air:air,grind:!!grind,lean:lean,skid:skid,trick:trick,airtime:airtime,flip:alaska&&ak.flip&&air},true);
  if(grind){
    /* rail under skis */
    var rp=projPt(grind?pathX(grind,clamp((pos-grind.z)/grind.len,0,1)):x,pos,.66);
    if(rp){
      g.strokeStyle=parks[m]?parks[m][2]:'#889';
      g.lineWidth=Math.max(2.5,u*.16);
      g.lineCap='round';
      g.beginPath();
      g.moveTo(rp.x-u*.9,rp.y);
      g.lineTo(rp.x+u*.9,rp.y);
      g.stroke();
    }
  }
}

function drawProgress(){
  var p=clamp(pos/lengthRun,0,1);
  if(alaska){
    g.fillStyle='#101d4280';
    g.fillRect(0,0,W,5);
    g.fillStyle='#ffb336';
    g.fillRect(0,0,W*p,5);
  }else{
    g.fillStyle='#15285d88';
    g.fillRect(0,0,W,8);
    g.fillStyle='#ffc444';
    g.fillRect(0,0,W*p,8);
  }
}
function drawFlash(){
  if(flash>0){
    g.fillStyle='rgba(255,98,60,'+flash+')';
    g.fillRect(0,0,W,H);
  }
}
function drawCallout(){
  if(!callout)return;
  g.globalAlpha=clamp(callout.t/1.2,0,1);
  g.font='bold '+Math.max(16,W*.022)+'px game, sans-serif';
  g.textAlign='center';
  g.fillStyle='#141d38';
  g.fillText(callout.text,W/2+2,H*.44+2);
  g.fillStyle='#ffd34d';
  g.fillText(callout.text,W/2,H*.44);
  g.globalAlpha=1;
}

/* lift render (§9) */
function drawLift(){
  ensureSky();
  g.drawImage(skyCanvas,0,0);
  if(alaska){drawHeliDrop();return;}
  var t=clock,dur=7;
  /* parallax tree layers scrolling as we rise */
  for(var L=0;L<2;L++){
    var y0=H*(.5+L*.22);
    g.fillStyle=L?'#16352a':'#0f251d';
    var off=(t*H*(.22+L*.12))%(H*.6);
    for(var xx=-60;xx<W+60;xx+=52){
      var ty=y0+off-H*.3;
      if(ty>H+40)ty-=H*1.2;
      drawTreeShape(g,xx+(L*23),ty,30+L*14);
    }
  }
  /* cable */
  g.strokeStyle='#2a3550';
  g.lineWidth=3;
  g.beginPath();
  g.moveTo(-10,H*.16);
  g.lineTo(W+10,H*.3);
  g.stroke();
  /* cabins */
  var lodge=(m===1||m===4||m===5);
  for(var c=0;c<3;c++){
    var p=((c/3)+t/dur)%1;
    var cx=W*(.1+p*.8);
    var cy=H*(.16+(cx/W)*.14)+8;
    if(lodge)drawLodge(cx,cy);
    else drawGondola(cx,cy);
  }
  /* white fade near the end */
  var fa=clamp((t-(dur-1.6))/1.6,0,1);
  if(fa>0){
    g.fillStyle='rgba(255,255,255,'+fa+')';
    g.fillRect(0,0,W,H);
  }
}
function drawTreeShape(gx,x,y,s){
  gx.beginPath();
  gx.moveTo(x,y-s);
  gx.lineTo(x-s*.55,y);
  gx.lineTo(x+s*.55,y);
  gx.closePath();
  gx.fill();
}
function drawGondola(cx,cy){
  g.strokeStyle='#2a3550';
  g.lineWidth=2.5;
  g.beginPath();
  g.moveTo(cx,cy-14);
  g.lineTo(cx,cy);
  g.stroke();
  g.fillStyle='#3787ff';
  g.fillRect(cx-14,cy,28,20);
  g.fillStyle='#bfe3ff';
  g.fillRect(cx-10,cy+4,20,8);
  g.fillStyle='#243456';
  g.fillRect(cx-14,cy+16,28,4);
}
function drawLodge(cx,cy){
  g.fillStyle='#5a4a38';
  g.fillRect(cx-20,cy,40,24);
  g.fillStyle='#3d3226';
  g.beginPath();
  g.moveTo(cx-24,cy);
  g.lineTo(cx,cy-14);
  g.lineTo(cx+24,cy);
  g.closePath();
  g.fill();
  g.fillStyle='#ffd98a';
  g.fillRect(cx-12,cy+6,8,7);
  g.fillRect(cx+4,cy+6,8,7);
}
function drawHeliDrop(){
  var t=clock,dur=6.6;
  /* heli rises away */
  var hy=H*(.2+t*.04);
  var hx=W*.5+Math.sin(t*2)*W*.02;
  g.strokeStyle='#2a3550';
  g.lineWidth=2;
  g.beginPath();
  g.moveTo(hx,hy+10);
  g.lineTo(W*.5,H*(.55+t*.05));
  g.stroke();
  g.fillStyle='#37476b';
  g.beginPath();
  g.ellipse(hx,hy,26,12,0,0,6.283);
  g.fill();
  g.fillRect(hx+20,hy-3,22,5);
  g.strokeStyle='#8fa2c9';
  g.lineWidth=2.5;
  var rot=t*40;
  g.beginPath();
  g.moveTo(hx-Math.cos(rot)*30,hy-12);
  g.lineTo(hx+Math.cos(rot)*30,hy-12);
  g.stroke();
  /* skier dangling, descending */
  var sy=H*(.55+t*.05)+Math.sin(t*5)*4;
  drawSkier(g,W*.5,sy+26,W*.02,{air:true,trick:0,airtime:t,lean:.3},true);
  var fa=clamp((t-(dur-1.4))/1.4,0,1);
  if(fa>0){
    g.fillStyle='rgba(255,255,255,'+fa+')';
    g.fillRect(0,0,W,H);
  }
}

/* Alaska face render (§11) */
function drawAkScene(){
  ensureSky();
  g.drawImage(skyCanvas,0,0);
  var AKS=H/80;      /* px per metre, downhill = up-screen */
  var AKSX=W/90;     /* lateral px per metre */
  var baseY=H*.66;
  function sy(z){return baseY-(z-pos)*AKS;}
  function sx(wx){return W/2+(wx-ak.camX)*AKSX;}
  /* face texture band near horizon */
  if(faceImg&&faceImg.complete&&faceImg.naturalWidth){
    g.globalAlpha=.16;
    drawCover(g,faceImg,0,0,W,H*.4);
    g.globalAlpha=1;
  }
  /* snow face */
  var fg=g.createLinearGradient(0,H*.3,0,H);
  fg.addColorStop(0,'#dce8f4');
  fg.addColorStop(1,'#f7fbff');
  g.fillStyle=fg;
  g.fillRect(0,H*.3,W,H*.7);
  /* ski track */
  if(ak.track.length>1){
    g.strokeStyle='rgba(150,170,200,.55)';
    g.lineWidth=2;
    g.beginPath();
    var st=false;
    for(var i=0;i<ak.track.length;i++){
      var yy=sy(ak.track[i].z);
      if(yy<-20||yy>H+20)continue;
      if(!st){g.moveTo(sx(ak.track[i].x),yy);st=true;}
      else g.lineTo(sx(ak.track[i].x),yy);
    }
    if(st)g.stroke();
  }
  /* dust */
  g.fillStyle='rgba(255,255,255,.7)';
  for(var k=0;k<ak.dust.length;k++){
    var d=ak.dust[k];
    var dy=sy(d.z);
    if(dy<-10||dy>H+10)continue;
    g.globalAlpha=clamp(d.t,0,1)*.7;
    g.beginPath();
    g.arc(sx(d.x),dy,2.5,0,6.283);
    g.fill();
  }
  g.globalAlpha=1;
  /* lips */
  for(var li=0;li<ak.lips.length;li++){
    var L=ak.lips[li];
    var ly=sy(L.z);
    if(ly<-30||ly>H+30)continue;
    var lx=sx(L.X);
    g.fillStyle='#c9d8ea';
    g.beginPath();
    g.ellipse(lx,ly+4,L.w*AKSX,AKS*1.6,0,0,6.283);
    g.fill();
    g.fillStyle='#ffffff';
    g.beginPath();
    g.ellipse(lx,ly,L.w*AKSX,AKS*2,0,0,6.283);
    g.fill();
  }
  /* outcrops */
  for(var oi=0;oi<ak.outcrops.length;oi++){
    var o=ak.outcrops[oi];
    var oy=sy(o.z);
    if(oy<-60||oy>H+60)continue;
    var ox=sx(o.X);
    g.fillStyle='rgba(40,52,74,.25)';
    g.beginPath();
    g.ellipse(ox,oy+3,o.w*AKSX*1.1,AKS*2.4,0,0,6.283);
    g.fill();
    for(var ri=0;ri<o.rocks.length;ri++){
      var rk=o.rocks[ri];
      var rx=ox+rk.dx*AKSX*o.flip;
      var ry=oy+rk.dz*AKS;
      var rs=rk.r*AKSX*o.height;
      g.fillStyle='#5d6878';
      g.beginPath();
      g.moveTo(rx-rs,ry);
      g.lineTo(rx-rs*.3,ry-rs*1.5);
      g.lineTo(rx+rs*.5,ry-rs*1.1);
      g.lineTo(rx+rs,ry);
      g.closePath();
      g.fill();
      g.fillStyle='rgba(240,246,255,.5)';
      g.beginPath();
      g.moveTo(rx-rs*.3,ry-rs*1.5);
      g.lineTo(rx+rs*.5,ry-rs*1.1);
      g.lineTo(rx+rs*.1,ry-rs*.6);
      g.closePath();
      g.fill();
    }
  }
  /* avalanche slide */
  if(ak.slide){
    var s=ak.slide;
    var syy=sy(s.z);
    var sxx=sx(s.X);
    if(syy>-80&&syy<H+80){
      g.fillStyle='rgba(235,242,252,.95)';
      g.beginPath();
      g.ellipse(sxx,syy,s.w*AKSX,s.w*AKSX*.55,0,0,6.283);
      g.fill();
      g.fillStyle='rgba(190,205,228,.8)';
      for(var sp=0;sp<6;sp++){
        var ang=sp*1.05+s.a*3;
        g.beginPath();
        g.arc(sxx+Math.cos(ang)*s.w*AKSX*.7,syy+Math.sin(ang)*s.w*AKSX*.35,s.w*AKSX*.16,0,6.283);
        g.fill();
      }
    }
  }
  /* crew during roll-out */
  if(ak.wrap>0){
    var ca=clamp(ak.wrap/1.2,0,1);
    g.globalAlpha=ca;
    for(var ci=0;ci<6;ci++){
      var cx2=W*(.2+ci*.12);
      var cy2=baseY+H*.14;
      g.fillStyle=ci===2?'#243456':['#ff8250','#61e89e','#3787ff','#ff5195','#ffcc42'][ci%5];
      g.fillRect(cx2-4,cy2-16,8,16);
      g.fillStyle='#f0c8a0';
      g.beginPath();
      g.arc(cx2,cy2-20,5,0,6.283);
      g.fill();
      if(ci===2){
        g.fillStyle='#101c3a';
        g.fillRect(cx2+6,cy2-14,10,7);
      }
    }
    g.globalAlpha=1;
  }
  /* skier */
  var u=W*.014;
  drawSkier(g,W/2+(x-ak.camX)*AKSX,baseY-jump*AKS*.85,u,
    {air:air,lean:lean,skid:skid,trick:trick,airtime:airtime,flip:ak.flip&&air},true);
  /* banner + notice */
  var msg='',red=false;
  if(ak.wrap>0)msg="That's a wrap!";
  else if(ak.slide&&ak.slide.z-pos<5&&Math.abs(x-ak.slide.X)<ak.slide.w+6){
    msg='SLIDE • ◀ CUT LEFT / CUT RIGHT ▶';
    red=true;
  }else if(pos>lengthRun-100)msg='Pickup zone';
  else if(elapsed<3)msg='Choose your line';
  if(msg){
    g.font='bold '+Math.max(16,W*.024)+'px game, sans-serif';
    g.textAlign='center';
    g.fillStyle=red?'#ff5141':'#fffaf0';
    g.fillText(msg,W/2,H*.12);
  }
  if(ak.text){
    g.globalAlpha=clamp(ak.textT/1.35,0,1);
    g.font='bold '+Math.max(14,W*.02)+'px game, sans-serif';
    g.textAlign='center';
    g.fillStyle='#ffd34d';
    g.fillText(ak.text,W/2,H*.3);
    g.globalAlpha=1;
  }
  drawFlash();
}

/* main render entry */
function render(){
  g.clearRect(0,0,W,H);
  if(phase==='home'){
    if(W>H){
      ensureSky();
      g.drawImage(skyCanvas,0,0);
      drawSlope();
      drawSkierMain();
    }
  }else if(phase==='lift'){
    drawLift();
  }else if(alaska){
    drawAkScene();
    drawProgress();
  }else{
    ensureSky();
    g.drawImage(skyCanvas,0,0);
    drawSlope();
    drawObjects();
    drawSpray();
    drawSkierMain();
    drawCallout();
    drawProgress();
    drawFlash();
  }
  if(snowActive())drawSnow();
}

/* ============================ HUD ============================ */
function updateHud(){
  if(hudEl.hidden)return;
  var mph=Math.round(speed*2.237);
  var left=Math.max(0,Math.round(lengthRun-pos));
  var h;
  if(alaska){
    h='<span class="recdot">●</span> REC  TAKE '+('0'+take).slice(-2)+'  '+fmtTime(elapsed)
     +'<small>'+mph+' MPH  '+left+' m left</small>';
  }else{
    h='<b>'+resorts[m][9+mode]+'</b><small>'+mph+' MPH ★ '+stars+'  '+left+' m left</small>';
    if(mode===3)h+='<span class="parkhint">'+parkHint()+'</span>';
  }
  if(h!==lastHud){
    hudEl.innerHTML=h;
    lastHud=h;
  }
}

/* ============================ controls (§8) ============================ */
function press(k,val){
  keys[k]=!!val;
  if(k==='ArrowDown'&&val)brakeSide=Math.random()<.5?-1:1;
  if(k==='Space'&&val)spaceAction();
}
function spaceAction(){
  if(phase==='lift'){start();return;}
  if(phase!=='ski'||paused)return;
  if(alaska&&ak.wrap>0)return;
  if(grind){popOut();return;}
  if(!air&&jump<=0){
    launch(5.7);
    ping(310);
  }
}
function releaseAll(){
  keys={};
  if(!controlsEl)return;
  var ds=controlsEl.querySelectorAll('.down');
  for(var i=0;i<ds.length;i++)ds[i].classList.remove('down');
}
function bindEvents(){
  window.addEventListener('keydown',function(e){
    if(e.repeat)return;
    var k=e.code;
    if(k==='ArrowLeft'||k==='ArrowRight'||k==='ArrowDown'||k==='Space'){
      e.preventDefault();
      press(k,true);
    }else if(k==='Escape'){
      e.preventDefault();
      if(phase==='end')home();
      else if(paused||!overlayEl.hidden)closePanel();
      else assist();
    }
  });
  window.addEventListener('keyup',function(e){
    var k=e.code;
    if(k==='ArrowLeft'||k==='ArrowRight'||k==='ArrowDown'||k==='Space')press(k,false);
  });
  skipEl.addEventListener('click',function(){start();});
  audioBtnEl.addEventListener('click',toggle);
  helpBtnEl.addEventListener('click',assist);
  window.addEventListener('pointerdown',firstGesture);
  window.addEventListener('keydown',firstGesture);

  /* touch controls */
  var btns=controlsEl.querySelectorAll('button');
  for(var i=0;i<btns.length;i++){
    (function(b){
      b.addEventListener('pointerdown',function(e){
        e.preventDefault();
        try{b.setPointerCapture(e.pointerId);}catch(err){}
        press(b.getAttribute('data-k'),true);
        b.classList.add('down');
      });
      b.addEventListener('pointermove',function(e){
        if(b.getAttribute('data-k')!=='ArrowLeft'&&b.getAttribute('data-k')!=='ArrowRight')return;
        if(!b.classList.contains('down'))return;
        slideArrows(e);
      });
      function rel(){
        press(b.getAttribute('data-k'),false);
        b.classList.remove('down');
      }
      b.addEventListener('pointerup',rel);
      b.addEventListener('pointercancel',rel);
      b.addEventListener('lostpointercapture',rel);
    })(btns[i]);
  }
  /* arrows slide at the midpoint of the two arrow buttons */
  function slideArrows(e){
    var L=document.getElementById('ctlL'),R=document.getElementById('ctlR');
    if(!L||!R)return;
    var lr=L.getBoundingClientRect(),rr=R.getBoundingClientRect();
    var mid=(lr.right+rr.left)/2;
    if(e.clientX<mid){
      if(keys.ArrowRight){press('ArrowRight',false);R.classList.remove('down');}
      if(!keys.ArrowLeft){press('ArrowLeft',true);L.classList.add('down');}
    }else{
      if(keys.ArrowLeft){press('ArrowLeft',false);L.classList.remove('down');}
      if(!keys.ArrowRight){press('ArrowRight',true);R.classList.add('down');}
    }
  }
  document.addEventListener('contextmenu',function(e){
    if(e.target&&e.target.id==='moviePrint')return;
    e.preventDefault();
  });
}

/* ============================ main loop ============================ */
var lastT=0;
function frame(now){
  requestAnimationFrame(frame);
  if(!lastT){lastT=now;return;}
  var dt=(now-lastT)/1000;
  lastT=now;
  if(dt>.05)dt=.05;
  if(dt<0)dt=0;
  if(!paused){
    if(phase==='lift'){
      clock+=dt;
      if(alaska&&!liftPing800&&clock>=5){liftPing800=true;ping(800);}
      if(clock>=(alaska?6.6:7))start();
    }else if(phase==='ski'){
      if(alaska){
        var n=Math.ceil(dt/.02);
        for(var i=0;i<n;i++)akTick(dt/n);
      }else{
        var n2=Math.ceil(dt/.025);
        for(var j=0;j<n2;j++)tick(dt/n2);
      }
    }
  }
  camX=x;
  updateSnow(dt);
  render();
  updateHud();
  updateWind();
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
else boot();