import {poseForHero} from '../entities/heroMotion.js';
import {updateOptionalHeroGLB} from '../entities/heroAssetLoader.js';
import {GROTTOES,inGrotto,launchPose,readGrottoes,steerBoat} from '../systems/CoastalTravel.js';
import {ROOMS,buildRoom} from '../world/VillageRooms.js';
import {positionLaunch} from '../world/PortLife.js';
import {resolveCameraPosition} from '../utils/spatialSweep.js';

export class CoastalLife{
  constructor(game,found){
    this.game=game;
    this.found=new Set(readGrottoes(found));
    this.rooms=new Map();
    this.room=null;this.boat=null;this.anchor=null;
    this.doors=game.world.villageCabins.map(({position,scale},i)=>({
      x:position.x,z:position.z+2.54*scale.x,spec:ROOMS[i]
    }));
    for(const f of game.world.seaFalls)f.gem.visible=!this.found.has(f.cave.id);
  }
  action(){
    const {hero,dragon,world,training,inMountain}=this.game;
    if(this.room)return {label:'SAIR DA CASA',tap:'SAIR'};
    if(this.boat)return {label:'VOLTAR AO CAIS',tap:'VOLTAR'};
    if(dragon.riding||inMountain||training.active||hero._mountMotion||hero._dismountMotion)return null;
    const {x,z}=hero.group.position;
    for(const boat of world.harbor.launches){
      const {board,name}=boat.spec;
      if(Math.hypot(x-board.x,z-board.z)<3.9)
        return {boat,label:'PILOTAR '+name.toUpperCase(),tap:'PILOTAR'};
    }
    for(const door of this.doors){
      if(z>door.z-.3&&Math.abs(x-door.x)<2.3&&z-door.z<3.6)
        return {door,label:'ENTRAR · '+door.spec.name.toUpperCase(),tap:'ENTRAR'};
    }
    return null;
  }
  interact(){
    const action=this.action();
    if(!action)return false;
    const g=this.game,h=g.hero;
    if(this.anchor){this.leave();g.saveGame();return true;}
    g.ui.uiClock=1;
    this.anchor=h.group.position.clone();
    this.heading=h.group.rotation.y;
    h.moveSpeed=0;h.fallVelocity=0;
    if(action.boat){
      this.boat=action.boat;
      this.syncBoat();
      g.ui.toast('W acelera · S freia e dá ré · A/D viram · E volta ao cais',5);
    }else{
      const spec=action.door.spec;
      if(!this.rooms.has(spec))this.rooms.set(spec,buildRoom(spec));
      this.room=this.rooms.get(spec);
      this.room.scene.add(h.group);h.world=this.room.floor;
      h.group.position.set(0,0,2.8);h.group.rotation.y=0;
      g.ui.toast(spec.tip,6);
    }
    g.input.down.clear();
    return true;
  }
  leave(){
    if(!this.anchor)return;
    const g=this.game,h=g.hero;
    if(this.boat){
      this.boat.pose=launchPose(this.boat.spec);
      positionLaunch(this.boat,g.elapsed);
      this.boat.root.visible=true;
    }
    if(this.room){g.scene.add(h.group);h.world=g.world;}
    h.group.position.copy(this.anchor);h.group.rotation.y=this.heading;
    h.moveSpeed=0;h.fallVelocity=0;h.slopeClock=1;
    this.anchor=null;this.boat=null;this.room=null;
    g.cameraOrbit.yaw=this.heading;g.cameraManualUntil=0;
    g.camera.position.copy(h.group.position);g.camera.position.y+=4;
    g._camTarget?.copy(h.group.position);
    g.input.down.clear();g.ui.uiClock=1;
  }
  syncBoat(){
    const {hero,elapsed}=this.game;
    const {pose:p,hull}=this.boat;
    positionLaunch(this.boat,elapsed);
    hero.group.position.set(p.x,.01+hull.position.y,p.z);
    hero.group.rotation.y=p.yaw+Math.PI;hero.moveSpeed=0;
  }
  sail(dt){
    const g=this.game,b=this.boat;
    steerBoat(b.pose,b.spec,g.input,dt,g.world,b.collider);
    this.syncBoat();
    g.hero.animate(g.hero.group,poseForHero(g.hero.walkTime,0,false,false),dt,g.elapsed);
    updateOptionalHeroGLB(g.hero,dt);
  }
  camera(){
    const {hero,camera,world}=this.game;
    const p=hero.group.position,yaw=this.boat.pose.yaw;
    const sx=Math.sin(yaw),sz=Math.cos(yaw);
    const anchor={x:p.x,y:p.y+2.15,z:p.z};
    const desired={x:p.x-sx*10,y:p.y+5.4,z:p.z-sz*10};
    const safe=resolveCameraPosition(anchor,desired,world.obstacleGrid,(x,z)=>world.heightAt(x,z));
    camera.position.set(safe.x,safe.y,safe.z);
    camera.lookAt(p.x+sx*4,p.y+1.35,p.z+sz*4);
  }
  discover(){
    const g=this.game;
    if(!g.dragon.riding&&!this.boat)return;
    const p=g.dragon.riding?g.dragon.group.position:g.hero.group.position;
    for(const fall of g.world.seaFalls){
      const {cave,gem}=fall;
      if(this.found.has(cave.id)||!inGrotto(p,cave))continue;
      this.found.add(cave.id);gem.visible=false;
      g.progression.grant(1);g.audio.play('complete');
      g.ui.toast(cave.name+' · +1 ponto de treinamento ('+this.found.size+'/2)',5);
      g.saveGame();
    }
  }
  // Isolated cutaway. Only the walker and camera inside the house advance.
  visit(dt){
    const g=this.game;
    g.input.cameraYaw=0;
    g.hero.update(dt,g.input,performance.now()/1000);
    g.ui.update(dt,g);
    this.room.render(g.renderer,g.camera.aspect);
    g.input.clearActions();
  }
  hint(){
    if(this.room)return this.room.spec.tip;
    if(!this.boat)return '';
    const p=this.boat.pose;
    const next=GROTTOES.filter(c=>!this.found.has(c.id)).sort((a,b)=>
      Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
    if(!next)return 'As duas grutas foram descobertas. E para voltar ao cais.';
    const dx=next.x-p.x,dz=next.z+next.sign*27-p.z;
    const delta=Math.atan2(dx,dz)-p.yaw;
    const dir=Math.hypot(dx,dz)<14?'Cruze a queda de água':Math.cos(delta)>.96?'Em frente':
      Math.sin(delta)>0?'Vire à esquerda':'Vire à direita';
    return next.name+' · '+Math.round(Math.hypot(dx,dz))+' m · '+dir;
  }
}
