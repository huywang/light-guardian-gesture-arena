import * as THREE from 'three';
import { GestureRecognizer, ImageSegmenter, FilesetResolver, DrawingUtils } from '@mediapipe/tasks-vision';
import './style.css';

const $ = (s) => document.querySelector(s);
const canvas = $('#game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x82b9d3);
scene.fog = new THREE.FogExp2(0xa8c6cd, 0.011);
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, .1, 300);
camera.position.set(0, 11, 31);
camera.lookAt(0, 6, 0);
const clock = new THREE.Clock();

scene.add(new THREE.HemisphereLight(0xd7f4ff, 0x5e6f48, 2.05));
const moon = new THREE.DirectionalLight(0xfff0cf, 3.1); moon.position.set(-12, 22, 12); moon.castShadow = true; moon.shadow.mapSize.set(2048,2048); scene.add(moon);
const lavaLight = new THREE.PointLight(0xff6b28, 28, 24, 2); lavaLight.position.set(11,5,1); scene.add(lavaLight);

function mat(color, rough=.65, metal=.08, emissive=0x000000, intensity=0) {
  return new THREE.MeshStandardMaterial({ color, roughness:rough, metalness:metal, emissive, emissiveIntensity:intensity, flatShading:true });
}
const silver = mat(0xb9c8d0,.28,.72), red = mat(0xa41620,.52,.3), dark = mat(0x111923,.68,.25);
const cyan = mat(0x83f4ff,.2,.3,0x27cfee,4), monsterSkin=mat(0x27352c,.95,.02), lava=mat(0xff5929,.42,.05,0xff2608,3.4);
const vfxCyan = new THREE.MeshBasicMaterial({color:0xb9fbff,transparent:true,opacity:.92,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
const vfxBlue = new THREE.MeshBasicMaterial({color:0x2edcff,transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});

function mesh(geo, material, pos, parent, rot=[0,0,0]) { const o=new THREE.Mesh(geo,material);o.position.set(...pos);o.rotation.set(...rot);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o; }
function createGuardian(){
  const g=new THREE.Group(); g.name='原创光之守卫';
  mesh(new THREE.CapsuleGeometry(1.45,3.1,4,8),silver,[0,5.3,0],g);
  mesh(new THREE.CapsuleGeometry(1.5,1.7,4,8),red,[0,3.2,0],g);
  mesh(new THREE.IcosahedronGeometry(1.18,1),silver,[0,8.1,0],g);
  mesh(new THREE.ConeGeometry(.42,1.3,5),silver,[0,9.45,-.05],g,[0,0,0]);
  mesh(new THREE.BoxGeometry(.95,.17,.15),cyan,[0,8.2,1.05],g);
  mesh(new THREE.OctahedronGeometry(.38,0),cyan,[0,5.75,1.43],g);
  const leftArm=new THREE.Group(),rightArm=new THREE.Group();leftArm.position.set(-1.5,6,0);rightArm.position.set(1.5,6,0);g.add(leftArm,rightArm);
  mesh(new THREE.CapsuleGeometry(.47,2.7,3,7),silver,[0,-1.2,0],leftArm,[0,0,-.14]);
  mesh(new THREE.CapsuleGeometry(.47,2.7,3,7),red,[0,-1.2,0],rightArm,[0,0,.14]);
  const legL=new THREE.Group(),legR=new THREE.Group();legL.position.set(-.72,2.3,0);legR.position.set(.72,2.3,0);g.add(legL,legR);
  mesh(new THREE.CapsuleGeometry(.58,2.8,3,7),silver,[0,-1.4,0],legL);mesh(new THREE.CapsuleGeometry(.58,2.8,3,7),red,[0,-1.4,0],legR);
  g.userData={leftArm,rightArm,legL,legR,baseY:0}; return g;
}
function createMonster(){
  const g=new THREE.Group();g.name='原创熔岩兽格洛姆';
  mesh(new THREE.DodecahedronGeometry(2.3,1),monsterSkin,[0,5.2,0],g);
  mesh(new THREE.DodecahedronGeometry(1.45,1),monsterSkin,[0,8.0,0],g);
  mesh(new THREE.ConeGeometry(.65,2.6,5),dark,[-.85,9.45,0],g,[0,0,.3]);mesh(new THREE.ConeGeometry(.65,2.6,5),dark,[.85,9.45,0],g,[0,0,-.3]);
  mesh(new THREE.SphereGeometry(.22,8,6),lava,[-.47,8.25,1.25],g);mesh(new THREE.SphereGeometry(.22,8,6),lava,[.47,8.25,1.25],g);
  for(let i=0;i<5;i++) mesh(new THREE.TetrahedronGeometry(.38+Math.random()*.18),lava,[(i-2)*.75,5.4+Math.sin(i)*.5,2.0],g);
  const arms=[];[-1,1].forEach((side)=>{const a=new THREE.Group();a.position.set(side*2,6,0);g.add(a);mesh(new THREE.CapsuleGeometry(.68,3.2,3,6),monsterSkin,[side*.3,-1.5,0],a,[0,0,side*-.28]);mesh(new THREE.DodecahedronGeometry(.88,0),dark,[side*.65,-3.25,0],a);arms.push(a);});
  [-.95,.95].forEach(x=>mesh(new THREE.CapsuleGeometry(.75,2.8,3,6),dark,[x,1.5,0],g));
  g.userData={arms,baseY:0};return g;
}

const guardian=createGuardian();guardian.position.set(-8,0,0);guardian.rotation.y=.15;scene.add(guardian);
const monster=createMonster();monster.position.set(8,0,0);monster.rotation.y=-.15;scene.add(monster);

const ground=mesh(new THREE.CircleGeometry(85,64),mat(0x52734c,.98,0),[0,-.14,0],scene,[-Math.PI/2,0,0]);
mesh(new THREE.BoxGeometry(110,.12,15),mat(0x4f5960,.92,0),[0,-.02,0],scene);
mesh(new THREE.BoxGeometry(110,.07,.18),mat(0xf1d878,.75,0),[0,.06,-3.8],scene);
mesh(new THREE.BoxGeometry(110,.07,.18),mat(0xf1d878,.75,0),[0,.06,3.8],scene);
const grid=new THREE.GridHelper(120,60,0x8daeb5,0x789095);grid.position.y=.07;grid.material.opacity=.24;grid.material.transparent=true;scene.add(grid);
const cityBuildings=[],cityWindows=[],streetLamps=[],cityFires=[];
for(let i=0;i<34;i++){
  const h=THREE.MathUtils.randFloat(3,17), w=THREE.MathUtils.randFloat(2.2,5);
  const buildingColor=[0x87929a,0x9aa2a6,0x71818b][i%3];
  const b=mesh(new THREE.BoxGeometry(w,h,w),mat(buildingColor,.88,.03),[THREE.MathUtils.randFloatSpread(64),h/2,THREE.MathUtils.randFloat(-26,-10)],scene);
  b.castShadow=false;cityBuildings.push(b);const windows=mesh(new THREE.PlaneGeometry(w*.65,h*.7),mat(0xb9ddeb,.72,0,0x72a9ba,.28),[0,0,w/2+.01],b);windows.castShadow=false;cityWindows.push(windows);
  if(i%3===0){const roof=mesh(new THREE.BoxGeometry(w*.42,.45,w*.42),mat(0x4a555c,.82,.12),[0,h/2+.22,0],b);roof.castShadow=false;}if(i%5===0)mesh(new THREE.CylinderGeometry(.04,.04,2.4,5),dark,[0,h/2+1.2,0],b);
}
const lampGlow=mat(0xffe3a1,.25,.08,0xffbc52,2.8),poleMat=mat(0x303b43,.55,.5);
for(let i=0;i<12;i++){const x=-28+i*5.1,side=i%2?1:-1,pole=mesh(new THREE.CylinderGeometry(.07,.1,3.4,7),poleMat,[x,1.7,side*5.5],scene);pole.castShadow=false;const bulb=mesh(new THREE.SphereGeometry(.18,8,6),lampGlow,[x,3.42,side*5.5],scene);bulb.castShadow=false;streetLamps.push(bulb);}
const carColors=[0xb83d35,0x315f91,0xd5a72c,0xd8dee0];for(let i=0;i<9;i++){const car=new THREE.Group();car.position.set(-25+i*6.3,.34,(i%2?1:-1)*2.25);scene.add(car);mesh(new THREE.BoxGeometry(2.1,.55,1.05),mat(carColors[i%4],.58,.16),[0,0,0],car);mesh(new THREE.BoxGeometry(1.15,.42,.9),mat(0x273744,.28,.32),[.05,.42,0],car);}
for(let i=0;i<6;i++){const fire=new THREE.Group();fire.position.set(-24+i*9.5,.05,-7.2-(i%2)*1.3);scene.add(fire);const flame=mesh(new THREE.ConeGeometry(.34,.95,7),mat(0xff8b24,.25,.02,0xff3d09,4),[0,.5,0],fire);const smoke=mesh(new THREE.SphereGeometry(.42,7,5),new THREE.MeshBasicMaterial({color:0x3e4b52,transparent:true,opacity:.28,depthWrite:false}),[0,1.45,0],fire);fire.userData={flame,smoke,phase:i};cityFires.push(fire);}
function updateCityTheme(level){cityBuildings.forEach((b,i)=>b.material.color.setHex(level.buildings[i%level.buildings.length]));cityWindows.forEach((w,i)=>{w.material.emissive.setHex(level.isBoss&&i%2?0x1c0808:level.core);w.material.emissiveIntensity=level.isBoss&&i%2?0:.25+(level.stage%4)*.12;});streetLamps.forEach(l=>{l.material.emissive.setHex(level.isBoss?0xff3218:0xffbc52);});cityFires.forEach((fire,i)=>fire.visible=level.isBoss||i<2+(level.stage%3));ground.material.color.setHex(level.isBoss?0x453b3d:0x52734c);}
function animateCity(now){cityFires.forEach((fire)=>{if(!fire.visible)return;const pulse=1+Math.sin(now*.012+fire.userData.phase)*.18;fire.userData.flame.scale.set(pulse,.88+pulse*.16,pulse);fire.userData.smoke.position.y=1.45+(now*.00016+fire.userData.phase*.21)%1.1;fire.userData.smoke.material.opacity=.3-(fire.userData.smoke.position.y-1.45)*.16;});}

const districtThemes=[
  {title:'晴空城区',sky:0x74b9e8,skin:0x27352c,core:0xff5929,buildings:[0x87929a,0x9aa2a6,0x71818b]},
  {title:'潮汐港区',sky:0x66b7b0,skin:0x263b49,core:0x3be4ff,buildings:[0x66878a,0x8b938b,0x8a806e]},
  {title:'黄昏旧城',sky:0x675b8f,skin:0x3b2c40,core:0xff9a38,buildings:[0x716878,0x8d6d6b,0x625e71]},
  {title:'深夜防线',sky:0x152a4a,skin:0x202b3b,core:0x32cfff,buildings:[0x314052,0x3b3a52,0x263647]},
  {title:'灾变核心',sky:0x3a183a,skin:0x321d21,core:0xff2412,buildings:[0x392f36,0x4a3035,0x2d2c35]}
];
const monsterNames=['格洛姆','巴尔冈','塔鲁顿','赫尔佐','扎穆拉','卡斯莫'];
const affixPool=[
  {id:'frenzy',name:'狂暴',desc:'低血量后攻速提升'},
  {id:'mirror',name:'镜甲',desc:'光弹伤害降低，拳击破甲'},
  {id:'drain',name:'吸能',desc:'命中额外削减光能'},
  {id:'regen',name:'再生',desc:'脱离受击后持续恢复'},
  {id:'heavy',name:'震地',desc:'每三次攻击发动重击'}
];
const levels=[];
function buildLevel(index){
  const stage=index+1,isBoss=stage%5===0,theme=districtThemes[(stage-1)%districtThemes.length],cycle=Math.floor((stage-1)/5),healthScale=1+.05*Math.min(stage-1,20)+.015*Math.max(stage-21,0),damageScale=1+.065*(stage-1),speedScale=Math.min(1.3,1+.012*(stage-1)),attackScale=Math.max(.58,1-.018*(stage-1));
  const affixCount=stage<3?0:Math.min(3,1+Math.floor((stage-3)/9)),affixes=[];for(let i=0;i<affixCount;i++){const candidate=affixPool[(stage*3+i*2)%affixPool.length];if(!affixes.some(a=>a.id===candidate.id))affixes.push(candidate);}
  if(isBoss&&!affixes.some(a=>a.id==='heavy'))affixes.push(affixPool[4]);
  const baseHp=isBoss?280+cycle*90:95;return{stage,isBoss,title:isBoss?`第 ${cycle+1} 次巨兽灾变`:theme.title,code:isBoss?'BOSS WARNING':`WAVE ${String(stage).padStart(2,'0')}`,name:`${isBoss?'灾厄王':'异变兽'} ${monsterNames[(stage-1)%monsterNames.length]}${isBoss?' Ω':''}`,objective:isBoss?'击破灾厄核心，半血后迎战暴走形态':affixes.length?`本关异变：${affixes.map(a=>a.name).join(' · ')}`:'清除入侵巨兽，守住城区',maxHp:Math.round(baseHp*healthScale),armor:Math.round((isBoss?42:stage%2===0?18:0)*(1+stage*.035)),speed:(isBoss?1.42:1.16)*speedScale,damage:[(isBoss?13:8)*damageScale,(isBoss?20:13)*damageScale],cooldown:[(isBoss ? .78 : 1.18)*attackScale,(isBoss?1.2:1.92)*attackScale],scale:isBoss?1.28+Math.min(.18,cycle*.025):1+Math.min(.18,index*.008),skin:theme.skin,core:theme.core,sky:theme.sky,buildings:theme.buildings,trait:affixes.length?affixes.map(a=>a.name).join(' · '):'标准异变体',affixes};
}
function getLevel(index){if(!levels[index])levels[index]=buildLevel(index);return levels[index];}
levels.push(buildLevel(0));
let running=false,gameOver=false,playerHp=100,enemyHp=100,energy=100,score=0,combo=0,maxCombo=0,lastHit=0,playerBlocking=false;
let currentLevel=0,stageArmor=0,bossEnraged=false,enemyAttackCount=0,levelScoreStart=0,lastBattleWon=false;
let enemyLastDamaged=0,mirrorBrokenUntil=0;
let monsterStunned=0,monsterKnockback=0,tornadoCooldown=0,lastPairAngle=null,circleAccum=0,circleWindowStart=0,lastCircleSample=0,lastTornadoGesture=0;
const playerPower={maxHp:100,melee:1,projectile:1,beam:1,block:1,energyRegen:1,cooldown:1};
const keys={};let attackCooldown=0, enemyCooldown=1.4, beam=null, shake=0, attackChain=0, lastPunchAt=0, hitStop=0;
const activeVfx=[];
let audioCtx=null,masterGain=null,musicGain=null,sfxGain=null,musicTimer=null,musicStep=0,audioEnabled=true,noiseBuffer=null;

function makeTone(startFrequency,endFrequency,duration,type='sine',volume=.08,destination=sfxGain){
  if(!audioCtx||!destination||!audioEnabled)return;const now=audioCtx.currentTime,osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type=type;osc.frequency.setValueAtTime(Math.max(20,startFrequency),now);osc.frequency.exponentialRampToValueAtTime(Math.max(20,endFrequency),now+duration);gain.gain.setValueAtTime(volume,now);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(gain).connect(destination);osc.start(now);osc.stop(now+duration+.02);
}
function makeNoise(duration=.1,volume=.08,frequency=900,destination=sfxGain){
  if(!audioCtx||!destination||!audioEnabled)return;if(!noiseBuffer){noiseBuffer=audioCtx.createBuffer(1,audioCtx.sampleRate,audioCtx.sampleRate);const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;}
  const now=audioCtx.currentTime,source=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),gain=audioCtx.createGain();source.buffer=noiseBuffer;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.8;gain.gain.setValueAtTime(volume,now);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);source.connect(filter).connect(gain).connect(destination);source.start(now);source.stop(now+duration);
}
function playSfx(name,power=1){
  if(!audioCtx||!audioEnabled)return;const p=THREE.MathUtils.clamp(power,.2,1.8);
  if(name==='punch'){makeTone(125*p,48,.11,'square',.07*p);makeNoise(.08,.055*p,720);}
  if(name==='projectile'){makeTone(260,980+power*520,.2,'sawtooth',.065*p);makeTone(520,180,.16,'sine',.045*p);}
  if(name==='beam'){makeTone(82,720,.7,'sawtooth',.09);makeTone(164,1200,.62,'triangle',.06);makeNoise(.5,.035,1500);}
  if(name==='block'){makeTone(240,420,.28,'triangle',.08);makeTone(480,660,.24,'sine',.05);}
  if(name==='hit'){makeTone(92,34,.16,'square',.1*p);makeNoise(.14,.09*p,480);}
  if(name==='hurt'){makeTone(120,42,.28,'sawtooth',.09);makeNoise(.18,.07,260);}
  if(name==='tornado'){makeTone(90,520,.85,'sawtooth',.055);makeNoise(.9,.07,620);makeTone(310,110,.9,'triangle',.04);}
  if(name==='launch'){makeTone(170,42,.34,'square',.12*p);makeNoise(.28,.12*p,390);}
}
function scheduleMusicBeat(){
  if(!audioCtx||!musicGain||!audioEnabled)return;const roots=[65.41,73.42,55,61.74],root=roots[Math.floor(musicStep/8)%roots.length],step=musicStep%8;
  if(step%2===0)makeTone(root,root*.98,.22,'sawtooth',.035,musicGain);makeTone(root*[2,2.5,3,4,3,2.5,2.25,3][step],root*2,.16,'triangle',.025,musicGain);
  if(step===0||step===4){makeTone(58,34,.12,'sine',.075,musicGain);}if(step===2||step===6)makeNoise(.055,.018,2600,musicGain);musicStep++;
}
function ensureAudio(){
  if(!audioCtx){audioCtx=new (window.AudioContext||window.webkitAudioContext)();masterGain=audioCtx.createGain();musicGain=audioCtx.createGain();sfxGain=audioCtx.createGain();musicGain.gain.value=.32;sfxGain.gain.value=.9;masterGain.gain.value=.82;musicGain.connect(masterGain);sfxGain.connect(masterGain);masterGain.connect(audioCtx.destination);scheduleMusicBeat();musicTimer=setInterval(scheduleMusicBeat,240);}
  if(audioCtx.state==='suspended')audioCtx.resume();
}
function toggleAudio(){ensureAudio();audioEnabled=!audioEnabled;masterGain.gain.setTargetAtTime(audioEnabled ? .82 : 0,audioCtx.currentTime,.03);$('#soundButton').classList.toggle('muted',!audioEnabled);$('#soundButton').innerHTML=audioEnabled?'<span>♪</span> 音乐开启':'<span>×</span> 音乐关闭';}

function updateHud(){
  $('#playerHp').style.width=`${THREE.MathUtils.clamp(playerHp/playerPower.maxHp*100,0,100)}%`;$('#playerHpText').textContent=Math.ceil(Math.max(0,playerHp));
  const maxEnemyHp=levels[currentLevel].maxHp;$('#enemyHp').style.width=`${THREE.MathUtils.clamp(enemyHp/maxEnemyHp*100,0,100)}%`;$('#enemyHpText').textContent=Math.ceil(Math.max(0,enemyHp));
  $('#energy').style.width=`${energy}%`;$('#energyText').textContent=`${Math.floor(energy)}%`;
  updateEnemyTrait();
}
function updateEnemyTrait(){const trait=$('#enemyTrait');if(monsterStunned>0){trait.textContent=`龙卷眩晕 ${monsterStunned.toFixed(1)} 秒 · 快出拳`;trait.className='enemy-trait stunned';}else if(stageArmor>0){trait.textContent=`光壳装甲 ${Math.ceil(stageArmor)}`;trait.className='enemy-trait armored';}else if(bossEnraged){trait.textContent='熔核暴走 · 连续重击';trait.className='enemy-trait enraged';}else{trait.textContent=levels[currentLevel].trait;trait.className='enemy-trait';}}
function updateStageProgress(){const stage=currentLevel+1,bossDistance=5-(stage%5);$('#clearedCount').textContent=currentLevel;$('#waveNumber').textContent=stage;$('#bossCountdown').textContent=stage%5===0?'BOSS 来袭':`距 BOSS ${bossDistance} 关`;$('#bossCountdown').classList.toggle('imminent',stage%5===0||bossDistance===1);}
function showLevelBanner(){const banner=$('#levelBanner'),level=levels[currentLevel];$('#levelCode').textContent=level.code;$('#levelTitle').textContent=level.title;$('#levelObjective').textContent=level.objective;banner.classList.remove('show');void banner.offsetWidth;banner.classList.add('show');}
let guideTimer;
function highlightGuide(action,hold=false){
  const map={tornado:'#guideTornado',blast:'#guideBlast',rush:'#guideRush',block:'#guideBlock',punch:'#guidePunch',beam:'#guideBeam',Open_Palm:'#guideBlock',Closed_Fist:'#guidePunch',Victory:'#guideBeam'};
  document.querySelectorAll('.gesture-guide-row').forEach((row)=>row.classList.remove('active'));
  if(map[action])$(map[action]).classList.add('active');
  clearTimeout(guideTimer);if(map[action]&&!hold)guideTimer=setTimeout(()=>highlightGuide(''),520);
}
let toastTimer;function toast(msg,tone=''){const e=$('#toast');e.textContent=msg;e.className=`hud toast show ${tone}`;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{e.className='hud toast';},850);}
function showCombo(){maxCombo=Math.max(maxCombo,combo);const e=$('#combo');e.textContent=`${combo} HIT`;e.classList.toggle('show',combo>1);clearTimeout(e.t);e.t=setTimeout(()=>e.classList.remove('show'),900);}
function pulseHudHit(){
  ['#hitFlash','#hitMarker'].forEach((selector)=>{const e=$(selector);e.classList.remove('active');void e.offsetWidth;e.classList.add('active');});
}
function addVfx(object,duration,update){scene.add(object);activeVfx.push({object,life:duration,maxLife:duration,update});}
function impact(position,color=0x64efff,power=1){
  const p=new THREE.PointLight(color,115*power,16,2);p.position.copy(position);scene.add(p);setTimeout(()=>scene.remove(p),120);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.45,1.0,32),vfxCyan.clone());ring.position.copy(position);ring.position.z=2.35;
  addVfx(ring,.34,(item,progress)=>{item.object.scale.setScalar(.7+progress*3.3);item.object.material.opacity=(1-progress)*.95;item.object.rotation.z+=.08;});
  for(let i=0;i<11;i++){
    const shard=new THREE.Mesh(new THREE.TetrahedronGeometry(.09+Math.random()*.12),vfxCyan.clone());shard.position.copy(position);shard.position.z=2.25;
    const angle=(i/11)*Math.PI*2+Math.random()*.3, speed=4+Math.random()*5;shard.userData.velocity=new THREE.Vector3(Math.cos(angle)*speed,Math.sin(angle)*speed,0);
    addVfx(shard,.42,(item,progress,dt)=>{item.object.position.addScaledVector(item.object.userData.velocity,dt);item.object.rotation.x+=dt*12;item.object.rotation.z+=dt*9;item.object.material.opacity=1-progress;});
  }
  pulseHudHit();shake=.48*power;
}
function punchArc(position){
  const arc=new THREE.Mesh(new THREE.TorusGeometry(1.55,.16,6,32,Math.PI*1.25),vfxCyan.clone());arc.position.copy(position);arc.position.z=2.3;arc.rotation.z=-.65;arc.scale.set(.8,1.3,1);
  addVfx(arc,.28,(item,progress)=>{item.object.scale.multiplyScalar(1+progress*.08);item.object.material.opacity=(1-progress)*.95;item.object.rotation.z-=.04;});
}
function energyBeam(start,end){
  const dir=end.clone().sub(start),group=new THREE.Group();
  const core=new THREE.Mesh(new THREE.CylinderGeometry(.22,.34,dir.length(),12),vfxCyan.clone());core.rotation.z=-Math.PI/2;group.add(core);
  const aura=new THREE.Mesh(new THREE.CylinderGeometry(.58,.82,dir.length(),16),vfxBlue.clone());aura.rotation.z=-Math.PI/2;group.add(aura);
  group.position.copy(start).add(end).multiplyScalar(.5);addVfx(group,.62,(item,progress)=>{const pulse=1+Math.sin(progress*Math.PI*8)*.13;item.object.scale.set(1,pulse,pulse);item.object.children[0].material.opacity=1-progress*.6;item.object.children[1].material.opacity=(1-progress)*.38;});
  return group;
}
function triggerSilhouetteAttack(power=.5,handY=.46){
  const stage=$('#silhouetteStage'),blast=$('#silhouetteBlast'),screenY=THREE.MathUtils.clamp(handY,.18,.78);
  blast.style.setProperty('--attack-y',`${screenY*100}%`);blast.style.height=`${20+power*34}px`;
  stage.classList.remove('attacking');blast.classList.remove('fire');void stage.offsetWidth;stage.classList.add('attacking');blast.classList.add('fire');
  setTimeout(()=>stage.classList.remove('attacking'),260);setTimeout(()=>blast.classList.remove('fire'),370);
}
function energyProjectile(start,end,power,onHit){
  const group=new THREE.Group(),size=.36+power*.34;
  const core=new THREE.Mesh(new THREE.SphereGeometry(size,14,10),vfxCyan.clone());group.add(core);
  const aura=new THREE.Mesh(new THREE.SphereGeometry(size*2,12,8),vfxBlue.clone());group.add(aura);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(size*1.5,.08+power*.06,6,24),vfxCyan.clone());ring.rotation.y=Math.PI/2;group.add(ring);
  group.position.copy(start);group.userData.hit=false;
  addVfx(group,.32+power*.1,(item,progress)=>{
    const eased=1-Math.pow(1-progress,2.4);item.object.position.lerpVectors(start,end,eased);item.object.rotation.x+=.16;item.object.children[1].scale.setScalar(1+Math.sin(progress*Math.PI*9)*.18);
    item.object.children.forEach((child)=>{child.material.opacity=Math.min(1,(1-progress)*1.45);});
    if(progress>.78&&!item.object.userData.hit){item.object.userData.hit=true;onHit?.();}
  });
}
function summonTornado(position,power=1){
  const vortex=new THREE.Group();vortex.position.copy(position);vortex.position.y=.15;
  for(let i=0;i<8;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.65+i*.25,.065+i*.012,7,30),i%2?vfxBlue.clone():vfxCyan.clone());ring.rotation.x=Math.PI/2;ring.position.y=.42+i*.72;ring.scale.x=1+Math.sin(i)*.16;vortex.add(ring);}
  for(let i=0;i<14;i++){const shard=new THREE.Mesh(new THREE.TetrahedronGeometry(.08+Math.random()*.12),vfxCyan.clone());const angle=i/14*Math.PI*2,radius=.8+(i%5)*.35;shard.position.set(Math.cos(angle)*radius,.5+(i%7)*.7,Math.sin(angle)*radius);shard.userData={angle,radius,speed:3+Math.random()*3};vortex.add(shard);}
  addVfx(vortex,3.15,(item,progress,dt)=>{item.object.rotation.y+=dt*(6+power*4);item.object.children.forEach((child,index)=>{if(child.userData.speed){child.userData.angle+=dt*child.userData.speed;child.position.x=Math.cos(child.userData.angle)*child.userData.radius;child.position.z=Math.sin(child.userData.angle)*child.userData.radius;}child.material.opacity=Math.min(.92,Math.min(progress*5,(1-progress)*5));});});
}
function playerAttack(type='punch',motionPower=0,sourceY=.46){
  if(!running||gameOver||attackCooldown>0)return;
  const distance=monster.position.x-guardian.position.x;
  if(type==='block'){playerBlocking=true;attackCooldown=.45*playerPower.cooldown;guardian.userData.leftArm.rotation.z=-1.7;guardian.userData.rightArm.rotation.z=1.7;playSfx('block');toast('光盾展开');return;}
  if(type==='tornado'){
    if(tornadoCooldown>0){toast(`龙卷风冷却 ${Math.ceil(tornadoCooldown)} 秒`);return;}if(energy<22){toast('光能不足，无法召唤龙卷风');return;}energy-=22;tornadoCooldown=7;attackCooldown=.72;monsterStunned=levels[currentLevel].isBoss?2.15:3.2;enemyCooldown=Math.max(enemyCooldown,monsterStunned+.4);monster.position.x=Math.max(guardian.position.x+5.8,monster.position.x-12);guardian.userData.leftArm.rotation.z=-2.35;guardian.userData.rightArm.rotation.z=2.35;summonTornado(new THREE.Vector3(monster.position.x,0,monster.position.z),.7+motionPower);playSfx('tornado',1+motionPower*.5);toast('龙卷束缚 · 怪兽已卷到面前','hit');highlightGuide('tornado',true);updateHud();return;
  }
  if((type==='punch'||type==='rush')&&monsterStunned>0&&distance<8.2){
    const damage=Math.round((34+motionPower*16)*playerPower.melee),hitPoint=new THREE.Vector3(monster.position.x-1,6.2,1.4);attackCooldown=.82*playerPower.cooldown;guardian.userData.rightArm.rotation.z=-2.65;guardian.userData.rightArm.rotation.x=-.9;guardian.position.x+=.42;monsterStunned=0;monsterKnockback=1.2;punchArc(hitPoint);damageEnemy(damage,'melee');impact(hitPoint,0xfff2b0,2.15);playSfx('launch',1.5);toast(`龙卷终结拳 · 击飞 ${damage} 伤害`,'hit');shake=1.35;updateHud();return;
  }
  if(type==='projectile'){
    const power=THREE.MathUtils.clamp(motionPower,.18,1),damage=Math.round((5+power*12)*playerPower.projectile);attackCooldown=(.2-power*.07)*playerPower.cooldown;attackChain=(attackChain%6)+1;
    const worldY=4.7+(1-sourceY)*3.2,start=new THREE.Vector3(guardian.position.x+1.4,worldY,1.4),end=new THREE.Vector3(monster.position.x-.8,5.7+power*.7,1.4);
    triggerSilhouetteAttack(power,sourceY);energyProjectile(start,end,power,()=>{if(gameOver)return;damageEnemy(damage,'projectile');impact(end,power>.72?0xffefa8:0x6ff4ff,.85+power*.85);playSfx('hit',.7+power);});
    playSfx('projectile',power);energy=Math.min(100,energy+power*.8);toast(power>.72?`强袭光弹 · ${damage} 伤害`:`光弹连射 · ${damage} 伤害`,'hit');
  }else if(type==='beam'){
    if(energy<35){toast('光能不足');return;} energy-=35;attackCooldown=1.1*playerPower.cooldown;
    guardian.userData.leftArm.rotation.z=-1.45;guardian.userData.rightArm.rotation.z=1.45;
    const start=new THREE.Vector3(guardian.position.x+1.2,5.9,1.2),end=new THREE.Vector3(monster.position.x,6.1,1.2);beam=energyBeam(start,end);
    playSfx('beam');triggerSilhouetteAttack(1,.42);if(distance<22){damageEnemy(Math.round(18*playerPower.beam),'beam');impact(end,0x5ff6ff,1.35);playSfx('hit',1.25);}toast('星棱光线', 'hit');
  }else if(type==='rush'){
    const now=performance.now();attackChain=now-lastPunchAt<700?(attackChain%5)+1:1;lastPunchAt=now;attackCooldown=(.34-motionPower*.17)*playerPower.cooldown;
    const useLeft=attackChain%2===0,attackingArm=useLeft?guardian.userData.leftArm:guardian.userData.rightArm;
    attackingArm.rotation.z=useLeft?2.25:-2.25;attackingArm.rotation.x=-.65;guardian.rotation.z=useLeft?.12:-.12;
    if(distance<7.3){
      const heavy=motionPower>.72||attackChain===5,damage=Math.round((5+motionPower*13)*playerPower.melee),hitPoint=new THREE.Vector3(monster.position.x-1.05,5.8+motionPower*1.2,1.25);
      guardian.position.x+=.1+motionPower*.18;punchArc(hitPoint);damageEnemy(heavy?damage+4:damage);impact(hitPoint,heavy?0xffd36b:0x7defff,.9+motionPower*.9);playSfx('punch',.65+motionPower);playSfx('hit',.7+motionPower);
      energy=Math.min(100,energy+1+motionPower*2);toast(heavy?`高速重击 · ${damage+4} 伤害`:`连打 · ${damage} 伤害`,'hit');
    }else{guardian.position.x+=.08+motionPower*.12;toast('挥动已识别 · 正在接近');}
  }else{
    const now=performance.now();attackChain=now-lastPunchAt<850?(attackChain%3)+1:1;lastPunchAt=now;attackCooldown=(attackChain===3?.62:.38)*playerPower.cooldown;
    const attackingArm=attackChain===2?guardian.userData.leftArm:guardian.userData.rightArm;
    attackingArm.rotation.z=attackChain===2?2.05:-2.05;attackingArm.rotation.x=-.42;guardian.rotation.z=attackChain===2?.08:-.08;
    if(distance<6.4){
      const finisher=attackChain===3,hitPoint=new THREE.Vector3(monster.position.x-1.15,finisher?6.8:6.2,1.2);
      punchArc(hitPoint);guardian.position.x+=finisher?.38:.18;damageEnemy(Math.round((finisher?15:8)*playerPower.melee));impact(hitPoint,finisher?0xffe1a0:0x8eefff,finisher?1.5:1.05);playSfx('punch',finisher?1.3:.8);playSfx('hit',finisher?1.4:.85);
      toast(finisher?'三连终结 · 击飞':`${attackChain} 段重拳 · 命中`, 'hit');
    }else toast('距离太远');
  }
  updateHud();
}
function damageEnemy(amount,attackType='melee'){
  const level=levels[currentLevel],now=performance.now();let hpDamage=amount;if(attackType==='melee'&&level.affixes.some(a=>a.id==='mirror'))mirrorBrokenUntil=now+3000;if(attackType==='projectile'&&level.affixes.some(a=>a.id==='mirror')&&now>mirrorBrokenUntil){hpDamage*=.4;toast('镜甲偏转光弹');}
  if(stageArmor>0){const armorForce=attackType==='beam'?amount*2.2:amount,absorbed=Math.min(stageArmor,armorForce);stageArmor-=absorbed;hpDamage=Math.max(0,amount-absorbed/(attackType==='beam'?2.2:1));if(stageArmor<=0){stageArmor=0;toast('光壳装甲击破','hit');shake=.8;}}
  enemyHp-=hpDamage;enemyLastDamaged=now;score+=Math.round((hpDamage+amount*.35)*100*(1+level.stage*.04));combo=(now-lastHit<2200)?combo+1:1;lastHit=now;monster.position.x+=.65;monster.rotation.z=-.14;
  const baseScale=levels[currentLevel].scale;monster.scale.set(baseScale*1.08,baseScale*.94,baseScale*1.08);monster.userData.hitTimer=.32;hitStop=attackChain===3?.105:.065;showCombo();updateEnemyTrait();
  if(level.isBoss&&!bossEnraged&&enemyHp<=level.maxHp*.5){bossEnraged=true;monsterSkin.color.setHex(0x4a1518);lava.emissiveIntensity=6;lavaLight.intensity=55;scene.background.setHex(0x6e3c42);toast('警告：熔核暴走','danger');playSfx('hurt',1.5);shake=1.2;updateEnemyTrait();}
  if(enemyHp<=0)finish(true);
}
function enemyAttack(){
  const level=levels[currentLevel],frenzy=level.affixes.some(a=>a.id==='frenzy')&&enemyHp<level.maxHp*.4,rage=bossEnraged||frenzy ? .68 : 1;enemyCooldown=THREE.MathUtils.randFloat(level.cooldown[0],level.cooldown[1])*rage;const close=monster.position.x-guardian.position.x<6.4;
  if(!close)return;
  enemyAttackCount++;const groundSmash=level.affixes.some(a=>a.id==='heavy')&&enemyAttackCount%3===0;monster.userData.arms[enemyAttackCount%2].rotation.z=groundSmash?1.9:1.35;let amount=THREE.MathUtils.randFloat(level.damage[0],level.damage[1])*(bossEnraged?1.28:1)*(groundSmash?1.35:1);if(level.isBoss)amount=Math.min(amount,playerPower.maxHp*.45);
  let attackLabel;if(playerBlocking){amount*=Math.max(.08,(groundSmash ? .42 : .2)/playerPower.block);attackLabel=groundSmash?'挡住震地冲击':'完美格挡';energy=Math.min(100,energy+(groundSmash?5:8));playSfx('block');}else{attackLabel=groundSmash?'装甲震地 · 重创':bossEnraged?'熔核连击':'受到攻击';combo=0;if(level.affixes.some(a=>a.id==='drain')){energy=Math.max(0,energy-15);attackLabel+=' · 光能流失';}playSfx('hurt');}
  playerHp-=amount;impact(new THREE.Vector3(guardian.position.x,5,1),0xff4a22);toast(attackLabel,playerBlocking?'':'danger');if(playerHp<=0)finish(false);updateHud();
}
function finish(won){
  gameOver=true;running=false;lastBattleWon=won;const level=levels[currentLevel],stage=level.stage;
  if(won)score+=500*stage+(playerHp>=playerPower.maxHp?600*stage:0);
  setTimeout(()=>{$('#resultEyebrow').textContent=won?'WAVE SECURED':'SURVIVAL ENDED';$('#resultTitle').textContent=won?'守住了！':'光芒熄灭';$('#resultStats').textContent=won?`第 ${stage} 关突破 · 总评分 ${score.toLocaleString()} · 最高连击 ${Math.max(maxCombo,1)}`:`抵达第 ${stage} 关 · 本局得分 ${score.toLocaleString()}`;
    if(won){const next=getLevel(currentLevel+1),heal=level.isBoss?Math.ceil(playerPower.maxHp*.2):Math.min(12,6+Math.floor(stage/5));$('#nextPreview').innerHTML=`<b>选择一项强化</b>过关恢复 ${heal} 生命 · 下一关：${next.objective}`;renderUpgradeChoices();$('#restartButton').style.display='none';}
    else{$('#nextPreview').innerHTML=`<b>无限防线记录：第 ${stage} 关</b>失败即结束本局；重新开始后强化将全部重置。`;$('#upgradeChoices').innerHTML='';$('#restartButton').style.display='inline-block';$('#restartButton').textContent='重新开始无限挑战';}
    $('#resultScreen').classList.add('show');
  },700);
}
function configureLevel(index){
  currentLevel=index;const level=getLevel(index);enemyHp=level.maxHp;stageArmor=level.armor;bossEnraged=false;enemyAttackCount=0;enemyLastDamaged=performance.now();mirrorBrokenUntil=0;monsterStunned=0;monsterKnockback=0;tornadoCooldown=0;gameOver=false;running=true;combo=0;attackCooldown=0;enemyCooldown=1.2;guardian.position.set(-8,0,0);monster.position.set(8,0,0);monster.rotation.set(0,-.15,0);monster.scale.setScalar(level.scale);monsterSkin.color.setHex(level.skin);lava.color.setHex(level.core);lava.emissive.setHex(level.core);lava.emissiveIntensity=3.4;dark.color.setHex(level.isBoss?0x241218:0x111923);scene.background.setHex(level.sky);scene.fog.color.setHex(level.sky);lavaLight.color.setHex(level.core);lavaLight.intensity=level.isBoss?52:28+Math.min(14,index);$('#enemyName').textContent=level.name;document.querySelector('.fighter-enemy .fighter-portrait').style.filter=`hue-rotate(${(level.stage*47)%360}deg) saturate(${level.isBoss?1.6:1.15})`;updateCityTheme(level);updateStageProgress();updateHud();$('#resultScreen').classList.remove('show');showLevelBanner();
}
const upgradePool=[
  {id:'melee',tag:'挥拳',title:'铁拳',desc:'挥拳伤害 +15%'},{id:'projectile',tag:'光弹',title:'聚光',desc:'前冲光弹伤害 +12%'},{id:'beam',tag:'光线',title:'光线增幅',desc:'星棱光线伤害 +10%'},{id:'block',tag:'格挡',title:'坚壁',desc:'格挡减伤进一步提高'},{id:'vitality',tag:'生存',title:'光之活力',desc:'最大生命 +15，并恢复15'},{id:'energy',tag:'光能',title:'聚能核心',desc:'光能恢复速度 +15%'},{id:'cooldown',tag:'连击',title:'超速反应',desc:'普通动作冷却 -6%'}
];
function renderUpgradeChoices(){let choices=[];if(playerHp<playerPower.maxHp*.3&&((currentLevel+1)%3===0))choices.push({id:'repair',tag:'紧急',title:'紧急修复',desc:'恢复最大生命30%，无永久强化'});for(let i=0;choices.length<3;i++){const item=upgradePool[(currentLevel*2+i*3)%upgradePool.length];if(!choices.some(c=>c.id===item.id))choices.push(item);}$('#upgradeChoices').innerHTML=choices.map(item=>`<button class="upgrade-card" data-upgrade="${item.id}"><small>${item.tag} UPGRADE</small><b>${item.title}</b><span>${item.desc}</span></button>`).join('');document.querySelectorAll('.upgrade-card').forEach(button=>button.onclick=()=>selectUpgrade(button.dataset.upgrade));}
function selectUpgrade(id){if(id==='melee')playerPower.melee*=1.15;if(id==='projectile')playerPower.projectile*=1.12;if(id==='beam')playerPower.beam*=1.1;if(id==='block')playerPower.block=Math.min(2.4,playerPower.block*1.16);if(id==='vitality'){playerPower.maxHp+=15;playerHp+=15;}if(id==='energy')playerPower.energyRegen*=1.15;if(id==='cooldown')playerPower.cooldown=Math.max(.7,playerPower.cooldown*.94);if(id==='repair')playerHp=Math.min(playerPower.maxHp,playerHp+playerPower.maxHp*.3);advanceLevel();}
function startCampaign(){score=0;maxCombo=0;levelScoreStart=0;Object.assign(playerPower,{maxHp:100,melee:1,projectile:1,beam:1,block:1,energyRegen:1,cooldown:1});playerHp=playerPower.maxHp;energy=100;configureLevel(0);}
function advanceLevel(){const level=levels[currentLevel],heal=level.isBoss?Math.ceil(playerPower.maxHp*.2):Math.min(12,6+Math.floor(level.stage/5));playerHp=Math.min(playerPower.maxHp,playerHp+heal);energy=Math.floor(energy*(level.isBoss ? .25 : .5));configureLevel(currentLevel+1);}
function handleResultAction(){startCampaign();}

addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyJ'){highlightGuide('punch');playerAttack('punch');}if(e.code==='KeyK'){highlightGuide('block',true);playerAttack('block');}if(e.code==='KeyL'){highlightGuide('beam');playerAttack('beam');}if(e.code==='KeyI'){highlightGuide('tornado',true);playerAttack('tornado',.8);}});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyK'){playerBlocking=false;highlightGuide('');}});

let recognizer=null,segmenter=null,stream=null,lastVideoTime=-1,lastGesture='',gestureSince=0,lastGestureAction=0,lastSegmentAt=0;
let handHistory=new Map(),smoothedMotionSpeed=0,smoothedForwardPower=0,lastMotionAttack=0,lastForwardAttack=0;
const silhouetteCanvas=$('#heroSilhouette'),silhouetteCtx=silhouetteCanvas.getContext('2d'),maskCanvas=document.createElement('canvas'),maskCtx=maskCanvas.getContext('2d');
function drawEnergySilhouette(video,result){
  const mask=result.confidenceMasks?.[0];if(!mask)return;const width=mask.width,height=mask.height,confidence=mask.getAsFloat32Array();
  maskCanvas.width=width;maskCanvas.height=height;const image=maskCtx.createImageData(width,height);
  for(let i=0;i<confidence.length;i++){const alpha=THREE.MathUtils.smoothstep(confidence[i],.28,.72),offset=i*4;image.data[offset]=185;image.data[offset+1]=248;image.data[offset+2]=255;image.data[offset+3]=Math.round(alpha*255);}
  maskCtx.putImageData(image,0,0);silhouetteCanvas.width=video.videoWidth||640;silhouetteCanvas.height=video.videoHeight||480;silhouetteCtx.clearRect(0,0,silhouetteCanvas.width,silhouetteCanvas.height);
  silhouetteCtx.save();silhouetteCtx.translate(silhouetteCanvas.width,0);silhouetteCtx.scale(-1,1);silhouetteCtx.drawImage(video,0,0,silhouetteCanvas.width,silhouetteCanvas.height);silhouetteCtx.globalCompositeOperation='destination-in';silhouetteCtx.drawImage(maskCanvas,0,0,silhouetteCanvas.width,silhouetteCanvas.height);silhouetteCtx.globalCompositeOperation='source-atop';
  const gradient=silhouetteCtx.createLinearGradient(0,0,silhouetteCanvas.width,silhouetteCanvas.height);gradient.addColorStop(0,'rgba(220,255,255,.76)');gradient.addColorStop(.45,'rgba(25,194,255,.62)');gradient.addColorStop(1,'rgba(20,73,185,.78)');silhouetteCtx.fillStyle=gradient;silhouetteCtx.fillRect(0,0,silhouetteCanvas.width,silhouetteCanvas.height);silhouetteCtx.restore();
  $('#silhouetteStage').classList.add('live');guardian.visible=false;
}
function updateMotionGauge(power,active){
  const percent=Math.round(power*100);$('#motionPower').style.width=`${percent}%`;$('#motionPowerText').textContent=`高速连打 · 力度 ${percent}%`;
  $('#guideRush').classList.toggle('hot',active&&power>.7);
}
function updateForwardGauge(power,active){
  const percent=Math.round(power*100);$('#forwardPowerText').textContent=`光弹连射 · 推进力 ${percent}%`;$('#guideBlast').classList.toggle('hot',active&&power>.68);
}
function measureTwoHandMotion(result,now){
  const landmarks=result.landmarks||[],speeds=[],seen=new Set();let forwardImpulse=0,forwardY=.46;
  landmarks.forEach((hand,index)=>{
    const handedness=result.handednesses?.[index]?.[0]?.categoryName||`hand-${index}`,wrist=hand[0],previous=handHistory.get(handedness),palmSize=Math.hypot(hand[5].x-hand[17].x,hand[5].y-hand[17].y)+Math.hypot(hand[0].x-hand[9].x,hand[0].y-hand[9].y);let ready=previous?.ready??true;seen.add(handedness);
    if(previous){const dt=(now-previous.time)/1000;if(dt>.008&&dt<.22){speeds.push(Math.min(4,Math.hypot(wrist.x-previous.x,wrist.y-previous.y)/dt));const sizeRate=(palmSize-previous.size)/dt,depthRate=(previous.z-wrist.z)/dt,forwardRate=Math.max(0,sizeRate*5+depthRate*.8);if(ready&&forwardRate>.48){forwardImpulse=Math.max(forwardImpulse,forwardRate);forwardY=wrist.y;ready=false;}else if(!ready&&(sizeRate<-.04||depthRate<-.06))ready=true;}}
    handHistory.set(handedness,{x:wrist.x,y:wrist.y,z:wrist.z||0,size:palmSize,time:now,ready});
  });
  for(const [key,value] of handHistory){if(!seen.has(key)&&now-value.time>260)handHistory.delete(key);}
  const bothHands=landmarks.length>=2&&speeds.length>=2,rawSpeed=bothHands?(speeds[0]+speeds[1])*.5:0;
  smoothedMotionSpeed=THREE.MathUtils.lerp(smoothedMotionSpeed,rawSpeed,bothHands?.42:.24);
  const power=THREE.MathUtils.clamp((smoothedMotionSpeed-.55)/2.25,0,1),bothMoving=bothHands&&Math.min(...speeds)>.22;
  const rawForward=THREE.MathUtils.clamp((forwardImpulse-.38)/1.7,0,1);smoothedForwardPower=forwardImpulse?THREE.MathUtils.lerp(smoothedForwardPower,rawForward,.72):smoothedForwardPower*.76;
  let tornadoActive=false,tornadoPower=0;if(bothHands){const a=landmarks[0][0],b=landmarks[1][0],angle=Math.atan2(a.y-b.y,a.x-b.x);if(lastPairAngle!==null){let delta=angle-lastPairAngle;while(delta>Math.PI)delta-=Math.PI*2;while(delta<-Math.PI)delta+=Math.PI*2;if(!circleWindowStart||now-circleWindowStart>1900){circleWindowStart=now;circleAccum*=.25;}if(Math.min(...speeds)>.16&&Math.abs(delta)<1.25)circleAccum+=Math.abs(delta)*(1+Math.min(rawSpeed,2)*.18);else circleAccum*=.94;if(circleAccum>2.45&&now-lastTornadoGesture>1800){tornadoActive=true;tornadoPower=THREE.MathUtils.clamp(circleAccum/4,0,1);circleAccum=0;circleWindowStart=now;lastTornadoGesture=now;}}lastPairAngle=angle;lastCircleSample=now;}else if(now-lastCircleSample>280){lastPairAngle=null;circleAccum=0;circleWindowStart=0;}
  const circlePercent=Math.round(THREE.MathUtils.clamp(circleAccum/2.45,0,1)*100);$('#tornadoPowerText').textContent=tornadoActive?'龙卷已成形 · 怪兽眩晕！':`龙卷蓄势 ${circlePercent}% · 卷晕后挥拳`;
  const forwardActive=forwardImpulse>.48;updateMotionGauge(power,bothMoving);updateForwardGauge(smoothedForwardPower,forwardActive);return{power,active:bothMoving&&power>.1,forwardActive,forwardPower:Math.max(rawForward,smoothedForwardPower),forwardY,tornadoActive,tornadoPower};
}
async function enableCamera(){
  $('#cameraState').textContent='正在请求权限…';
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
    const video=$('#webcam');video.srcObject=stream;await video.play();$('#cameraPlaceholder').style.display='none';$('#cameraLight').classList.add('live');$('#cameraState').textContent='体感识别中';
    if(!recognizer){
      $('#gestureName').textContent='加载手势模型…';
      const vision=await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm');
      recognizer=await GestureRecognizer.createFromOptions(vision,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',delegate:'GPU'},runningMode:'VIDEO',numHands:2});
      try{
        segmenter=await ImageSegmenter.createFromOptions(vision,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',delegate:'GPU'},runningMode:'VIDEO',outputConfidenceMasks:true,outputCategoryMask:false});
      }catch(segmentError){console.warn('Silhouette segmentation unavailable:',segmentError);toast('真人轮廓不可用，保留 3D 角色');}
    }
    $('#gestureName').textContent='伸出手掌开始';
  }catch(err){
    console.warn('Camera/gesture unavailable:',err);$('#cameraState').textContent='摄像头不可用';$('#gestureName').textContent='已切换键盘模式';toast('摄像头未启用，已使用键盘');
    if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}
  }
}
function readGesture(now){
  if(!recognizer||!stream)return;const video=$('#webcam');if(video.readyState<2||video.currentTime===lastVideoTime)return;lastVideoTime=video.currentTime;
  const result=recognizer.recognizeForVideo(video,now),ctx=$('#handOverlay').getContext('2d');ctx.canvas.width=video.videoWidth;ctx.canvas.height=video.videoHeight;ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
  if(segmenter&&now-lastSegmentAt>65){lastSegmentAt=now;segmenter.segmentForVideo(video,now,(segmentation)=>drawEnergySilhouette(video,segmentation));}
  if(result.landmarks?.length){const draw=new DrawingUtils(ctx);result.landmarks.forEach((hand,index)=>{draw.drawConnectors(hand,GestureRecognizer.HAND_CONNECTIONS,{color:index?'#ffb14d':'#50e7ff',lineWidth:3});draw.drawLandmarks(hand,{color:'#ffffff',radius:2});});
    const center=result.landmarks.reduce((sum,hand)=>sum+(1-hand[0].x),0)/result.landmarks.length;if(center<.34)keys.KeyA=true;else keys.KeyA=false;if(center>.66)keys.KeyD=true;else keys.KeyD=false;
  }else{keys.KeyA=keys.KeyD=false;highlightGuide('');updateMotionGauge(0,false);}
  const motion=measureTwoHandMotion(result,now),gestureCandidate=(result.gestures||[]).flat().sort((a,b)=>(b.score||0)-(a.score||0))[0],gesture=gestureCandidate?.categoryName||'';
  if(gesture!==lastGesture){lastGesture=gesture;gestureSince=now;}
  const names={Open_Palm:'张开手掌 · 光盾',Closed_Fist:'握拳 · 重拳',Victory:'V 字手势 · 光线',Pointing_Up:'食指向上'};$('#gestureName').textContent=names[gesture]||'等待手势';
  if(motion.tornadoActive){
    keys.KeyA=keys.KeyD=false;playerBlocking=false;highlightGuide('tornado',true);$('#gestureName').textContent='双臂画圈 · 龙卷风释放';playerAttack('tornado',motion.tornadoPower);
  }else if(motion.forwardActive){
    keys.KeyA=keys.KeyD=false;playerBlocking=false;highlightGuide('blast',true);$('#gestureName').textContent=`前冲拳 · 光弹力度 ${Math.round(motion.forwardPower*100)}%`;
    const interval=300-motion.forwardPower*130;if(now-lastForwardAttack>interval){playerAttack('projectile',motion.forwardPower,motion.forwardY);lastForwardAttack=now;}
  }else if(motion.active){
    keys.KeyA=keys.KeyD=false;playerBlocking=false;highlightGuide('rush',true);$('#gestureName').textContent=`双臂挥动 · 攻击力度 ${Math.round(motion.power*100)}%`;
    const interval=360-motion.power*190;if(now-lastMotionAttack>interval){playerAttack('rush',motion.power);lastMotionAttack=now;}
  }else{
    highlightGuide(gesture,true);if(now-gestureSince>220&&now-lastGestureAction>650){if(gesture==='Closed_Fist')playerAttack('punch');if(gesture==='Victory')playerAttack('beam');if(gesture==='Open_Palm')playerAttack('block');lastGestureAction=now;}playerBlocking=gesture==='Open_Palm';
  }
}

function start(useCamera){ensureAudio();$('#startScreen').classList.remove('show');startCampaign();toast(useCamera?'正在生成你的光之巨人轮廓':'第一关开始');guardian.visible=true;$('#silhouetteStage').classList.remove('live');if(useCamera)enableCamera();}
$('#startCamera').onclick=()=>start(true);$('#startKeyboard').onclick=()=>start(false);$('#cameraButton').onclick=enableCamera;$('#soundButton').onclick=toggleAudio;$('#restartButton').onclick=handleResultAction;

function animate(now=0){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.033);readGesture(now);
  animateCity(now);
  if(hitStop>0){hitStop-=dt;renderer.render(scene,camera);return;}
  for(let i=activeVfx.length-1;i>=0;i--){const effect=activeVfx[i];effect.life-=dt;const progress=1-Math.max(0,effect.life)/effect.maxLife;effect.update(effect,progress,dt);if(effect.life<=0){scene.remove(effect.object);effect.object.traverse?.((child)=>{child.geometry?.dispose?.();child.material?.dispose?.();});activeVfx.splice(i,1);}}
  if(running&&!gameOver){
    const move=(keys.KeyD?1:0)-(keys.KeyA?1:0);guardian.position.x=THREE.MathUtils.clamp(guardian.position.x+move*7*dt,-14,monster.position.x-3.8);
    attackCooldown=Math.max(0,attackCooldown-dt);tornadoCooldown=Math.max(0,tornadoCooldown-dt);enemyCooldown-=dt;energy=Math.min(100,energy+5.5*playerPower.energyRegen*dt);
    const level=levels[currentLevel],frenzy=level.affixes.some(a=>a.id==='frenzy')&&enemyHp<level.maxHp*.4,dist=monster.position.x-guardian.position.x,rageSpeed=bossEnraged||frenzy?1.38:1;
    if(monsterKnockback>0){monsterKnockback=Math.max(0,monsterKnockback-dt);const flight=1-monsterKnockback/1.2;monster.position.x+=dt*7.8;monster.position.y=Math.sin(flight*Math.PI)*4.2;monster.rotation.z-=dt*7.5;}else if(monsterStunned>0){monsterStunned=Math.max(0,monsterStunned-dt);monster.position.y=1.15+Math.sin(now*.014)*.35;monster.rotation.y+=dt*5.8;}else if(dist>5.4)monster.position.x-=dt*(level.speed+Math.max(0,(level.maxHp-enemyHp)/level.maxHp*.55))*rageSpeed;else if(enemyCooldown<=0)enemyAttack();
    if(level.affixes.some(a=>a.id==='regen')&&now-enemyLastDamaged>3000)enemyHp=Math.min(level.maxHp,enemyHp+level.maxHp*.02*dt);
    if(attackCooldown<.22){guardian.userData.leftArm.rotation.z*=.78;guardian.userData.rightArm.rotation.z*=.78;guardian.userData.rightArm.rotation.x*=.78;guardian.rotation.z*=.78;}
    // 键盘按住 K 或保持张掌都能持续防御；单次按键同时保留“完美格挡”窗口。
    playerBlocking=Boolean(keys.KeyK||lastGesture==='Open_Palm');
    monster.userData.arms.forEach(a=>a.rotation.z*=.86);if(monster.userData.hitTimer>0){monster.userData.hitTimer-=dt;}else if(monsterKnockback<=0&&monsterStunned<=0){monster.rotation.z*=.78;monster.scale.lerp(new THREE.Vector3(level.scale,level.scale,level.scale),.2);}
    guardian.position.y=Math.sin(now*.004)*.06;if(monsterKnockback<=0&&monsterStunned<=0){monster.position.y=Math.sin(now*.003+2)*.1;monster.rotation.y+=(-.15-monster.rotation.y)*.08;}
    guardian.userData.legL.rotation.z=Math.sin(now*.01)*move*.12;guardian.userData.legR.rotation.z=-guardian.userData.legL.rotation.z;
    updateHud();
  }
  const targetX=(guardian.position.x+monster.position.x)*.5;camera.position.x+=(targetX-camera.position.x)*.025;camera.lookAt(camera.position.x,5.1,0);
  if(shake>0){camera.position.y=10+(Math.random()-.5)*shake;camera.position.z=30+(Math.random()-.5)*shake;shake*=.82;}else{camera.position.y+=(10-camera.position.y)*.1;camera.position.z+=(30-camera.position.z)*.1;}
  renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
