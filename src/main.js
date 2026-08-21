import * as THREE from 'three';
import { BloomEffect, EffectComposer, EffectPass, RenderPass, SMAAEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect } from 'postprocessing';
import { GestureRecognizer, ImageSegmenter, FilesetResolver, DrawingUtils } from '@mediapipe/tasks-vision';
import { resolveCombatMove } from './config/combat.js';
import { createCityDestructionSystem } from './systems/city-destruction.js';
import './style.css';

const $ = (s) => document.querySelector(s);
const canvas = $('#game');
// 战斗招式带属于全屏 HUD，不能被左上角色状态容器裁切或建立局部定位上下文。
$('#app').append($('.gesture-guide'));
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x82b9d3);
scene.fog = new THREE.FogExp2(0xa8c6cd, 0.011);
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, .1, 300);
camera.position.set(0, 11, 31);
camera.lookAt(0, 6, 0);
const clock = new THREE.Clock();
const composer=new EffectComposer(renderer,{multisampling:0});composer.addPass(new RenderPass(scene,camera));
const cinematicPass=new EffectPass(camera,new BloomEffect({intensity:1.15,luminanceThreshold:.72,luminanceSmoothing:.24,mipmapBlur:true}),new VignetteEffect({offset:.18,darkness:.68}),new ToneMappingEffect({mode:ToneMappingMode.ACES_FILMIC,exposure:1.04}),new SMAAEffect());composer.addPass(cinematicPass);

scene.add(new THREE.HemisphereLight(0xd7f4ff, 0x5e6f48, 2.05));
const moon = new THREE.DirectionalLight(0xfff0cf, 3.1); moon.position.set(-12, 22, 12); moon.castShadow = true; moon.shadow.mapSize.set(2048,2048); scene.add(moon);
const cameraFill=new THREE.DirectionalLight(0xb9dcff,2.2);cameraFill.position.set(10,13,20);scene.add(cameraFill);
moon.shadow.camera.left=-28;moon.shadow.camera.right=28;moon.shadow.camera.top=24;moon.shadow.camera.bottom=-12;moon.shadow.camera.near=1;moon.shadow.camera.far=70;moon.shadow.bias=-.00018;moon.shadow.normalBias=.035;
const lavaLight = new THREE.PointLight(0xff6b28, 28, 24, 2); lavaLight.position.set(11,5,1); scene.add(lavaLight);

function mat(color, rough=.65, metal=.08, emissive=0x000000, intensity=0) {
  return new THREE.MeshStandardMaterial({ color, roughness:rough, metalness:metal, emissive, emissiveIntensity:intensity, flatShading:true });
}
function physMat(color,rough=.4,metal=.45,emissive=0x000000,intensity=0,clearcoat=.25){return new THREE.MeshPhysicalMaterial({color,roughness:rough,metalness:metal,emissive,emissiveIntensity:intensity,clearcoat,clearcoatRoughness:.22});}
const silver = physMat(0xe2edf2,.22,.42,0x244f66,.2,.72), red = physMat(0xb92c39,.32,.32,0x3b050c,.12,.5), dark = physMat(0x13283b,.48,.3,0x03111f,.08,.22);
const cyan = physMat(0xa9faff,.16,.3,0x24d9ff,5.2,.7), monsterSkin=physMat(0x292b28,.82,.04,0x100d09,.08,.12), monsterArmor=physMat(0x657546,.78,.03,0x171b0c,.08,.1), monsterDark=physMat(0x171b1a,.88,.02,0x120805,.06,.08), lava=physMat(0xff6b2b,.32,.08,0xff2408,4.2,.3);
[monsterSkin,monsterArmor,monsterDark].forEach(material=>{material.flatShading=true;material.needsUpdate=true;});
const vfxCyan = new THREE.MeshBasicMaterial({color:0xb9fbff,transparent:true,opacity:.92,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
const vfxBlue = new THREE.MeshBasicMaterial({color:0x2edcff,transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});

function mesh(geo, material, pos, parent, rot=[0,0,0]) { const o=new THREE.Mesh(geo,material);o.position.set(...pos);o.rotation.set(...rot);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o; }
function createGuardian(){
  const g=new THREE.Group();g.name='原创光之守卫·曜星';const visualRoot=new THREE.Group();visualRoot.name='曜星视觉骨架';g.add(visualRoot);
  const torso=new THREE.Group();torso.position.set(0,5.45,0);visualRoot.add(torso);const torsoMass=mesh(new THREE.CapsuleGeometry(1.38,2.65,7,16),dark,[0,0,0],torso);torsoMass.scale.set(1.05,1,.82);
  const chest=mesh(new THREE.SphereGeometry(1.55,20,12),silver,[0,.63,.05],torso);chest.scale.set(1.18,.9,.72);
  const chestRed=mesh(new THREE.CylinderGeometry(1.02,1.32,1.9,7),red,[0,-.4,.48],torso,[Math.PI/2,0,0]);chestRed.scale.z=.34;
  mesh(new THREE.BoxGeometry(.18,2.05,.18),cyan,[0,.45,1.14],torso,[0,0,.62]);mesh(new THREE.BoxGeometry(.18,2.05,.18),cyan,[0,.45,1.14],torso,[0,0,-.62]);
  mesh(new THREE.OctahedronGeometry(.36,1),cyan,[0,.27,1.5],torso).scale.set(1,1.16,.62);
  const waist=new THREE.Group();waist.position.set(0,3.65,0);visualRoot.add(waist);mesh(new THREE.CylinderGeometry(.98,1.16,.78,12),dark,[0,0,0],waist);mesh(new THREE.CylinderGeometry(1.15,1.02,.7,12),red,[0,-.53,0],waist);
  const head=new THREE.Group();head.position.set(0,8.15,0);visualRoot.add(head);const helmet=mesh(new THREE.SphereGeometry(1.08,20,14),silver,[0,0,0],head);helmet.scale.set(.88,1.08,.82);
  const mask=mesh(new THREE.SphereGeometry(.91,18,10),dark,[0,-.1,.46],head);mask.scale.set(.83,.72,.48);
  const eyeGeo=new THREE.ConeGeometry(.25,.82,3);const eyeL=mesh(eyeGeo,cyan,[-.36,.1,1.02],head,[Math.PI/2,0,-.12]),eyeR=mesh(eyeGeo,cyan,[.36,.1,1.02],head,[Math.PI/2,0,.12]);eyeL.scale.x=1.25;eyeR.scale.x=1.25;
  [-1,1].forEach(side=>{const fin=mesh(new THREE.ConeGeometry(.23,1.18,5),side<0?silver:red,[side*.72,.63,-.18],head,[.36,0,side*-.48]);fin.scale.z=.58;const lowerFin=mesh(new THREE.ConeGeometry(.16,.82,5),red,[side*.9,.18,-.16],head,[.52,0,side*-.72]);lowerFin.scale.z=.48;});
  const makeArm=(side)=>{const arm=new THREE.Group();arm.position.set(side*1.62,6.45,0);visualRoot.add(arm);const shoulder=mesh(new THREE.SphereGeometry(.72,14,9),silver,[0,0,0],arm);shoulder.scale.set(1.15,.9,.86);mesh(new THREE.CapsuleGeometry(.42,1.35,6,10),dark,[side*.04,-1.05,0],arm,[0,0,side*-.06]);mesh(new THREE.BoxGeometry(.42,.86,.32),red,[side*.28,-.92,.36],arm,[0,0,side*-.2]);const forearm=new THREE.Group();forearm.position.set(side*.08,-2.05,0);arm.add(forearm);mesh(new THREE.SphereGeometry(.47,12,8),dark,[0,0,0],forearm);const guard=mesh(new THREE.CapsuleGeometry(.5,1.3,6,10),silver,[side*.08,-1.0,.03],forearm,[0,0,side*.08]);guard.scale.set(1,.95,.9);mesh(new THREE.BoxGeometry(.22,1.05,.32),red,[side*.38,-1.02,.42],forearm,[0,0,side*-.12]);mesh(new THREE.BoxGeometry(.68,.42,.82),dark,[side*.18,-2.05,.08],forearm);return{arm,forearm};};
  const left=makeArm(-1),right=makeArm(1);
  const makeLeg=(side)=>{const leg=new THREE.Group();leg.position.set(side*.68,3.05,0);visualRoot.add(leg);mesh(new THREE.CapsuleGeometry(.54,1.25,6,11),dark,[0,-.9,0],leg);mesh(new THREE.BoxGeometry(.42,.92,.34),red,[side*.28,-.86,.4],leg,[0,0,side*-.12]);const knee=new THREE.Group();knee.position.set(0,-1.85,0);leg.add(knee);mesh(new THREE.SphereGeometry(.56,12,8),silver,[0,0,.12],knee);mesh(new THREE.CapsuleGeometry(.5,1.25,6,11),dark,[0,-1.02,0],knee);mesh(new THREE.BoxGeometry(.6,1.12,.34),silver,[0,-1.02,.46],knee);mesh(new THREE.BoxGeometry(.18,.9,.38),red,[side*.3,-1.03,.57],knee,[0,0,side*-.08]);const boot=mesh(new THREE.BoxGeometry(.92,.55,1.38),dark,[0,-2.06,.34],knee);boot.rotation.x=-.08;return{leg,knee};};
  const leftLeg=makeLeg(-1),rightLeg=makeLeg(1);
  const joints=[visualRoot,torso,waist,head,left.arm,right.arm,left.forearm,right.forearm,leftLeg.leg,rightLeg.leg,leftLeg.knee,rightLeg.knee];
  g.userData={visualRoot,torso,leftArm:left.arm,rightArm:right.arm,leftForearm:left.forearm,rightForearm:right.forearm,legL:leftLeg.leg,legR:rightLeg.leg,kneeL:leftLeg.knee,kneeR:rightLeg.knee,head,chest,waist,joints,baseY:0};return g;
}
function createMonster(){
  const g=new THREE.Group();g.name='原创岩角兽·砾咚';const visualRoot=new THREE.Group();visualRoot.name='砾咚视觉骨架';g.add(visualRoot);
  const body=new THREE.Group();body.position.set(0,5.18,0);visualRoot.add(body);const bodyMass=mesh(new THREE.DodecahedronGeometry(2.28,2),monsterSkin,[0,0,0],body);bodyMass.scale.set(1.08,1.2,.92);
  [[-1.05,.75,.2,.78],[0,1.12,-.05,1.08],[1.08,.72,.12,.86]].forEach(([x,y,z,s])=>{const plate=mesh(new THREE.DodecahedronGeometry(.9,1),monsterArmor,[x,y,z],body);plate.scale.set(1.18*s,.58*s,.62*s);});
  mesh(new THREE.CylinderGeometry(.94,1.18,1.15,10),monsterDark,[0,7.05,0],visualRoot);
  const head=new THREE.Group();head.position.set(0,8.1,0);visualRoot.add(head);const skull=mesh(new THREE.DodecahedronGeometry(1.42,2),monsterSkin,[0,0,0],head);skull.scale.set(1.03,.92,.9);
  const jaw=mesh(new THREE.BoxGeometry(1.65,.72,1.25),monsterDark,[0,-.55,.55],head,[-.12,0,0]);
  [-1,1].forEach(side=>{const hornBase=new THREE.Group();hornBase.position.set(side*.88,.52,-.02);hornBase.rotation.set(.12,side*.12,side*-.96);head.add(hornBase);mesh(new THREE.ConeGeometry(.4,1.48,7),monsterArmor,[0,.6,0],hornBase,[0,0,0]);const hornTip=mesh(new THREE.ConeGeometry(.22,1.05,7),monsterDark,[side*.18,1.42,0],hornBase,[0,0,side*-.32]);hornTip.scale.z=.82;});
  const eyeL=mesh(new THREE.SphereGeometry(.24,12,8),lava,[-.48,.18,1.15],head),eyeR=mesh(new THREE.SphereGeometry(.24,12,8),lava,[.48,.18,1.15],head);eyeL.scale.x=1.45;eyeR.scale.x=1.45;
  for(let i=0;i<7;i++){const core=mesh(new THREE.TetrahedronGeometry(.33+(i%3)*.1,1),lava,[(i-3)*.58,.27+Math.sin(i*.9)*.48,2.0],body);core.rotation.z=i*.42;}
  const arms=[],forearms=[];[-1,1].forEach((side)=>{const a=new THREE.Group();a.position.set(side*2.08,6.35,0);visualRoot.add(a);const shoulder=mesh(new THREE.DodecahedronGeometry(.92,1),monsterArmor,[0,0,0],a);shoulder.scale.set(1.15,.9,.9);mesh(new THREE.CapsuleGeometry(.62,1.55,6,10),monsterSkin,[side*.13,-1.15,0],a,[0,0,side*-.12]);const forearm=new THREE.Group();forearm.position.set(side*.18,-2.25,0);a.add(forearm);mesh(new THREE.DodecahedronGeometry(.68,1),lava,[0,0,0],forearm);const lower=mesh(new THREE.CapsuleGeometry(.72,1.4,6,10),monsterDark,[side*.12,-1.05,0],forearm,[0,0,side*.12]);lower.scale.set(1.05,1,.94);mesh(new THREE.DodecahedronGeometry(.9,1),monsterSkin,[side*.24,-2.12,.12],forearm);for(let c=0;c<3;c++)mesh(new THREE.ConeGeometry(.14,.58,5),monsterArmor,[side*(.02+c*.22),-2.62,.28+(c%2)*.18],forearm,[Math.PI/2,0,0]);arms.push(a);forearms.push(forearm);});
  const legs=[];[-1,1].forEach(side=>{const leg=new THREE.Group();leg.position.set(side*.94,3.42,0);visualRoot.add(leg);mesh(new THREE.CapsuleGeometry(.74,1.55,6,11),monsterDark,[0,-1.05,0],leg);mesh(new THREE.DodecahedronGeometry(.66,1),lava,[0,-2.08,.25],leg);const foot=mesh(new THREE.BoxGeometry(1.32,.68,1.72),monsterSkin,[side*.08,-2.68,.38],leg);foot.rotation.x=-.06;legs.push(leg);});
  const tailSegments=[];let tailParent=visualRoot;for(let i=0;i<4;i++){const segment=new THREE.Group();segment.position.set(i===0?1.18:.92,i===0?4.4:-.18,i===0?-.82:-.06);tailParent.add(segment);const tailMesh=mesh(new THREE.DodecahedronGeometry(.72-i*.09,1),i%2?monsterSkin:monsterArmor,[.45,0,0],segment);tailMesh.scale.set(1.4,.78,1);tailSegments.push(segment);tailParent=segment;}const tailHammer=mesh(new THREE.DodecahedronGeometry(.92,1),monsterDark,[1.05,0,0],tailParent);tailHammer.scale.set(1.38,.9,1.25);
  for(let i=0;i<3;i++){const spine=mesh(new THREE.ConeGeometry(.36+i*.06,1.18+i*.1,6),monsterArmor,[0,6.7-i*.85,-1.65-i*.08],visualRoot,[Math.PI/2,0,0]);spine.scale.x=1.12;}
  const joints=[visualRoot,body,head,jaw,...arms,...forearms,...legs,...tailSegments];g.userData={visualRoot,arms,forearms,legs,tailSegments,tailHammer,head,jaw,body,joints,baseY:0};return g;
}

const guardian=createGuardian();guardian.position.set(-8,0,0);guardian.rotation.y=.15;scene.add(guardian);
const monster=createMonster();monster.position.set(8,0,0);monster.rotation.y=-.15;scene.add(monster);

const CHARACTER_SPRITE_FRAMES={
  player:{idle:[0,0],move:[2,0],PunchRight:[1,0],PunchLeft:[1,0],HeavyPunch:[1,0],Block:[1,1],Beam:[2,1],DartSlash:[0,1],SpinSlash:[0,1],Tornado:[0,1],StinkSlam:[3,0],Hurt:[3,1],Victory:[3,0],Defeat:[3,1]},
  enemy:{idle:[0,0],move:[0,0],MonsterPunch:[2,0],MonsterSmash:[3,0],MonsterThrow:[0,1],MonsterTailSweep:[1,1],MonsterCharge:[1,0],MonsterHurt:[2,1],MonsterStunned:[3,1],MonsterRoar:[0,0],MonsterDefeat:[2,1]}
};
function attachCharacterSprite(actor,role,url,size,flipX=false){
  const texture=new THREE.TextureLoader().load(url,()=>{actor.userData.visualRoot.visible=false;sprite.visible=true;},undefined,(error)=>console.warn(`角色动作素材加载失败：${url}`,error));
  texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.repeat.set(flipX?-.25:.25,.5);
  const material=new THREE.SpriteMaterial({map:texture,transparent:true,alphaTest:.015,depthWrite:false,toneMapped:false,fog:false});
  const sprite=new THREE.Sprite(material);sprite.name=`${role==='player'?'曜星':'砾咚'}设计动作精灵`;sprite.center.set(.5,.025);sprite.position.set(0,0,1.35);sprite.scale.set(size,size,1);sprite.visible=false;sprite.renderOrder=8;actor.add(sprite);
  const trailMaterial=new THREE.SpriteMaterial({map:texture,transparent:true,opacity:0,alphaTest:.015,depthWrite:false,toneMapped:false,fog:false,blending:THREE.AdditiveBlending});
  const trail=new THREE.Sprite(trailMaterial);trail.name=`${role==='player'?'曜星':'砾咚'}动作残影`;trail.center.copy(sprite.center);trail.position.set(0,0,1.24);trail.scale.copy(sprite.scale);trail.visible=false;trail.renderOrder=7;actor.add(trail);
  actor.userData.designSprite=sprite;actor.userData.designTrail=trail;actor.userData.designTexture=texture;actor.userData.spriteFlipX=flipX;actor.userData.spriteSize=size;actor.userData.spriteBlend=1;actor.userData.spriteFrame='';
}
function updateCharacterSprite(role,actionName,moveBlend,progress,dt,now){
  const actor=role==='player'?guardian:monster,data=actor.userData,texture=data.designTexture,sprite=data.designSprite,trail=data.designTrail;if(!texture||!sprite)return;
  let frameKey=actionName||(Math.abs(moveBlend)>.01?'move':'idle');
  if(actionName&&role==='player'){
    if(actionName==='PunchRight'||actionName==='PunchLeft'||actionName==='HeavyPunch')frameKey=progress<.16?'move':progress>.84?'idle':actionName;
    else if(actionName==='Block')frameKey=progress<.12?'move':'Block';
    else if(actionName==='Beam')frameKey=progress<.16?'Block':progress>.9?'idle':'Beam';
    else if((actionName==='DartSlash'||actionName==='SpinSlash'||actionName==='Tornado')&&progress<.12)frameKey='move';
    else if(actionName==='Hurt'&&progress>.86)frameKey='idle';
  }else if(actionName){
    if(actionName==='MonsterPunch')frameKey=progress<.16?'idle':progress>.86?'idle':'MonsterPunch';
    else if(actionName==='MonsterSmash')frameKey=progress<.15?'MonsterRoar':progress>.86?'idle':'MonsterSmash';
    else if(actionName==='MonsterThrow')frameKey=progress<.18?'idle':progress>.88?'idle':'MonsterThrow';
    else if(actionName==='MonsterTailSweep')frameKey=progress<.16?'idle':progress>.88?'idle':'MonsterTailSweep';
    else if(actionName==='MonsterCharge')frameKey=progress<.14?'idle':progress>.72?'MonsterPunch':'MonsterCharge';
    else if(actionName==='MonsterHurt'&&progress>.86)frameKey='idle';
  }
  if(data.spriteFrame!==frameKey){const frame=CHARACTER_SPRITE_FRAMES[role][frameKey]||CHARACTER_SPRITE_FRAMES[role].idle,offsetX=data.spriteFlipX?(frame[0]+1)*.25:frame[0]*.25;texture.offset.set(offsetX,frame[1]===0?.5:0);data.spriteFrame=frameKey;data.spriteBlend=0;}
  data.spriteBlend=Math.min(1,data.spriteBlend+dt*9.5);
  const size=data.spriteSize,pulse=Math.sin(progress*Math.PI),strike=THREE.MathUtils.smoothstep(progress,.18,.46)*(1-THREE.MathUtils.smoothstep(progress,.74,1)),hold=THREE.MathUtils.smoothstep(progress,.08,.3)*(1-THREE.MathUtils.smoothstep(progress,.86,1)),breath=Math.sin(now*.0036),step=Math.sin(now*.013),blend=THREE.MathUtils.smoothstep(data.spriteBlend,0,1);
  let x=0,y=0,rotation=0,sx=size,sy=size,opacity=.2+.8*blend,trailOpacity=0,trailX=0,trailY=0;
  if(!actionName){if(Math.abs(moveBlend)>.01){y=Math.abs(step)*(role==='player'?.18:.12);rotation=step*(role==='player'?.018:.012)*Math.sign(moveBlend||1);sx*=1+Math.abs(step)*.012;sy*=1-Math.abs(step)*.008;}else{y=breath*(role==='player'?.065:.085);sx*=1-breath*.004;sy*=1+breath*.007;}}
  else if(role==='player'){
    switch(actionName){
      case'PunchRight':case'PunchLeft':x=.48*strike;y=.1*pulse;rotation=-.035*pulse;sx*=1+.025*strike;sy*=1-.012*strike;trailOpacity=.18*strike;trailX=-.48;break;
      case'HeavyPunch':x=.64*strike;y=.18*pulse;rotation=-.052*pulse;sx*=1+.04*strike;sy*=1-.018*strike;trailOpacity=.24*strike;trailX=-.68;trailY=-.05;break;
      case'Block':x=-.09*hold;y=.035*Math.sin(now*.018);sx*=1+.012*hold;sy*=1+.018*hold;break;
      case'Beam':x=-.2*hold;y=.045*Math.sin(now*.02);rotation=-.014*hold;sx*=1+.018*hold;trailOpacity=.16*hold;trailX=-.26;break;
      case'DartSlash':case'SpinSlash':case'Tornado':rotation=.055*Math.sin(progress*Math.PI*2);y=.13*pulse;sx*=1+.035*pulse;sy*=1+.02*pulse;trailOpacity=.22*pulse;trailX=-.38;break;
      case'StinkSlam':y=.2*pulse-.13*strike;sx*=1+.055*strike;sy*=1-.04*strike;trailOpacity=.15*pulse;trailY=.3;break;
      case'Hurt':x=-.34*pulse;y=.08*pulse;rotation=-.085*pulse;opacity*=1-.18*Math.abs(Math.sin(progress*Math.PI*6));trailOpacity=.12*pulse;trailX=.34;break;
      case'Victory':y=.18*hold;sx*=1+.025*hold;sy*=1+.025*hold;break;
      case'Defeat':y=-.32*hold;rotation=-.09*hold;sy*=1-.035*hold;break;
    }
  }else{
    switch(actionName){
      case'MonsterPunch':x=-.45*strike;y=.08*pulse;rotation=.032*pulse;sx*=1+.035*strike;trailOpacity=.2*strike;trailX=.52;break;
      case'MonsterSmash':y=.2*pulse-.2*strike;sx*=1+.07*strike;sy*=1-.055*strike;trailOpacity=.18*strike;trailY=.38;break;
      case'MonsterThrow':y=.13*pulse;rotation=-.025*pulse;trailOpacity=.12*strike;trailX=.25;break;
      case'MonsterTailSweep':rotation=.07*Math.sin(progress*Math.PI*2);x=-.18*strike;sx*=1+.04*pulse;trailOpacity=.24*pulse;trailX=.48;break;
      case'MonsterCharge':x=-.5*hold;y=Math.abs(step)*.12;sx*=1+.045*hold;sy*=1-.018*hold;trailOpacity=.27*hold;trailX=.72;break;
      case'MonsterHurt':x=.32*pulse;y=.1*pulse;rotation=.075*pulse;opacity*=1-.16*Math.abs(Math.sin(progress*Math.PI*5));trailOpacity=.14*pulse;trailX=-.3;break;
      case'MonsterStunned':y=-.14*hold+.055*Math.sin(now*.018);rotation=.035*Math.sin(now*.014);sy*=1-.025*hold;break;
      case'MonsterRoar':y=.1*pulse;sx*=1+.035*pulse;sy*=1+.045*pulse;break;
      case'MonsterDefeat':y=-.38*hold;rotation=.1*hold;sy*=1-.05*hold;break;
    }
  }
  sprite.position.set(x,y,1.35);sprite.scale.set(sx,sy,1);sprite.material.rotation=rotation;sprite.material.opacity=opacity;
  if(trail){trail.visible=trailOpacity>.01;trail.position.set(x+trailX,y+trailY,1.24);trail.scale.set(sx*1.015,sy*1.015,1);trail.material.rotation=rotation;trail.material.opacity=trailOpacity;}
}
attachCharacterSprite(guardian,'player','./assets/characters/hero-yaoxing-actions-v2.png',12.8);
attachCharacterSprite(monster,'enemy','./assets/characters/kaiju-lidong-actions-v2.png',14.2,true);

const CHARACTER_ACTION_DURATION={
  PunchRight:.5,PunchLeft:.5,HeavyPunch:.78,Block:.62,Beam:.96,DartSlash:.52,SpinSlash:.94,Tornado:.86,StinkSlam:1.05,Hurt:.48,Victory:1.4,Defeat:1.3,
  MonsterPunch:.76,MonsterSmash:1.12,MonsterThrow:1.08,MonsterTailSweep:1.02,MonsterCharge:.98,MonsterHurt:.5,MonsterStunned:.9,MonsterRoar:1.2,MonsterDefeat:1.35
};
const characterActions={player:null,enemy:null};let playerMoveVisual=0,monsterMoveVisual=0;
function bindCharacterPose(actor){actor.userData.restPose=actor.userData.joints.map(joint=>({joint,px:joint.position.x,py:joint.position.y,pz:joint.position.z,rx:joint.rotation.x,ry:joint.rotation.y,rz:joint.rotation.z}));}
bindCharacterPose(guardian);bindCharacterPose(monster);
function resetCharacterPose(actor){for(const pose of actor.userData.restPose){const joint=pose.joint;joint.position.set(pose.px,pose.py,pose.pz);joint.rotation.set(pose.rx,pose.ry,pose.rz);}}
function poseJoint(joint,x=0,y=0,z=0,weight=1){if(!joint||weight<=0)return;joint.rotation.x+=x*weight;joint.rotation.y+=y*weight;joint.rotation.z+=z*weight;}
function shiftJoint(joint,x=0,y=0,z=0,weight=1){if(!joint||weight<=0)return;joint.position.x+=x*weight;joint.position.y+=y*weight;joint.position.z+=z*weight;}
function playRigged(role,name,speed=1){characterActions[role]={name,elapsed:0,duration:(CHARACTER_ACTION_DURATION[name]||.7)/Math.max(.55,speed)};}
function updateCharacterPose(role,dt,now,moveBlend=0){
  const actor=role==='player'?guardian:monster,data=actor.userData;resetCharacterPose(actor);const breath=Math.sin(now*.0032),stride=Math.sin(now*.012)*moveBlend,action=characterActions[role];
  shiftJoint(data.visualRoot,0,Math.abs(breath)*(role==='player'?.035:.055),0);poseJoint(data.torso||data.body,breath*.018,0,0);poseJoint(data.head,-breath*.012,breath*.016,0);
  if(role==='player'){poseJoint(data.leftArm,0,0,-.035-breath*.012);poseJoint(data.rightArm,0,0,.035+breath*.012);if(!action&&Math.abs(moveBlend)>.01){poseJoint(data.legL,0,0,stride*.24);poseJoint(data.legR,0,0,-stride*.24);poseJoint(data.kneeL,0,0,-Math.max(0,-stride)*.36);poseJoint(data.kneeR,0,0,Math.min(0,-stride)*.36);poseJoint(data.leftArm,0,0,-stride*.2);poseJoint(data.rightArm,0,0,stride*.2);}}
  else{data.tailSegments.forEach((segment,index)=>poseJoint(segment,0,Math.sin(now*.0027+index*.52)*(.07+index*.018),0));if(!action&&moveBlend>.01){poseJoint(data.legs[0],0,0,stride*.18);poseJoint(data.legs[1],0,0,-stride*.18);poseJoint(data.arms[0],0,0,-stride*.12);poseJoint(data.arms[1],0,0,stride*.12);poseJoint(data.body,Math.abs(stride)*.035,0,0);}}
  let actionName=action?.name,p=0;if(action){action.elapsed+=dt;p=Math.min(1,action.elapsed/action.duration);}else if(role==='player'&&playerBlocking){actionName='Block';p=.5;}updateCharacterSprite(role,actionName,moveBlend,p,dt,now);if(!actionName)return;
  const pulse=Math.sin(p*Math.PI),wind=Math.sin(Math.min(1,p/.32)*Math.PI/2)*(1-THREE.MathUtils.smoothstep(p,.3,.52)),strike=THREE.MathUtils.smoothstep(p,.24,.48)*(1-THREE.MathUtils.smoothstep(p,.72,1)),hold=THREE.MathUtils.smoothstep(p,.08,.28)*(1-THREE.MathUtils.smoothstep(p,.82,1));
  const heroPunch=(side,power=1)=>{const arm=side>0?data.rightArm:data.leftArm,forearm=side>0?data.rightForearm:data.leftForearm,guard=side>0?data.leftArm:data.rightArm,reach=side>0?1.58:1.92;poseJoint(data.torso,0,-side*.22*strike,.1*wind);poseJoint(arm,-1.18*strike+.32*wind,-side*.12*strike,reach*strike-side*.24*wind);poseJoint(forearm,-.16*strike,0,(side>0?.08:-.35)*strike-side*.72*wind);poseJoint(guard,-.5*(wind+strike*.25),0,.72*(wind+strike*.4));shiftJoint(data.visualRoot,.18*strike*power,0,0);};
  switch(actionName){
    case'PunchRight':heroPunch(1);break;case'PunchLeft':heroPunch(-1);break;
    case'HeavyPunch':heroPunch(1,1.45);poseJoint(data.torso,-.3*pulse,-.2*strike,0);poseJoint(data.rightArm,-.42*strike,0,.34*strike);poseJoint(data.leftArm,-.78*pulse,0,.32*pulse);poseJoint(data.kneeL,0,0,-.32*pulse);shiftJoint(data.visualRoot,.22*strike,.12*pulse,0);break;
    case'Block':poseJoint(data.leftArm,-1.05*hold,0,1.28*hold);poseJoint(data.rightArm,-1.05*hold,0,.96*hold);poseJoint(data.leftForearm,-.62*hold,0,-.38*hold);poseJoint(data.rightForearm,-.62*hold,0,.34*hold);poseJoint(data.torso,-.1*hold,-.12*hold,0);break;
    case'Beam':poseJoint(data.leftArm,-1.36*hold,.08*hold,1.48*hold);poseJoint(data.rightArm,-1.36*hold,-.08*hold,1.18*hold);poseJoint(data.leftForearm,-.42*hold,0,-.3*hold);poseJoint(data.rightForearm,-.42*hold,0,.28*hold);poseJoint(data.torso,-.16*hold,-.18*hold,0);break;
    case'DartSlash':poseJoint(data.torso,0,-.5*strike,0);poseJoint(data.rightArm,-.5*pulse,-1.1*strike,1.78*strike-.62*wind);poseJoint(data.rightForearm,0,0,.72*wind);poseJoint(data.visualRoot,0,0,-.12*pulse);break;
    case'SpinSlash':poseJoint(data.leftArm,-.45*pulse,0,-1.18*pulse);poseJoint(data.rightArm,-.45*pulse,0,1.18*pulse);poseJoint(data.leftForearm,0,0,.52*pulse);poseJoint(data.rightForearm,0,0,-.52*pulse);poseJoint(data.visualRoot,0,p*Math.PI*2,-.16*pulse);poseJoint(data.legL,0,0,-.28*pulse);poseJoint(data.legR,0,0,.28*pulse);break;
    case'Tornado':poseJoint(data.leftArm,-1.3*pulse,0,-.88*pulse);poseJoint(data.rightArm,-1.3*pulse,0,.88*pulse);poseJoint(data.leftForearm,0,0,.9*pulse);poseJoint(data.rightForearm,0,0,-.9*pulse);poseJoint(data.torso,0,.32*Math.sin(p*Math.PI*2),0);break;
    case'StinkSlam':poseJoint(data.torso,.42*pulse,0,0);poseJoint(data.leftArm,-.82*pulse,0,.25*pulse);poseJoint(data.rightArm,-.82*pulse,0,-.25*pulse);poseJoint(data.leftForearm,0,0,.82*pulse);poseJoint(data.rightForearm,0,0,-.82*pulse);poseJoint(data.legL,-.38*pulse,0,0);poseJoint(data.legR,-.38*pulse,0,0);shiftJoint(data.visualRoot,0,-.32*pulse,0);break;
    case'Hurt':poseJoint(data.visualRoot,-.18*pulse,0,.27*pulse);poseJoint(data.head,-.25*pulse,.18*pulse,0);poseJoint(data.leftArm,.36*pulse,0,-.58*pulse);poseJoint(data.rightArm,.36*pulse,0,.58*pulse);shiftJoint(data.visualRoot,-.18*pulse,0,0);break;
    case'Victory':poseJoint(data.rightArm,-.15*hold,0,2.7*hold);poseJoint(data.rightForearm,0,0,-.12*hold);poseJoint(data.leftArm,-.35*hold,0,.42*hold);poseJoint(data.head,-.16*hold,.12*hold,0);poseJoint(data.torso,-.08*hold,-.14*hold,0);break;
    case'Defeat':poseJoint(data.torso,.48*hold,0,0);poseJoint(data.head,.34*hold,0,0);poseJoint(data.legL,-.55*hold,0,-.12*hold);poseJoint(data.kneeL,1.05*hold,0,0);poseJoint(data.rightArm,.3*hold,0,.35*hold);shiftJoint(data.visualRoot,0,-.68*hold,0);break;
    case'MonsterPunch':poseJoint(data.body,0,.24*strike,-.12*wind);poseJoint(data.arms[1],-1.12*strike+.28*wind,0,-1.72*strike);poseJoint(data.forearms[1],-.2*strike,0,-.82*wind);poseJoint(data.arms[0],-.4*pulse,0,.22*pulse);shiftJoint(data.visualRoot,-.3*strike,0,0);break;
    case'MonsterSmash':poseJoint(data.body,.4*wind-.52*strike,0,0);poseJoint(data.arms[0],-1.62*(wind+strike),0,-.5*wind);poseJoint(data.arms[1],-1.62*(wind+strike),0,.5*wind);poseJoint(data.forearms[0],0,0,.72*wind);poseJoint(data.forearms[1],0,0,-.72*wind);shiftJoint(data.visualRoot,0,-.38*strike,0);break;
    case'MonsterThrow':poseJoint(data.body,0,.34*wind-.46*strike,0);poseJoint(data.arms[1],.58*wind-1.48*strike,-.2*strike,.68*wind);poseJoint(data.forearms[1],0,0,-1.12*wind+.18*strike);poseJoint(data.arms[0],-.42*pulse,0,-.25*pulse);break;
    case'MonsterTailSweep':poseJoint(data.body,0,-.5*strike,.12*wind);poseJoint(data.arms[0],-.35*pulse,0,-.5*pulse);poseJoint(data.arms[1],-.35*pulse,0,.5*pulse);data.tailSegments.forEach((segment,index)=>poseJoint(segment,0,-strike*(index===0?2.65:.2),0));poseJoint(data.visualRoot,0,-.32*strike,-.08*pulse);break;
    case'MonsterCharge':{const chargeStride=Math.sin(now*.024)*hold;poseJoint(data.body,.34*hold,0,0);poseJoint(data.head,.42*hold,0,0);poseJoint(data.arms[0],-.72*hold,0,-.35*hold);poseJoint(data.arms[1],-.72*hold,0,.35*hold);poseJoint(data.legs[0],0,0,chargeStride*.35);poseJoint(data.legs[1],0,0,-chargeStride*.35);break;}
    case'MonsterHurt':poseJoint(data.visualRoot,-.32*pulse,0,-.27*pulse);poseJoint(data.head,-.24*pulse,-.18*pulse,0);poseJoint(data.arms[0],.4*pulse,0,-.62*pulse);poseJoint(data.arms[1],.4*pulse,0,.62*pulse);shiftJoint(data.visualRoot,.18*pulse,0,0);break;
    case'MonsterStunned':poseJoint(data.body,.34*pulse,0,.2*Math.sin(p*Math.PI*4));poseJoint(data.head,.22*pulse,.3*Math.sin(p*Math.PI*4),0);poseJoint(data.arms[0],.18*pulse,0,-.72*pulse);poseJoint(data.arms[1],.18*pulse,0,.72*pulse);poseJoint(data.legs[0],-.34*pulse,0,-.16*pulse);poseJoint(data.legs[1],-.34*pulse,0,.16*pulse);shiftJoint(data.visualRoot,0,-.48*pulse,0);break;
    case'MonsterRoar':poseJoint(data.body,-.18*hold,0,0);poseJoint(data.head,-.32*hold,0,0);poseJoint(data.jaw,.42*hold,0,0);poseJoint(data.arms[0],-.5*hold,0,-.6*hold);poseJoint(data.arms[1],-.5*hold,0,.6*hold);break;
    case'MonsterDefeat':poseJoint(data.body,.52*hold,0,.18*hold);poseJoint(data.head,.46*hold,0,-.12*hold);poseJoint(data.arms[0],.35*hold,0,-.72*hold);poseJoint(data.arms[1],.35*hold,0,.72*hold);poseJoint(data.legs[0],-.48*hold,0,-.2*hold);poseJoint(data.legs[1],-.48*hold,0,.2*hold);shiftJoint(data.visualRoot,0,-.72*hold,0);break;
  }
  if(action&&p>=1)characterActions[role]=null;
}

const skyMaterial=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{topColor:{value:new THREE.Color(0x071524)},horizonColor:{value:new THREE.Color(0x46758a)},sunColor:{value:new THREE.Color(0xffc878)}},vertexShader:`varying vec3 vWorld;void main(){vec4 world=modelMatrix*vec4(position,1.0);vWorld=normalize(world.xyz);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`varying vec3 vWorld;uniform vec3 topColor;uniform vec3 horizonColor;uniform vec3 sunColor;void main(){float h=smoothstep(-.08,.72,vWorld.y);vec3 col=mix(horizonColor,topColor,h);float sun=pow(max(dot(vWorld,normalize(vec3(-.42,.34,.84))),0.0),180.0);float haze=pow(1.0-max(vWorld.y,0.0),4.0);col+=sunColor*sun*2.2+sunColor*haze*.08;gl_FragColor=vec4(col,1.0);}`});
const skyDome=new THREE.Mesh(new THREE.SphereGeometry(170,32,18),skyMaterial);scene.add(skyDome);
skyDome.renderOrder=-2;
const cityBackdropTexture=new THREE.TextureLoader().load('./assets/industrial-city-background.png');cityBackdropTexture.colorSpace=THREE.SRGBColorSpace;cityBackdropTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const cityBackdrop=new THREE.Mesh(new THREE.PlaneGeometry(96,54),new THREE.MeshBasicMaterial({map:cityBackdropTexture,toneMapped:false,fog:false}));cityBackdrop.position.set(7,18,-38);cityBackdrop.renderOrder=-1;cityBackdrop.frustumCulled=false;scene.add(cityBackdrop);
function makeShadowTexture(){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d'),gradient=ctx.createRadialGradient(64,64,4,64,64,60);gradient.addColorStop(0,'rgba(0,0,0,.72)');gradient.addColorStop(.45,'rgba(0,0,0,.38)');gradient.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;return texture;}
const contactShadowMaterial=new THREE.MeshBasicMaterial({map:makeShadowTexture(),transparent:true,opacity:.62,depthWrite:false,toneMapped:false});
function makeContactShadow(scale){const shadow=new THREE.Mesh(new THREE.PlaneGeometry(scale,scale*.52),contactShadowMaterial.clone());shadow.rotation.x=-Math.PI/2;shadow.position.y=.045;scene.add(shadow);return shadow;}
const guardianShadow=makeContactShadow(5.8),monsterShadow=makeContactShadow(7.2);

const ground=mesh(new THREE.CircleGeometry(85,64),physMat(0x24362f,.9,.02),[0,-.14,0],scene,[-Math.PI/2,0,0]);
mesh(new THREE.BoxGeometry(110,.12,15),physMat(0x252d32,.58,.12),[0,-.02,0],scene);
mesh(new THREE.BoxGeometry(110,.07,.18),mat(0xf1d878,.75,0),[0,.06,-3.8],scene);
mesh(new THREE.BoxGeometry(110,.07,.18),mat(0xf1d878,.75,0),[0,.06,3.8],scene);
for(let x=-45;x<=45;x+=9)mesh(new THREE.BoxGeometry(4.6,.08,.16),mat(0xd5c77b,.78,0),[x,.07,0],scene);
for(let x=-39;x<=39;x+=13){const drain=mesh(new THREE.CylinderGeometry(.52,.52,.045,20),physMat(0x151b1d,.7,.65),[x,.075,2.25],scene,[-Math.PI/2,0,0]);drain.castShadow=false;}
const grid=new THREE.GridHelper(120,60,0x476474,0x35505b);grid.position.y=.065;grid.material.opacity=.065;grid.material.transparent=true;scene.add(grid);
const rubbleGeo=new THREE.DodecahedronGeometry(.18,0),rubbleMat=mat(0x354149,.9,.03),rubble=new THREE.InstancedMesh(rubbleGeo,rubbleMat,70),rubbleMatrix=new THREE.Matrix4();for(let i=0;i<70;i++){const x=THREE.MathUtils.randFloatSpread(76),z=(Math.random()<.5?-1:1)*THREE.MathUtils.randFloat(5.2,9.5),s=THREE.MathUtils.randFloat(.5,2.2);rubbleMatrix.compose(new THREE.Vector3(x,.13,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random()*3,Math.random()*3,Math.random()*3)),new THREE.Vector3(s,s*.7,s));rubble.setMatrixAt(i,rubbleMatrix);}rubble.castShadow=true;rubble.receiveShadow=true;scene.add(rubble);
const dustCount=110,dustPositions=new Float32Array(dustCount*3);for(let i=0;i<dustCount;i++){dustPositions[i*3]=THREE.MathUtils.randFloatSpread(80);dustPositions[i*3+1]=THREE.MathUtils.randFloat(.4,16);dustPositions[i*3+2]=THREE.MathUtils.randFloat(-8,18);}const dustGeo=new THREE.BufferGeometry();dustGeo.setAttribute('position',new THREE.BufferAttribute(dustPositions,3));const atmosphereDust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xb8dbe0,size:.055,transparent:true,opacity:.28,depthWrite:false}));scene.add(atmosphereDust);
const cityBuildings=[],cityWindows=[],streetLamps=[],cityFires=[];
for(let i=0;i<34;i++){
  const h=THREE.MathUtils.randFloat(3,17), w=THREE.MathUtils.randFloat(2.2,5);
  const buildingColor=[0x87929a,0x9aa2a6,0x71818b][i%3];
  const b=mesh(new THREE.BoxGeometry(w,h,w),mat(buildingColor,.88,.03),[THREE.MathUtils.randFloatSpread(64),h/2,THREE.MathUtils.randFloat(-26,-10)],scene);
  b.castShadow=false;cityBuildings.push(b);const windows=mesh(new THREE.PlaneGeometry(w*.65,h*.7),mat(0xb9ddeb,.72,0,0x72a9ba,.28),[0,0,w/2+.01],b);windows.castShadow=false;cityWindows.push(windows);
  if(i%3===0){const roof=mesh(new THREE.BoxGeometry(w*.42,.45,w*.42),mat(0x4a555c,.82,.12),[0,h/2+.22,0],b);roof.castShadow=false;}if(i%5===0)mesh(new THREE.CylinderGeometry(.04,.04,2.4,5),dark,[0,h/2+1.2,0],b);
}
cityBuildings.forEach(building=>{building.visible=false;});
const lampGlow=mat(0xffe3a1,.25,.08,0xffbc52,2.8),poleMat=mat(0x303b43,.55,.5);
for(let i=0;i<12;i++){const x=-28+i*5.1,side=i%2?1:-1,pole=mesh(new THREE.CylinderGeometry(.07,.1,3.4,7),poleMat,[x,1.7,side*5.5],scene);pole.castShadow=false;const bulb=mesh(new THREE.SphereGeometry(.18,8,6),lampGlow,[x,3.42,side*5.5],scene);bulb.castShadow=false;streetLamps.push(bulb);}
const carColors=[0xb83d35,0x315f91,0xd5a72c,0xd8dee0];for(let i=0;i<9;i++){const car=new THREE.Group();car.position.set(-25+i*6.3,.34,(i%2?1:-1)*2.25);scene.add(car);mesh(new THREE.BoxGeometry(2.1,.55,1.05),mat(carColors[i%4],.58,.16),[0,0,0],car);mesh(new THREE.BoxGeometry(1.15,.42,.9),mat(0x273744,.28,.32),[.05,.42,0],car);}
for(let i=0;i<6;i++){const fire=new THREE.Group();fire.position.set(-24+i*9.5,.05,-7.2-(i%2)*1.3);scene.add(fire);const flame=mesh(new THREE.ConeGeometry(.34,.95,7),mat(0xff8b24,.25,.02,0xff3d09,4),[0,.5,0],fire);const smoke=mesh(new THREE.SphereGeometry(.42,7,5),new THREE.MeshBasicMaterial({color:0x3e4b52,transparent:true,opacity:.28,depthWrite:false}),[0,1.45,0],fire);fire.userData={flame,smoke,phase:i};cityFires.push(fire);}
function updateCityTheme(level){cityBuildings.forEach((b,i)=>b.material.color.setHex(level.buildings[i%level.buildings.length]));cityWindows.forEach((w,i)=>{w.material.emissive.setHex(level.isBoss&&i%2?0x1c0808:level.core);w.material.emissiveIntensity=level.isBoss&&i%2?0:.28+(level.stage%4)*.1;});streetLamps.forEach(l=>{l.material.emissive.setHex(level.isBoss?0xff3218:0xffbc52);});cityFires.forEach((fire,i)=>fire.visible=level.isBoss||i<2+(level.stage%3));ground.material.color.setHex(level.isBoss?0x2c2024:0x24362f);skyMaterial.uniforms.topColor.value.setHex(level.isBoss?0x16050e:level.sky);skyMaterial.uniforms.horizonColor.value.setHex(level.isBoss?0x6b1820:level.horizon);skyMaterial.uniforms.sunColor.value.setHex(level.isBoss?0xff3f1c:level.sun);}
function animateCity(now){cityFires.forEach((fire)=>{if(!fire.visible)return;const pulse=1+Math.sin(now*.012+fire.userData.phase)*.18;fire.userData.flame.scale.set(pulse,.88+pulse*.16,pulse);fire.userData.smoke.position.y=1.45+(now*.00016+fire.userData.phase*.21)%1.1;fire.userData.smoke.material.opacity=.3-(fire.userData.smoke.position.y-1.45)*.16;});}

// 方案 3 的核心舞台：怪兽被击飞后会依次撞上车辆、水塔、高架和楼群。
const chainProps=[];
function createChainProp(kind,x,z){
  const group=new THREE.Group();group.name=`连锁设施-${kind}`;group.position.set(x,0,z);scene.add(group);
  if(kind==='车辆'){
    mesh(new THREE.BoxGeometry(2.35,.7,1.15),physMat(0xe2a22a,.4,.35),[0,.48,0],group);
    mesh(new THREE.BoxGeometry(1.2,.48,1),physMat(0x263d4f,.18,.5),[-.12,.92,0],group);
  }else if(kind==='水塔'){
    const steel=physMat(0x75828a,.55,.62);
    for(const sx of [-1,1])for(const sz of [-1,1])mesh(new THREE.CylinderGeometry(.09,.13,5.2,7),steel,[sx*.72,2.6,sz*.72],group,[0,0,sx*.07]);
    mesh(new THREE.CylinderGeometry(1.55,1.35,2.7,16),physMat(0x87939a,.6,.58),[0,5.8,0],group);
    mesh(new THREE.ConeGeometry(1.55,.65,16),physMat(0x606c73,.5,.65),[0,7.47,0],group);
  }else if(kind==='高架'){
    mesh(new THREE.BoxGeometry(7.5,.7,2.3),physMat(0x606b72,.82,.12),[0,5.1,0],group);
    for(const sx of [-2.5,0,2.5])mesh(new THREE.BoxGeometry(.62,5.1,1.25),physMat(0x747b7c,.9,.05),[sx,2.55,0],group);
  }else{
    const tower=mesh(new THREE.BoxGeometry(5.6,14,5),physMat(0x4f5b63,.82,.18),[0,7,0],group);
    mesh(new THREE.PlaneGeometry(4.2,11.5),physMat(0xa9cfdd,.32,.32,0x2d6678,.55),[0,7,2.51],group);
    tower.castShadow=false;
  }
  group.userData={kind,hit:false,baseX:x,baseY:0};chainProps.push(group);return group;
}
createChainProp('车辆',9.2,-.8);createChainProp('水塔',11.5,-2.1);createChainProp('高架',14.4,-1.6);createChainProp('建筑',17.4,-3.2);
const destruction=createCityDestructionSystem({scene,buildings:[...cityBuildings,...chainProps],seed:0x20260815,quality:devicePixelRatio>2?.72:1});

const districtThemes=[
  {title:'曙光工业城',sky:0x5e879f,horizon:0xb4c8ce,sun:0xffd58b,skin:0x26352d,core:0xff672d,buildings:[0x59666e,0x69757b,0x46545d]},
  {title:'潮汐港区',sky:0x071d27,horizon:0x376e73,sun:0x9cecff,skin:0x263b49,core:0x3be4ff,buildings:[0x334d53,0x45565a,0x4f4b43]},
  {title:'黄昏旧城',sky:0x160f28,horizon:0x75526b,sun:0xffa65c,skin:0x3b2c40,core:0xff9a38,buildings:[0x453b4d,0x584044,0x383746]},
  {title:'深夜防线',sky:0x030713,horizon:0x183751,sun:0x54cfff,skin:0x202b3b,core:0x32cfff,buildings:[0x202c38,0x29283a,0x1a2530]},
  {title:'灾变核心',sky:0x17040e,horizon:0x67202c,sun:0xff4a1f,skin:0x321d21,core:0xff2412,buildings:[0x30252b,0x3b242b,0x242229]}
];
const monsterNames=['砾咚','巴尔冈','塔鲁顿','赫尔佐','扎穆拉','卡斯莫'];
const affixPool=[
  {id:'frenzy',name:'狂暴',desc:'低血量后攻速提升'},
  {id:'mirror',name:'镜甲',desc:'光弹伤害降低，拳击破甲'},
  {id:'drain',name:'吸能',desc:'命中额外削减光能'},
  {id:'regen',name:'再生',desc:'脱离受击后持续恢复'},
  {id:'heavy',name:'震地',desc:'每三次攻击发动重击'}
];
const BOSS_INTERVAL=3;
const levels=[];
function buildLevel(index){
  const stage=index+1,isBoss=stage%BOSS_INTERVAL===0,theme=districtThemes[(stage-1)%districtThemes.length],cycle=Math.floor((stage-1)/BOSS_INTERVAL),healthScale=1+.05*Math.min(stage-1,20)+.015*Math.max(stage-21,0),damageScale=1+.065*(stage-1),speedScale=Math.min(1.3,1+.012*(stage-1)),attackScale=Math.max(.58,1-.018*(stage-1));
  const affixCount=stage<3?0:Math.min(3,1+Math.floor((stage-3)/9)),affixes=[];for(let i=0;i<affixCount;i++){const candidate=affixPool[(stage*3+i*2)%affixPool.length];if(!affixes.some(a=>a.id===candidate.id))affixes.push(candidate);}
  if(isBoss&&!affixes.some(a=>a.id==='heavy'))affixes.push(affixPool[4]);
  const baseHp=isBoss?280+cycle*90:95;return{stage,isBoss,title:isBoss?`第 ${cycle+1} 次巨兽灾变`:theme.title,code:isBoss?'BOSS WARNING':`WAVE ${String(stage).padStart(2,'0')}`,name:`${isBoss?'灾厄王':'异变兽'} ${monsterNames[(stage-1)%monsterNames.length]}${isBoss?' Ω':''}`,objective:isBoss?'击破灾厄核心，半血后迎战暴走形态':affixes.length?`本关异变：${affixes.map(a=>a.name).join(' · ')}`:'清除入侵巨兽，守住城区',maxHp:Math.round(baseHp*healthScale),armor:Math.round((isBoss?42:stage%2===0?18:0)*(1+stage*.035)),speed:(isBoss?1.42:1.16)*speedScale,damage:[(isBoss?13:8)*damageScale,(isBoss?20:13)*damageScale],cooldown:[(isBoss ? .78 : 1.18)*attackScale,(isBoss?1.2:1.92)*attackScale],scale:isBoss?1.28+Math.min(.18,cycle*.025):1+Math.min(.18,index*.008),skin:theme.skin,core:theme.core,sky:theme.sky,horizon:theme.horizon,sun:theme.sun,buildings:theme.buildings,trait:affixes.length?affixes.map(a=>a.name).join(' · '):'标准异变体',affixes};
}
function getLevel(index){if(!levels[index])levels[index]=buildLevel(index);return levels[index];}
levels.push(buildLevel(0));
let running=false,gameOver=false,playerHp=100,enemyHp=100,energy=100,score=0,combo=0,maxCombo=0,lastHit=0,playerBlocking=false;
let currentLevel=0,stageArmor=0,bossEnraged=false,enemyAttackCount=0,levelScoreStart=0,lastBattleWon=false;
let cityChain=0,cityMultiplier=1,districtIntegrity=100,chainWindow=0;
const chainEventLog=[];
let enemyLastDamaged=0,mirrorBrokenUntil=0;
let monsterStunned=0,stunSource='',monsterKnockback=0,tornadoCooldown=0,spiralCooldown=0,dartCooldown=0,poopCooldown=0,rockCooldown=3.2,guardCooldown=4.8,monsterGuard=0,monsterBroken=0,lastPairAngle=null,circleAccum=0,circleWindowStart=0,lastCircleSample=0,lastTornadoGesture=0,lastDartGesture=0,lastSpiralGesture=0,lastPoopGesture=0;
const playerPower={maxHp:100,melee:1,projectile:1,beam:1,block:1,energyRegen:1,cooldown:1};
const keys={};let attackCooldown=0, enemyCooldown=1.4, beam=null, shake=0, cameraFovKick=0,attackChain=0, lastPunchAt=0, hitStop=0;
const activeVfx=[];
const combatProjectiles=[];let enemyAction=null,playerActionVisual=null;
const desiredMonsterScale=new THREE.Vector3();
let audioCtx=null,masterGain=null,musicGain=null,sfxGain=null,musicTimer=null,musicStep=0,audioEnabled=true,noiseBuffer=null;

function renderCityChain(){
  $('#chainCount').textContent=cityChain;$('#chainMultiplier').textContent=cityMultiplier.toFixed(1);$('#districtIntegrity').textContent=Math.max(0,Math.round(districtIntegrity));
  $('#chainEvents').innerHTML=chainEventLog.slice(0,4).map(item=>`<li>${item.label}<span>+${item.points}</span></li>`).join('');
  $('#chainPanel').classList.toggle('hot',cityChain>0);
}
function resetCityChain(full=true){cityChain=0;cityMultiplier=1;chainWindow=0;chainEventLog.length=0;if(full)districtIntegrity=100;renderCityChain();}
function registerCityChain(prop){
  if(prop.userData.hit)return;prop.userData.hit=true;cityChain+=1;cityMultiplier=Math.min(4.6,1+cityChain*.48);chainWindow=2.6;
  const base={车辆:80,水塔:140,高架:220,建筑:180}[prop.userData.kind]||100,points=Math.round(base*cityMultiplier*(1+currentLevel*.08));
  districtIntegrity-=({车辆:2,水塔:7,高架:10,建筑:12}[prop.userData.kind]||4);score+=points;chainEventLog.unshift({label:`撞毁${prop.userData.kind}`,points});
  const hitPoint=new THREE.Vector3(prop.position.x,Math.min(6,monster.position.y+3),prop.position.z),move=resolveCombatMove('launchFinisher',{power:Math.min(1,.55+cityChain*.1),statMultiplier:playerPower.melee});
  destruction.impact({position:hitPoint,power:move.destructionPower+cityChain*.12,radius:move.destruction.radius,debris:move.destruction.debris,direction:{x:1,y:.42,z:-.08},damageType:`city-chain-${prop.userData.kind}`});
  impact(hitPoint,prop.userData.kind==='水塔'?0x8eeeff:0xffb34e,1.4+cityChain*.16);playSfx(prop.userData.kind==='水塔'?'projectile':'rock',1.15+cityChain*.08);shake=Math.max(shake,.8+cityChain*.16);cameraFovKick=Math.max(cameraFovKick,.7);
  prop.rotation.z+=(prop.userData.kind==='建筑'?-.08:-.22);prop.position.y-=prop.userData.kind==='车辆'?.18:.08;
  renderCityChain();toast(`${cityChain} 段城市连锁 · 撞毁${prop.userData.kind} +${points}`,'hit');
}
function updateCityChain(dt){
  if(chainWindow>0){chainWindow=Math.max(0,chainWindow-dt);if(chainWindow===0&&monsterKnockback<=0){cityChain=0;cityMultiplier=1;chainEventLog.length=0;renderCityChain();}}
  if(monsterKnockback>0)for(const prop of chainProps)if(!prop.userData.hit&&monster.position.x>=prop.position.x-1.2)registerCityChain(prop);
}
function triggerCityLaunch(){
  const launchStage=currentLevel;chainProps.slice(0,4).forEach((prop,index)=>setTimeout(()=>{if(running&&!gameOver&&currentLevel===launchStage&&monsterKnockback>0)registerCityChain(prop);},180+index*230));
}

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
  if(name==='dart'){makeTone(880,210,.2,'sawtooth',.06*p);makeTone(1320,460,.15,'triangle',.04*p);}
  if(name==='spiral'){makeTone(110,980,.55,'sawtooth',.085*p);makeNoise(.42,.065*p,1150);makeTone(720,92,.46,'triangle',.055*p);}
  if(name==='warning'){makeTone(74,42,.38,'square',.085*p);makeTone(148,76,.28,'sawtooth',.045*p);}
  if(name==='rock'){makeTone(82,36,.24,'square',.1*p);makeNoise(.25,.1*p,320);}
  if(name==='poop'){makeTone(118,54,.42,'sawtooth',.075*p);makeTone(72,39,.58,'triangle',.065*p);makeNoise(.46,.06*p,180);}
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
function toggleAudio(){ensureAudio();audioEnabled=!audioEnabled;masterGain.gain.setTargetAtTime(audioEnabled ? .82 : 0,audioCtx.currentTime,.03);$('#soundButton').classList.toggle('muted',!audioEnabled);$('#soundButton').textContent=audioEnabled?'音乐开启':'音乐关闭';}

function updateHud(){
  $('#playerHp').style.width=`${THREE.MathUtils.clamp(playerHp/playerPower.maxHp*100,0,100)}%`;$('#playerHpText').textContent=Math.ceil(Math.max(0,playerHp));
  const maxEnemyHp=levels[currentLevel].maxHp;$('#enemyHp').style.width=`${THREE.MathUtils.clamp(enemyHp/maxEnemyHp*100,0,100)}%`;$('#enemyHpText').textContent=Math.ceil(Math.max(0,enemyHp));
  $('#energy').style.width=`${energy}%`;$('#energyText').textContent=`${Math.floor(energy)}%`;
  updateEnemyTrait();
}
function updateEnemyTrait(){const trait=$('#enemyTrait');if(monsterStunned>0){trait.textContent=stunSource==='poop'?`臭气眩晕 ${monsterStunned.toFixed(1)} 秒 · 马上挥拳击飞`:`龙卷眩晕 ${monsterStunned.toFixed(1)} 秒 · 快出拳`;trait.className='enemy-trait stunned';}else if(monsterBroken>0){trait.textContent=`破防虚弱 ${monsterBroken.toFixed(1)} 秒 · 伤害提升`;trait.className='enemy-trait stunned';}else if(monsterGuard>0){trait.textContent=`熔岩防御架势 ${monsterGuard.toFixed(1)} 秒 · 用螺旋斩破防`;trait.className='enemy-trait armored';}else if(stageArmor>0){trait.textContent=`光壳装甲 ${Math.ceil(stageArmor)}`;trait.className='enemy-trait armored';}else if(bossEnraged){trait.textContent='熔核暴走 · 连续重击';trait.className='enemy-trait enraged';}else{trait.textContent=levels[currentLevel].trait;trait.className='enemy-trait';}}
function updateStageProgress(){const stage=currentLevel+1,bossDistance=BOSS_INTERVAL-(stage%BOSS_INTERVAL);$('#clearedCount').textContent=currentLevel;$('#waveNumber').textContent=stage;$('#bossCountdown').textContent=stage%BOSS_INTERVAL===0?'BOSS 来袭':`距 BOSS ${bossDistance} 关`;$('#bossCountdown').classList.toggle('imminent',stage%BOSS_INTERVAL===0||bossDistance===1);}
function showLevelBanner(){const banner=$('#levelBanner'),level=levels[currentLevel];$('#levelCode').textContent=level.code;$('#levelTitle').textContent=level.title;$('#levelObjective').textContent=level.objective;banner.classList.remove('show');void banner.offsetWidth;banner.classList.add('show');}
let guideTimer;
function highlightGuide(action,hold=false){
  const map={tornado:'#guideTornado',spiral:'#guideSpiral',dart:'#guideDart',poop:'#guidePoop',blast:'#guideBlast',rush:'#guideRush',block:'#guideBlock',punch:'#guidePunch',beam:'#guideBeam',Open_Palm:'#guideBlock',Closed_Fist:'#guidePunch',Victory:'#guideBeam'};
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
function beginPlayerVisual(type,duration=.65,power=1){playerActionVisual={type,elapsed:0,duration,power};}
function updatePlayerVisual(dt){
  if(!playerActionVisual)return;playerActionVisual.elapsed+=dt;if(playerActionVisual.elapsed>=playerActionVisual.duration)playerActionVisual=null;
}
function spiralSlashVfx(power=1){
  const group=new THREE.Group();group.position.set(guardian.position.x+.8,5.4,1.4);
  for(let i=0;i<4;i++){const blade=new THREE.Mesh(new THREE.TorusGeometry(1.8+i*.48,.14-i*.015,7,42,Math.PI*1.58),i%2?vfxCyan.clone():vfxBlue.clone());blade.rotation.set(.3+i*.2,.15,i*Math.PI*.48);group.add(blade);}
  addVfx(group,.82,(item,progress,dt)=>{item.object.position.x+=dt*(5.6+power*2.2);item.object.rotation.x+=dt*7;item.object.rotation.z-=dt*13;const pulse=1+Math.sin(progress*Math.PI)*.5;item.object.scale.setScalar(pulse);item.object.children.forEach(child=>child.material.opacity=Math.sin(progress*Math.PI)*.95);});
}
function summonStinkCloud(position,power=1){
  const group=new THREE.Group();group.position.copy(position);group.position.y=1.1;
  const brown=new THREE.MeshBasicMaterial({color:0x6f3d19,transparent:true,opacity:.95,blending:THREE.NormalBlending,depthWrite:false}),green=new THREE.MeshBasicMaterial({color:0x8eff48,transparent:true,opacity:.62,blending:THREE.AdditiveBlending,depthWrite:false});
  for(let i=0;i<16;i++){const puff=new THREE.Mesh(new THREE.SphereGeometry(.45+Math.random()*.55,9,7),i%3?green.clone():brown.clone());const angle=i/16*Math.PI*2,radius=.4+(i%5)*.45;puff.position.set(Math.cos(angle)*radius,(i%6)*.55,Math.sin(angle)*radius);puff.userData={angle,radius,speed:1.4+Math.random()*2.2};group.add(puff);}
  for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.2+i*.55,.1,7,30),green.clone());ring.rotation.x=Math.PI/2;ring.position.y=1+i*1.15;group.add(ring);}
  addVfx(group,3.8,(item,progress,dt)=>{item.object.rotation.y+=dt*(2.5+power);item.object.children.forEach((child,index)=>{if(child.userData.speed){child.userData.angle+=dt*child.userData.speed;child.position.x=Math.cos(child.userData.angle)*child.userData.radius;child.position.z=Math.sin(child.userData.angle)*child.userData.radius;child.position.y+=dt*.28;}child.material.opacity=Math.min(.78,Math.min(progress*5,(1-progress)*2.2))*(index%3?.82:1);});});
}
function disposeObject(object){scene.remove(object);object.traverse?.(child=>{child.geometry?.dispose?.();child.material?.dispose?.();});}
function clearCombatProjectiles(){combatProjectiles.splice(0).forEach(item=>disposeObject(item.object));enemyAction=null;}
function spawnDart(power=.6,sourceY=.46){
  const group=new THREE.Group(),material=vfxCyan.clone(),hot=vfxBlue.clone();material.color.setHex(0xfff4aa);hot.color.setHex(0xff8d2e);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.62,.13,6,24),material);ring.scale.y=.55;group.add(ring);
  for(let i=0;i<3;i++){const blade=new THREE.Mesh(new THREE.ConeGeometry(.22,.72,3),i%2?hot:material.clone());blade.position.set(Math.cos(i*Math.PI*2/3)*.74,Math.sin(i*Math.PI*2/3)*.42,0);blade.rotation.z=i*Math.PI*2/3-Math.PI/2;group.add(blade);}
  group.position.set(guardian.position.x+1.5,4.8+(1-sourceY)*3,1.5);scene.add(group);combatProjectiles.push({kind:'dart',object:group,velocity:new THREE.Vector3(18+power*5,0,0),radius:.72,damage:Math.round((9+power*7)*playerPower.projectile),ttl:1.7,dead:false});
  triggerSilhouetteAttack(.5+power*.4,sourceY);playSfx('dart',.7+power);highlightGuide('dart');toast('飞镖斩！优先锁定投石','hit');
}
function spawnRock(heavy=false,offsetY=0){
  const radius=heavy?1.15:.72,material=mat(heavy?0x7a3217:0x3a332f,.95,.02,heavy?0xff4a12:0x2c0d05,heavy?1.8:.3),rock=new THREE.Mesh(new THREE.DodecahedronGeometry(radius,1),material);
  rock.position.set(monster.position.x-1.7,7.4+offsetY,1.2);scene.add(rock);const target=new THREE.Vector3(guardian.position.x+.3,4.7+offsetY*.2,1.2),travel=heavy?1.35:1.08,velocity=target.clone().sub(rock.position).divideScalar(travel);velocity.y+=6.5*travel;
  combatProjectiles.push({kind:'rock',object:rock,velocity,radius,damage:(heavy?1.45:1)*THREE.MathUtils.randFloat(levels[currentLevel].damage[0],levels[currentLevel].damage[1]),hp:heavy?90:40,heavy,ttl:2.5,dead:false});playSfx('rock',heavy?1.3:1);
}
function damagePlayer(amount,label='受到攻击'){
  const level=levels[currentLevel];let attackLabel=label;if(playerBlocking){amount*=Math.max(.08,.24/playerPower.block);attackLabel=`格挡成功 · ${label}`;energy=Math.min(100,energy+6);playSfx('block');}else{combo=0;if(level.affixes.some(a=>a.id==='drain')){energy=Math.max(0,energy-15);attackLabel+=' · 光能流失';}playSfx('hurt');}
  playerHp-=amount;guardian.rotation.z=-.26;guardian.position.x-=.35;if(!playerBlocking)playRigged('player','Hurt',1.05);cameraFovKick=Math.max(cameraFovKick,.72);impact(new THREE.Vector3(guardian.position.x,5,1),0xff4a22,1.4);toast(attackLabel,playerBlocking?'':'danger');shake=1.1;if(playerHp<=0)finish(false);updateHud();
}
function updateCombatProjectiles(dt){
  combatProjectiles.forEach(item=>{if(item.dead)return;item.ttl-=dt;item.object.position.addScaledVector(item.velocity,dt);item.object.rotation.x+=dt*9;item.object.rotation.z+=(item.kind==='dart'?22:7)*dt;if(item.kind==='rock')item.velocity.y-=13*dt;if(item.ttl<=0||item.object.position.y<-.4)item.dead=true;});
  const darts=combatProjectiles.filter(item=>item.kind==='dart'&&!item.dead),rocks=combatProjectiles.filter(item=>item.kind==='rock'&&!item.dead);
  for(const dart of darts){let intercepted=false;for(const rock of rocks){if(rock.dead)continue;if(dart.object.position.distanceToSquared(rock.object.position)<Math.pow(dart.radius+rock.radius,2)){rock.hp-=60;dart.dead=true;intercepted=true;impact(rock.object.position,0xffe07b,rock.heavy?1.5:1);if(rock.hp<=0){rock.dead=true;energy=Math.min(100,energy+(rock.object.position.x-guardian.position.x<3?8:5));score+=80*(currentLevel+1);combo++;showCombo();toast(rock.heavy?'重石受创 · 再来一发！':'飞镖拦截成功！','hit');}else toast('重石裂开 · 还差一击','hit');break;}}if(!intercepted&&dart.object.position.distanceToSquared(new THREE.Vector3(monster.position.x,6,1.2))<Math.pow(dart.radius+2,2)){dart.dead=true;damageEnemy(dart.damage,'dart',{knockback:.08,hitStop:.025});impact(dart.object.position,0xffe58a,.9);playSfx('hit',.8);}}
  for(const rock of rocks){if(!rock.dead&&rock.object.position.distanceToSquared(new THREE.Vector3(guardian.position.x,4.8,1.2))<Math.pow(rock.radius+1.35,2)){rock.dead=true;damagePlayer(rock.damage,rock.heavy?'重岩轰击':'投石命中');}}
  for(let i=combatProjectiles.length-1;i>=0;i--)if(combatProjectiles[i].dead){disposeObject(combatProjectiles[i].object);combatProjectiles.splice(i,1);}
}
function warningVfx(type){
  const guarding=type==='guard',wide=type==='smash'||type==='tail'||type==='charge',inner=wide?1.8:guarding?1.7:1.05,outer=wide?2.35:guarding?2.05:1.38,color=guarding?0x55dcff:type==='rock'?0xffb52d:type==='tail'?0xff7a21:0xff321e;
  const warning=new THREE.Mesh(new THREE.RingGeometry(inner,outer,32),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false}));warning.rotation.x=guarding?0:-Math.PI/2;warning.position.set(type==='rock'||guarding||type==='tail'?monster.position.x:guardian.position.x,guarding?5.7:.12,guarding?1.8:0);const baseX=type==='tail'?1.8:type==='charge'?2.4:1,baseZ=type==='tail'?.78:type==='charge'?.72:1;addVfx(warning,guarding?1.15:type==='rock'?1.05:wide?.9:.68,(item,progress)=>{const scale=.65+progress*1.1;item.object.scale.set(baseX*scale,scale,baseZ*scale);item.object.material.opacity=(1-progress)*(.5+Math.sin(progress*Math.PI*8)*.45);});
}
function beginEnemyAttack(preferred=''){
  if(enemyAction||monsterStunned>0||monsterKnockback>0)return;const level=levels[currentLevel],distance=monster.position.x-guardian.position.x,stage=level.stage,canThrow=rockCooldown<=0&&combatProjectiles.filter(p=>p.kind==='rock').length<Math.min(7,stage<11?3:stage<26?5:7);enemyAttackCount++;
  const heavyMelee=level.affixes.some(a=>a.id==='heavy')&&enemyAttackCount%3===0,tailReady=distance<6.25&&enemyAttackCount%4===0,chargeReady=distance>6.8;
  const type=preferred||(canThrow&&(distance>6.1||enemyAttackCount%3===1)?'rock':chargeReady?'charge':tailReady?'tail':heavyMelee?'smash':'melee');
  const windup=type==='rock'?Math.max(.62,1.02-stage*.012):type==='smash'?.72:type==='tail'?.64:type==='charge'?.72:.46,animation=type==='rock'?'MonsterThrow':type==='smash'?'MonsterSmash':type==='tail'?'MonsterTailSweep':type==='charge'?'MonsterCharge':'MonsterPunch';
  playRigged('enemy',animation,type==='rock'?.75:type==='smash'?.9:type==='tail'?.92:type==='charge'?.88:1.05);enemyAction={type,elapsed:0,windup,recovery:type==='smash'?.42:type==='tail'?.38:type==='charge'?.32:.3,resolved:false,startX:monster.position.x,targetX:Math.max(guardian.position.x+4.45,monster.position.x-12)};enemyCooldown=THREE.MathUtils.randFloat(level.cooldown[0],level.cooldown[1])*(bossEnraged?.7:1);if(type==='rock')rockCooldown=Math.max(1.7,4.7*Math.pow(.965,stage-1));warningVfx(type);playSfx('warning',type==='smash'||type==='charge'?1.3:1);
  toast(type==='rock'?'危险 · 怪兽正在举岩投掷':type==='smash'?'危险 · 双拳震地蓄力':type==='tail'?'危险 · 锤尾横扫预警':type==='charge'?'危险 · 怪兽低头冲撞':'危险 · 怪兽重拳蓄力','danger');
}
function updateEnemyAction(dt){
  if(!enemyAction)return;if(monsterStunned>0||monsterKnockback>0){enemyAction=null;characterActions.enemy=null;return;}const action=enemyAction;action.elapsed+=dt;const p=Math.min(1,action.elapsed/action.windup),anticipation=Math.sin(p*Math.PI*.72);lava.emissiveIntensity=3.4+p*4;
  if(action.type==='charge'&&!action.resolved){const drive=THREE.MathUtils.smoothstep(p,.28,.94);monster.position.x=THREE.MathUtils.lerp(action.startX,action.targetX,drive);monster.position.y=-anticipation*.08;}
  if(action.elapsed>=action.windup&&!action.resolved){
    action.resolved=true;action.elapsed=action.windup;if(action.type==='rock'){const level=levels[currentLevel],heavy=Math.random()<Math.min(.3,.025*Math.floor((level.stage-1)/5));spawnRock(heavy);if(level.stage>8&&Math.random()<Math.min(.75,(level.stage-8)/18))setTimeout(()=>{if(running&&!gameOver)spawnRock(false,.8);},180);}
    else{const level=levels[currentLevel],distance=monster.position.x-guardian.position.x,multiplier=action.type==='smash'?1.35:action.type==='tail'?1.18:action.type==='charge'?1.22:1,amount=THREE.MathUtils.randFloat(level.damage[0],level.damage[1])*(bossEnraged?1.28:1)*multiplier,range=action.type==='tail'?6.6:action.type==='charge'?6.2:6.15,label=action.type==='smash'?'装甲震地 · 重创':action.type==='tail'?'锤尾横扫':action.type==='charge'?'岩角冲撞':bossEnraged?'熔核连击':'巨兽重拳';if(distance<=range){monster.position.x-=action.type==='charge'?.18:.36;damagePlayer(level.isBoss?Math.min(amount,playerPower.maxHp*.45):amount,label);}else toast(`${label}落空`);}
  }
  if(action.resolved&&action.elapsed>=action.windup+action.recovery){lava.emissiveIntensity=bossEnraged?6:3.4;monster.rotation.x=0;monster.position.y=0;enemyAction=null;}
}
function playerAttack(type='punch',motionPower=0,sourceY=.46){
  if(!running||gameOver||attackCooldown>0)return;
  const distance=monster.position.x-guardian.position.x;
  if(type==='block'){playerBlocking=true;attackCooldown=.45*playerPower.cooldown;playRigged('player','Block');guardian.userData.leftArm.rotation.z=1.28;guardian.userData.rightArm.rotation.z=.96;playSfx('block');toast('光盾展开');return;}
  if(type==='tornado'){
    if(tornadoCooldown>0){toast(`龙卷风冷却 ${Math.ceil(tornadoCooldown)} 秒`);return;}if(energy<22){toast('光能不足，无法召唤龙卷风');return;}energy-=22;tornadoCooldown=7;attackCooldown=.72;playRigged('player','Tornado');playRigged('enemy','MonsterStunned');monsterStunned=levels[currentLevel].isBoss?2.15:3.2;stunSource='tornado';enemyCooldown=Math.max(enemyCooldown,monsterStunned+.4);monster.position.x=Math.max(guardian.position.x+5.8,monster.position.x-12);beginPlayerVisual('tornado',.82,.7+motionPower);summonTornado(new THREE.Vector3(monster.position.x,0,monster.position.z),.7+motionPower);playSfx('tornado',1+motionPower*.5);toast('龙卷束缚 · 怪兽已卷到面前','hit');highlightGuide('tornado',true);updateHud();return;
  }
  if(type==='poop'){
    if(poopCooldown>0){toast(`拉粑粑冷却 ${Math.ceil(poopCooldown)} 秒`);return;}if(energy<28){toast('光能不足，拉粑粑需要 28% 光能');return;}
    const level=levels[currentLevel],isThirdMutation=level.stage===3,baseDamage=isThirdMutation?36:level.isBoss?25:31,damage=Math.round(baseDamage*playerPower.projectile);energy-=28;poopCooldown=8.5;attackCooldown=.86*playerPower.cooldown;playRigged('player','StinkSlam');monsterGuard=0;monsterStunned=isThirdMutation?6.2:level.isBoss?3.2:4.8;stunSource='poop';enemyAction=null;enemyCooldown=Math.max(enemyCooldown,monsterStunned+.45);monster.position.x=Math.max(guardian.position.x+5.9,monster.position.x-8);beginPlayerVisual('poop',1.05,.8+motionPower);summonStinkCloud(new THREE.Vector3(monster.position.x,0,monster.position.z),.8+motionPower*.3);damageEnemy(damage,'poop',{knockback:.12,hitStop:.075});playRigged('enemy','MonsterStunned');impact(new THREE.Vector3(monster.position.x-.8,5.5,1.3),0x9cff4f,1.35);playSfx('poop',1.2);highlightGuide('poop',true);toast(isThirdMutation?`拉粑粑 Lv.2 · 三级怪兽超长臭晕 ${damage} 伤害`:`拉粑粑 Lv.2 · 臭气冲击 ${damage} 伤害`,'hit');updateHud();return;
  }
  if(type==='spiral'){
    if(spiralCooldown>0){toast(`螺旋斩冷却 ${Math.ceil(spiralCooldown)} 秒`);return;}if(energy<35){toast('光能不足，螺旋斩需要 35% 光能');return;}
    energy-=35;spiralCooldown=4.8;attackCooldown=.92*playerPower.cooldown;playRigged('player','SpinSlash');beginPlayerVisual('spiral',.94,.75+motionPower);spiralSlashVfx(.75+motionPower*.4);playSfx('spiral',1.15);highlightGuide('spiral',true);
    if(distance<9.2){const base=Math.round((42+motionPower*12)*playerPower.melee),damage=levels[currentLevel].isBoss?Math.round(base*.58):base;monsterGuard=0;monsterBroken=levels[currentLevel].isBoss?1.45:2.5;stageArmor=Math.max(0,stageArmor-80);damageEnemy(damage,'spiral',{knockback:.38,hitStop:.09});impact(new THREE.Vector3(monster.position.x-1,6.1,1.4),0xd9f6ff,2);toast(`螺旋斩 · 破防 ${damage} 伤害`,'hit');}else toast('螺旋斩落空 · 距离太远');updateHud();return;
  }
  if(type==='dart'){
    if(dartCooldown>0){return;}if(energy<8){toast('光能不足，飞镖斩需要 8% 光能');return;}energy-=8;dartCooldown=.72;attackCooldown=.2*playerPower.cooldown;playRigged('player','DartSlash',1.15);beginPlayerVisual('dart',.46,motionPower);spawnDart(THREE.MathUtils.clamp(motionPower,.25,1),sourceY);updateHud();return;
  }
  if((type==='punch'||type==='rush')&&monsterStunned>0&&distance<8.2){
    const poopFinisher=stunSource==='poop',damage=Math.round(((poopFinisher?42:34)+motionPower*16)*playerPower.melee),hitPoint=new THREE.Vector3(monster.position.x-1,6.2,1.4);attackCooldown=.82*playerPower.cooldown;playRigged('player','HeavyPunch',.9);beginPlayerVisual('punch',.78,1.35);guardian.position.x+=.42;monsterStunned=0;stunSource='';monsterKnockback=1.2;triggerCityLaunch();punchArc(hitPoint);damageEnemy(damage,'melee');impact(hitPoint,poopFinisher?0xc9ff72:0xfff2b0,2.15);playSfx('launch',1.5);toast(`${poopFinisher?'臭晕终结拳':'龙卷终结拳'} · 击飞 ${damage} 伤害`,'hit');shake=1.35;updateHud();return;
  }
  if(type==='projectile'){
    const power=THREE.MathUtils.clamp(motionPower,.18,1),damage=Math.round((5+power*12)*playerPower.projectile);attackCooldown=(.2-power*.07)*playerPower.cooldown;attackChain=(attackChain%6)+1;
    const worldY=4.7+(1-sourceY)*3.2,start=new THREE.Vector3(guardian.position.x+1.4,worldY,1.4),end=new THREE.Vector3(monster.position.x-.8,5.7+power*.7,1.4);
    playRigged('player',attackChain%2?'PunchRight':'PunchLeft',1.25+power*.35);beginPlayerVisual('punch',.3,power);triggerSilhouetteAttack(power,sourceY);energyProjectile(start,end,power,()=>{if(gameOver)return;damageEnemy(damage,'projectile');impact(end,power>.72?0xffefa8:0x6ff4ff,.85+power*.85);playSfx('hit',.7+power);});
    playSfx('projectile',power);energy=Math.min(100,energy+power*.8);toast(power>.72?`强袭光弹 · ${damage} 伤害`:`光弹连射 · ${damage} 伤害`,'hit');
  }else if(type==='beam'){
    if(energy<35){toast('光能不足');return;} energy-=35;attackCooldown=1.1*playerPower.cooldown;
    playRigged('player','Beam');beginPlayerVisual('beam',1.02,1);
    const start=new THREE.Vector3(guardian.position.x+1.2,5.9,1.2),end=new THREE.Vector3(monster.position.x,6.1,1.2);beam=energyBeam(start,end);
    playSfx('beam');triggerSilhouetteAttack(1,.42);if(distance<22){damageEnemy(Math.round(18*playerPower.beam),'beam');impact(end,0x5ff6ff,1.35);playSfx('hit',1.25);}toast('星棱光线', 'hit');
  }else if(type==='rush'){
    const now=performance.now();attackChain=now-lastPunchAt<700?(attackChain%5)+1:1;lastPunchAt=now;attackCooldown=(.34-motionPower*.17)*playerPower.cooldown;beginPlayerVisual('rush',.38,motionPower);
    const useLeft=attackChain%2===0,heavy=motionPower>.72||attackChain===5,attackingArm=useLeft?guardian.userData.leftArm:guardian.userData.rightArm;playRigged('player',heavy?'HeavyPunch':useLeft?'PunchLeft':'PunchRight',1.05+motionPower*.5);
    attackingArm.rotation.z=useLeft?1.92:1.58;attackingArm.rotation.x=-.65;guardian.rotation.z=useLeft?.12:-.12;
    if(distance<7.3){
      const damage=Math.round((5+motionPower*13)*playerPower.melee),hitPoint=new THREE.Vector3(monster.position.x-1.05,5.8+motionPower*1.2,1.25);
      guardian.position.x+=.1+motionPower*.18;punchArc(hitPoint);damageEnemy(heavy?damage+4:damage);impact(hitPoint,heavy?0xffd36b:0x7defff,.9+motionPower*.9);playSfx('punch',.65+motionPower);playSfx('hit',.7+motionPower);if(heavy&&attackChain===5){monsterKnockback=.92;triggerCityLaunch();toast('高速终结 · 怪兽飞向城市设施','hit');}
      energy=Math.min(100,energy+1+motionPower*2);toast(heavy?`高速重击 · ${damage+4} 伤害`:`连打 · ${damage} 伤害`,'hit');
    }else{guardian.position.x+=.08+motionPower*.12;toast('挥动已识别 · 正在接近');}
  }else{
    const now=performance.now();attackChain=now-lastPunchAt<850?(attackChain%3)+1:1;lastPunchAt=now;attackCooldown=(attackChain===3?.62:.38)*playerPower.cooldown;beginPlayerVisual('punch',attackChain===3?.68:.46,attackChain===3?1.3:1);
    const finisher=attackChain===3,useLeft=attackChain===2,attackingArm=useLeft?guardian.userData.leftArm:guardian.userData.rightArm;playRigged('player',finisher?'HeavyPunch':useLeft?'PunchLeft':'PunchRight');
    attackingArm.rotation.z=attackChain===2?2.05:-2.05;attackingArm.rotation.x=-.42;guardian.rotation.z=attackChain===2?.08:-.08;
    if(distance<6.4){
      const hitPoint=new THREE.Vector3(monster.position.x-1.15,finisher?6.8:6.2,1.2);
      punchArc(hitPoint);guardian.position.x+=finisher?.38:.18;damageEnemy(Math.round((finisher?15:8)*playerPower.melee));impact(hitPoint,finisher?0xffe1a0:0x8eefff,finisher?1.5:1.05);playSfx('punch',finisher?1.3:.8);playSfx('hit',finisher?1.4:.85);if(finisher){monsterKnockback=1.18;triggerCityLaunch();}
      toast(finisher?'三连终结 · 击飞':`${attackChain} 段重拳 · 命中`, 'hit');
    }else toast('距离太远');
  }
  updateHud();
}
function damageEnemy(amount,attackType='melee',options={}){
  const level=levels[currentLevel],now=performance.now();let hpDamage=amount;if((attackType==='melee'||attackType==='spiral')&&level.affixes.some(a=>a.id==='mirror'))mirrorBrokenUntil=now+3000;if((attackType==='projectile'||attackType==='dart')&&level.affixes.some(a=>a.id==='mirror')&&now>mirrorBrokenUntil){hpDamage*=attackType==='dart'?.55:.4;toast('镜甲偏转远程攻击');}
  if(monsterGuard>0&&attackType!=='spiral'){const reduction=(attackType==='projectile'||attackType==='dart'||attackType==='beam')?.58:.25;hpDamage*=1-reduction;toast('怪兽防御架势 · 伤害被削弱');}
  if(monsterBroken>0)hpDamage*=1.15;
  if(stageArmor>0){const armorPierce=attackType==='poop'?2.5:attackType==='beam'?2.2:1,armorForce=amount*armorPierce,absorbed=Math.min(stageArmor,armorForce);stageArmor-=absorbed;hpDamage=Math.max(0,amount-absorbed/armorPierce);if(stageArmor<=0){stageArmor=0;toast('光壳装甲击破','hit');shake=.8;}}
  enemyHp-=hpDamage;enemyLastDamaged=now;score+=Math.round((hpDamage+amount*.35)*100*(1+level.stage*.04));combo=(now-lastHit<2200)?combo+1:1;lastHit=now;monster.position.x+=options.knockback??.65;monster.rotation.z=-.14;playRigged('enemy','MonsterHurt',1.05);
  cameraFovKick=Math.max(cameraFovKick,(attackType==='spiral'||attackType==='poop')?.9:attackType==='melee'?.58:.3);
  const baseScale=levels[currentLevel].scale;monster.scale.set(baseScale*1.08,baseScale*.94,baseScale*1.08);monster.userData.hitTimer=.32;hitStop=options.hitStop??(attackChain===3?.105:.065);showCombo();updateEnemyTrait();
  if(level.isBoss&&!bossEnraged&&enemyHp<=level.maxHp*.5){bossEnraged=true;monsterSkin.color.setHex(0x4a1518);lava.emissiveIntensity=6;lavaLight.intensity=55;scene.background.setHex(0x6e3c42);toast('警告：熔核暴走','danger');playSfx('hurt',1.5);shake=1.2;updateEnemyTrait();}
  if(enemyHp<=0)finish(true);
}
function enemyAttack(){beginEnemyAttack();}
function finish(won){
  gameOver=true;running=false;clearCombatProjectiles();lastBattleWon=won;playerMoveVisual=monsterMoveVisual=0;playRigged('player',won?'Victory':'Defeat',.9);playRigged('enemy',won?'MonsterDefeat':'MonsterRoar',.9);const level=levels[currentLevel],stage=level.stage;
  if(won)score+=500*stage+(playerHp>=playerPower.maxHp?600*stage:0);
  setTimeout(()=>{$('#resultEyebrow').textContent=won?'WAVE SECURED':'SURVIVAL ENDED';$('#resultTitle').textContent=won?'守住了！':'光芒熄灭';$('#resultStats').textContent=won?`第 ${stage} 关突破 · 总评分 ${score.toLocaleString()} · 最高连击 ${Math.max(maxCombo,1)}`:`抵达第 ${stage} 关 · 本局得分 ${score.toLocaleString()}`;
    if(won){const next=getLevel(currentLevel+1);$('#nextPreview').innerHTML=`<b>选择一项强化</b>下一只怪兽开始前生命恢复至满值 · 下一关：${next.objective}`;renderUpgradeChoices();$('#restartButton').style.display='none';}
    else{$('#nextPreview').innerHTML=`<b>第 ${stage} 关续战</b>本关重新开始，生命恢复至满值，并保留此前获得的全部强化。`;$('#upgradeChoices').innerHTML='';$('#restartButton').style.display='inline-block';$('#restartButton').textContent=`从第 ${stage} 关重新挑战`;}
    $('#resultScreen').classList.add('show');
  },700);
}
function configureLevel(index){
  clearCombatProjectiles();destruction.reset({restoreBuildings:true});chainProps.forEach(prop=>{prop.userData.hit=false;prop.position.set(prop.userData.baseX,0,prop.position.z);prop.rotation.set(0,0,0);prop.visible=true;});resetCityChain(true);currentLevel=index;const level=getLevel(index);levelScoreStart=score;playerHp=playerPower.maxHp;enemyHp=level.maxHp;stageArmor=level.armor;bossEnraged=false;enemyAttackCount=0;enemyLastDamaged=performance.now();mirrorBrokenUntil=0;monsterStunned=0;stunSource='';monsterKnockback=0;monsterGuard=0;monsterBroken=0;playerActionVisual=null;characterActions.player=characterActions.enemy=null;playerMoveVisual=monsterMoveVisual=0;tornadoCooldown=0;spiralCooldown=0;dartCooldown=0;poopCooldown=0;rockCooldown=2.8;guardCooldown=Math.max(2.8,5.4-index*.08);gameOver=false;running=true;combo=0;attackCooldown=0;enemyCooldown=1.2;guardian.position.set(-8,0,0);guardian.rotation.set(0,.15,0);monster.position.set(8,0,0);monster.rotation.set(0,-.15,0);monster.scale.setScalar(level.scale);monsterSkin.color.setHex(level.skin);lava.color.setHex(level.core);lava.emissive.setHex(level.core);lava.emissiveIntensity=3.4;monsterDark.color.setHex(level.isBoss?0x241218:0x171b1a);scene.background.setHex(level.sky);scene.fog.color.setHex(level.horizon);lavaLight.color.setHex(level.core);lavaLight.intensity=level.isBoss?52:28+Math.min(14,index);$('#enemyName').textContent=level.name;$('#missionText').textContent=level.isBoss?'利用城市设施连锁击破灾厄核心':'击飞怪兽，撞向车辆、水塔、高架与楼群';document.querySelector('.fighter-enemy .fighter-portrait').style.filter=`hue-rotate(${(level.stage*47)%360}deg) saturate(${level.isBoss?1.6:1.15})`;updateCityTheme(level);updateStageProgress();updateHud();$('#resultScreen').classList.remove('show');showLevelBanner();
}
const upgradePool=[
  {id:'melee',tag:'挥拳',title:'铁拳',desc:'挥拳伤害 +15%'},{id:'projectile',tag:'光弹',title:'聚光',desc:'前冲光弹伤害 +12%'},{id:'beam',tag:'光线',title:'光线增幅',desc:'星棱光线伤害 +10%'},{id:'block',tag:'格挡',title:'坚壁',desc:'格挡减伤进一步提高'},{id:'vitality',tag:'生存',title:'光之活力',desc:'最大生命 +15，并恢复15'},{id:'energy',tag:'光能',title:'聚能核心',desc:'光能恢复速度 +15%'},{id:'cooldown',tag:'连击',title:'超速反应',desc:'普通动作冷却 -6%'}
];
function renderUpgradeChoices(){let choices=[];if(playerHp<playerPower.maxHp*.3&&((currentLevel+1)%3===0))choices.push({id:'repair',tag:'紧急',title:'紧急修复',desc:'恢复最大生命30%，无永久强化'});for(let i=0;choices.length<3;i++){const item=upgradePool[(currentLevel*2+i*3)%upgradePool.length];if(!choices.some(c=>c.id===item.id))choices.push(item);}$('#upgradeChoices').innerHTML=choices.map(item=>`<button class="upgrade-card" data-upgrade="${item.id}"><small>${item.tag} UPGRADE</small><b>${item.title}</b><span>${item.desc}</span></button>`).join('');document.querySelectorAll('.upgrade-card').forEach(button=>button.onclick=()=>selectUpgrade(button.dataset.upgrade));}
function selectUpgrade(id){if(id==='melee')playerPower.melee*=1.15;if(id==='projectile')playerPower.projectile*=1.12;if(id==='beam')playerPower.beam*=1.1;if(id==='block')playerPower.block=Math.min(2.4,playerPower.block*1.16);if(id==='vitality'){playerPower.maxHp+=15;playerHp+=15;}if(id==='energy')playerPower.energyRegen*=1.15;if(id==='cooldown')playerPower.cooldown=Math.max(.7,playerPower.cooldown*.94);if(id==='repair')playerHp=Math.min(playerPower.maxHp,playerHp+playerPower.maxHp*.3);advanceLevel();}
function startCampaign(){score=0;maxCombo=0;levelScoreStart=0;Object.assign(playerPower,{maxHp:100,melee:1,projectile:1,beam:1,block:1,energyRegen:1,cooldown:1});playerHp=playerPower.maxHp;energy=100;configureLevel(0);}
function advanceLevel(){const level=levels[currentLevel];playerHp=playerPower.maxHp;energy=Math.floor(energy*(level.isBoss ? .25 : .5));configureLevel(currentLevel+1);}
function retryCurrentLevel(){score=levelScoreStart;playerHp=playerPower.maxHp;energy=100;configureLevel(currentLevel);toast(`第 ${currentLevel+1} 关重新挑战 · 生命已回满`);}
function handleResultAction(){retryCurrentLevel();}

addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyJ'){highlightGuide('punch');playerAttack('punch');}if(e.code==='KeyK'){highlightGuide('block',true);playerAttack('block');}if(e.code==='KeyL'){highlightGuide('beam');playerAttack('beam');}if(e.code==='KeyI'){highlightGuide('tornado',true);playerAttack('tornado',.8);}if(e.code==='KeyQ'){highlightGuide('spiral',true);playerAttack('spiral',.8);}if(e.code==='KeyE'){highlightGuide('dart');playerAttack('dart',.75,.46);}if(e.code==='KeyP'){highlightGuide('poop',true);playerAttack('poop',.85);}});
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
  $('#silhouetteStage').classList.add('live');guardian.visible=true;
}
function updateMotionGauge(power,active){
  const percent=Math.round(power*100);$('#motionPower').style.width=`${percent}%`;$('#motionPowerText').textContent=`高速连打 · 力度 ${percent}%`;
  $('#guideRush').classList.toggle('hot',active&&power>.7);
}
function updateForwardGauge(power,active){
  const percent=Math.round(power*100);$('#forwardPowerText').textContent=`光弹连射 · 推进力 ${percent}%`;$('#guideBlast').classList.toggle('hot',active&&power>.68);
}
function measureTwoHandMotion(result,now){
  const landmarks=result.landmarks||[],speeds=[],velocitySamples=[],seen=new Set();let forwardImpulse=0,forwardY=.46;
  landmarks.forEach((hand,index)=>{
    const handedness=result.handednesses?.[index]?.[0]?.categoryName||`hand-${index}`,wrist=hand[0],previous=handHistory.get(handedness),palmSize=Math.hypot(hand[5].x-hand[17].x,hand[5].y-hand[17].y)+Math.hypot(hand[0].x-hand[9].x,hand[0].y-hand[9].y);let ready=previous?.ready??true;seen.add(handedness);
    if(previous){const dt=(now-previous.time)/1000;if(dt>.008&&dt<.22){const vx=(wrist.x-previous.x)/dt,vy=(wrist.y-previous.y)/dt;speeds.push(Math.min(4,Math.hypot(vx,vy)));velocitySamples.push({vx,vy,y:wrist.y});const sizeRate=(palmSize-previous.size)/dt,depthRate=(previous.z-wrist.z)/dt,forwardRate=Math.max(0,sizeRate*5+depthRate*.8);if(ready&&forwardRate>.48){forwardImpulse=Math.max(forwardImpulse,forwardRate);forwardY=wrist.y;ready=false;}else if(!ready&&(sizeRate<-.04||depthRate<-.06))ready=true;}}
    handHistory.set(handedness,{x:wrist.x,y:wrist.y,z:wrist.z||0,size:palmSize,time:now,ready});
  });
  for(const [key,value] of handHistory){if(!seen.has(key)&&now-value.time>260)handHistory.delete(key);}
  const bothHands=landmarks.length>=2&&speeds.length>=2,rawSpeed=bothHands?(speeds[0]+speeds[1])*.5:0;
  smoothedMotionSpeed=THREE.MathUtils.lerp(smoothedMotionSpeed,rawSpeed,bothHands?.42:.24);
  const power=THREE.MathUtils.clamp((smoothedMotionSpeed-.55)/2.25,0,1),bothMoving=bothHands&&Math.min(...speeds)>.22;
  const rawForward=THREE.MathUtils.clamp((forwardImpulse-.38)/1.7,0,1);smoothedForwardPower=forwardImpulse?THREE.MathUtils.lerp(smoothedForwardPower,rawForward,.72):smoothedForwardPower*.76;
  let tornadoActive=false,tornadoPower=0;if(bothHands){const a=landmarks[0][0],b=landmarks[1][0],angle=Math.atan2(a.y-b.y,a.x-b.x);if(lastPairAngle!==null){let delta=angle-lastPairAngle;while(delta>Math.PI)delta-=Math.PI*2;while(delta<-Math.PI)delta+=Math.PI*2;if(!circleWindowStart||now-circleWindowStart>1900){circleWindowStart=now;circleAccum*=.25;}if(Math.min(...speeds)>.16&&Math.abs(delta)<1.25)circleAccum+=Math.abs(delta)*(1+Math.min(rawSpeed,2)*.18);else circleAccum*=.94;if(circleAccum>2.45&&now-lastTornadoGesture>1800){tornadoActive=true;tornadoPower=THREE.MathUtils.clamp(circleAccum/4,0,1);circleAccum=0;circleWindowStart=now;lastTornadoGesture=now;}}lastPairAngle=angle;lastCircleSample=now;}else if(now-lastCircleSample>280){lastPairAngle=null;circleAccum=0;circleWindowStart=0;}
  const lateral=velocitySamples.filter(sample=>Math.abs(sample.vx)>.95&&Math.abs(sample.vx)>Math.abs(sample.vy)*1.35&&sample.y>.18&&sample.y<.78),singleSweep=lateral.length===1;
  const doubleDown=velocitySamples.length>=2&&velocitySamples.every(sample=>sample.vy>.58&&sample.y>.56);let poopActive=false,poopPower=0;if(doubleDown&&now-lastPoopGesture>2200){poopActive=true;poopPower=THREE.MathUtils.clamp((velocitySamples[0].vy+velocitySamples[1].vy)/3,.4,1);lastPoopGesture=now;}
  let dartActive=false,dartPower=0,dartY=.46;if(singleSweep&&now-lastDartGesture>680){dartActive=true;dartPower=THREE.MathUtils.clamp((Math.abs(lateral[0].vx)-.8)/2.2,.25,1);dartY=lateral[0].y;lastDartGesture=now;}
  const sameDirection=velocitySamples.length>=2&&Math.sign(velocitySamples[0].vx)===Math.sign(velocitySamples[1].vx)&&Math.min(Math.abs(velocitySamples[0].vx),Math.abs(velocitySamples[1].vx))>.72;let spiralActive=false,spiralPower=0;if(sameDirection&&!tornadoActive&&now-lastSpiralGesture>1550){spiralActive=true;spiralPower=THREE.MathUtils.clamp(rawSpeed/2.4,.35,1);lastSpiralGesture=now;}
  const circlePercent=Math.round(THREE.MathUtils.clamp(circleAccum/2.45,0,1)*100);$('#tornadoPowerText').textContent=tornadoActive?'龙卷已成形 · 怪兽眩晕！':`龙卷蓄势 ${circlePercent}% · 卷晕后挥拳`;
  const forwardActive=forwardImpulse>.48;updateMotionGauge(power,bothMoving);updateForwardGauge(smoothedForwardPower,forwardActive);return{power,active:bothMoving&&power>.1,forwardActive,forwardPower:Math.max(rawForward,smoothedForwardPower),forwardY,tornadoActive,tornadoPower,dartActive,dartPower,dartY,spiralActive,spiralPower,poopActive,poopPower};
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
  if(motion.poopActive){
    keys.KeyA=keys.KeyD=false;playerBlocking=false;highlightGuide('poop',true);$('#gestureName').textContent='双手下压 · 拉粑粑释放';playerAttack('poop',motion.poopPower);
  }else if(motion.tornadoActive){
    keys.KeyA=keys.KeyD=false;playerBlocking=false;highlightGuide('tornado',true);$('#gestureName').textContent='双臂画圈 · 龙卷风释放';playerAttack('tornado',motion.tornadoPower);
  }else if(motion.spiralActive){
    keys.KeyA=keys.KeyD=false;playerBlocking=false;highlightGuide('spiral',true);$('#gestureName').textContent='双臂横旋 · 螺旋斩';playerAttack('spiral',motion.spiralPower);
  }else if(motion.dartActive){
    keys.KeyA=keys.KeyD=false;playerBlocking=false;highlightGuide('dart',true);$('#gestureName').textContent=`单臂横挥 · 飞镖斩 ${Math.round(motion.dartPower*100)}%`;playerAttack('dart',motion.dartPower,motion.dartY);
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
  animateCity(now);atmosphereDust.rotation.y+=dt*.015;guardianShadow.position.x=guardian.position.x;guardianShadow.position.z=guardian.position.z;guardianShadow.material.opacity=.58*Math.max(.12,1-guardian.position.y*.12);monsterShadow.position.x=monster.position.x;monsterShadow.position.z=monster.position.z;monsterShadow.material.opacity=.68*Math.max(.08,1-monster.position.y*.12);
  if(hitStop>0){hitStop-=dt;composer.render(dt);return;}
  for(let i=activeVfx.length-1;i>=0;i--){const effect=activeVfx[i];effect.life-=dt;const progress=1-Math.max(0,effect.life)/effect.maxLife;effect.update(effect,progress,dt);if(effect.life<=0){scene.remove(effect.object);effect.object.traverse?.((child)=>{child.geometry?.dispose?.();child.material?.dispose?.();});activeVfx.splice(i,1);}}
  if(running&&!gameOver){
    const move=(keys.KeyD?1:0)-(keys.KeyA?1:0);playerMoveVisual=move;guardian.position.x=THREE.MathUtils.clamp(guardian.position.x+move*7*dt,-14,monster.position.x-3.8);
    attackCooldown=Math.max(0,attackCooldown-dt);tornadoCooldown=Math.max(0,tornadoCooldown-dt);spiralCooldown=Math.max(0,spiralCooldown-dt);dartCooldown=Math.max(0,dartCooldown-dt);poopCooldown=Math.max(0,poopCooldown-dt);rockCooldown=Math.max(0,rockCooldown-dt);guardCooldown=Math.max(0,guardCooldown-dt);monsterGuard=Math.max(0,monsterGuard-dt);monsterBroken=Math.max(0,monsterBroken-dt);enemyCooldown-=dt;energy=Math.min(100,energy+5.5*playerPower.energyRegen*dt);updateCombatProjectiles(dt);updateEnemyAction(dt);updateCityChain(dt);destruction.update(dt);
    const level=levels[currentLevel],frenzy=level.affixes.some(a=>a.id==='frenzy')&&enemyHp<level.maxHp*.4,dist=monster.position.x-guardian.position.x,rageSpeed=bossEnraged||frenzy?1.38:1;
    if(guardCooldown<=0&&!enemyAction&&monsterBroken<=0&&currentLevel>=1){monsterGuard=Math.min(1.2,.66+currentLevel*.018);guardCooldown=Math.max(2.7,5.4-currentLevel*.09);warningVfx('guard');toast('怪兽举起防御 · 用螺旋斩破防','danger');}
    monsterMoveVisual=0;if(monsterKnockback>0){monsterKnockback=Math.max(0,monsterKnockback-dt);const flight=1-monsterKnockback/1.2;monster.position.x+=dt*7.8;monster.position.y=Math.sin(flight*Math.PI)*4.2;monster.rotation.z-=dt*7.5;}else if(monsterStunned>0){monsterStunned=Math.max(0,monsterStunned-dt);if(!characterActions.enemy)playRigged('enemy','MonsterStunned');monster.position.y=1.15+Math.sin(now*.014)*.35;monster.rotation.y+=dt*5.8;}else if(!enemyAction&&rockCooldown<=0&&dist>6.1)beginEnemyAttack('rock');else if(!enemyAction&&dist>6.8&&enemyCooldown<=0)beginEnemyAttack();else if(!enemyAction&&dist>5.4){monsterMoveVisual=1;monster.position.x-=dt*(level.speed+Math.max(0,(level.maxHp-enemyHp)/level.maxHp*.55))*rageSpeed;}else if(!enemyAction&&enemyCooldown<=0)enemyAttack();
    if(level.affixes.some(a=>a.id==='regen')&&now-enemyLastDamaged>3000)enemyHp=Math.min(level.maxHp,enemyHp+level.maxHp*.02*dt);
    if(attackCooldown<.22){guardian.rotation.z*=.78;guardian.rotation.x*=.78;}
    // 键盘按住 K 或保持张掌都能持续防御；单次按键同时保留“完美格挡”窗口。
    playerBlocking=Boolean(keys.KeyK||lastGesture==='Open_Palm');
    if(monster.userData.hitTimer>0){monster.userData.hitTimer-=dt;}else if(monsterKnockback<=0&&monsterStunned<=0&&!enemyAction){monster.rotation.z*=.78;desiredMonsterScale.setScalar(level.scale);monster.scale.lerp(desiredMonsterScale,.2);}
    guardian.position.y=Math.sin(now*.004)*.06;if(monsterKnockback<=0&&monsterStunned<=0&&!enemyAction){monster.position.y=Math.sin(now*.003+2)*.1;monster.rotation.y+=(-.15-monster.rotation.y)*.08;}
    updatePlayerVisual(dt);
    updateHud();
  }else{playerMoveVisual=monsterMoveVisual=0;}
  updateCharacterPose('player',dt,now,playerMoveVisual);updateCharacterPose('enemy',dt,now,monsterMoveVisual);
  const launchFocus=monsterKnockback>0?.76:0,targetX=(guardian.position.x+monster.position.x*(1+launchFocus))/(2+launchFocus);camera.position.x+=(targetX-camera.position.x)*(.025+launchFocus*.035);camera.lookAt(camera.position.x+1.2,4.8+monster.position.y*.16,-1.2);cameraFovKick*=.84;const targetFov=52+cameraFovKick*8-launchFocus*3;if(Math.abs(camera.fov-targetFov)>.02){camera.fov+=(targetFov-camera.fov)*.16;camera.updateProjectionMatrix();}
  if(shake>0){camera.position.y=7.8+(Math.random()-.5)*shake;camera.position.z=25.2+(Math.random()-.5)*shake;shake*=.82;}else{camera.position.y+=(7.8-camera.position.y)*.1;camera.position.z+=(25.2-camera.position.z)*.1;}
  composer.render(dt);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);});
addEventListener('beforeunload',()=>destruction.dispose());
