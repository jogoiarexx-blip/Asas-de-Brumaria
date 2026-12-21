import * as THREE from 'three';

// The same 512px CC0 rock preview serves all cliffs, including streamed maps.
// Never attach a second TextureLoader or dispose this sampler with the mountain.
export function rockFinish(material,world,alpine=false){
  const shared=world.rockMap;
  if(!shared)return material;
  material.onBeforeCompile=shader=>{
    shader.uniforms.uStrata=shared;
    shader.uniforms.uDetail=world.surfaceDetail;
    shader.vertexShader='varying vec3 vStone;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 localStone=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        localStone=instanceMatrix*localStone;
      #endif
      vStone=(modelMatrix*localStone).xyz;`);
    shader.fragmentShader='varying vec3 vStone; uniform sampler2D uStrata; uniform float uDetail;\n'+
      shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 p=vStone;
      vec3 slope=abs(inverseTransformDirection(normal,viewMatrix));
      vec3 blend=slope*slope;
      blend*=blend;
      blend/=max(.001,blend.x+blend.y+blend.z);
      // Continuous projection on vertical walls and horizontal shelves.
      vec3 uvw=p*vec3(.056,.085,.056);
      float fold=sin(p.x*.21+p.z*.12)+.48*sin(p.z*.53-p.x*.09);
      uvw.y+=fold*.12;
      vec3 grain;
      if(uDetail<.5){
        grain=texture2D(uStrata,uvw.xz+uvw.y*vec2(.63,.87)).rgb;
      }else{
        grain=texture2D(uStrata,uvw.zy).rgb*blend.x+
              texture2D(uStrata,uvw.xz).rgb*blend.y+
              texture2D(uStrata,uvw.xy).rgb*blend.z;
      }
      float grit=clamp(dot(grain,vec3(.3,.55,.15)),.025,.52);
      float seam=abs(sin(p.y*.94+fold+.9*grit));
      float crack=mix(.62,1.,smoothstep(.015,.21,seam));
      float wet=smoothstep(-.8,2.3,p.y+grit);
      float moss=smoothstep(.65,.96,slope.y+.35*grit)*wet;
      vec3 stoneBase=diffuseColor.rgb;
      ${alpine?`
      float ice=smoothstep(40.,47.,p.y+fold*3.+grit*10.-(1.-slope.y)*24.);
      vec3 turf=mix(vec3(.055,.115,.046),vec3(.29,.39,.095),.5+.5*sin(.09*p.x+fold));
      stoneBase=mix(vec3(.17,.18,.175),turf,moss);
      stoneBase=mix(stoneBase,vec3(.74,.87,.94),ice);
      crack=mix(crack,1.,max(moss,ice));
      `:`
      // Preserve luminous cave guides and the paint on the lighthouse.
      float paint=smoothstep(.16,.38,max(stoneBase.r,max(stoneBase.g,stoneBase.b))-min(stoneBase.r,min(stoneBase.g,stoneBase.b)));
      stoneBase=mix(stoneBase,vec3(.22,.34,.085),moss*.45*(1.-paint));
      `}
      float detail=clamp(.46+grit*2.12,.49,1.54);
      diffuseColor.rgb=stoneBase*mix(vec3(.44,.64,.68),vec3(1.),wet)*crack*detail;
      ${alpine?'':'diffuseColor.rgb=mix(diffuseColor.rgb,stoneBase,paint);'}
      `);
  };
  material.customProgramCacheKey=()=>alpine?'brumaria-alpine-1':'brumaria-cliffs-1';
  return material;
}

// Bake coastal proximity once on the existing ocean grid. No depth pass,
// reflection target or additional texture. Coordinates precede the X rotation.
export function bakeShoals(geometry,islands){
  const attr=geometry.getAttribute('position');
  const amount=new Float32Array(attr.count);
  const shores=[...islands,{x:1042,z:3,r:176}];
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i),z=-attr.getY(i);
    let distance=60;
    for(const island of shores){
      const dx=x-island.x,dz=z-island.z;
      if(Math.abs(dx)>island.r+60||Math.abs(dz)>island.r+60)continue;
      distance=Math.min(distance,Math.hypot(dx,dz)-island.r*.87);
    }
    amount[i]=1-THREE.MathUtils.smoothstep(distance,-9,56);
  }
  geometry.setAttribute('shoal',new THREE.BufferAttribute(amount,1));
}

export const seaLightShader=`
  #include <normal_fragment_maps>
  vec3 eyeDir=normalize(vViewPosition);
  float nearSea=1.-smoothstep(45.,230.,length(vViewPosition));
  vec2 waterUV=vMapUv;
  // Re-sample the existing ripple map across the prevailing swell.
  float ripple=texture2D(map,mat2(.82,.57,-.57,.82)*waterUV*3.42+uTide*vec2(.011,-.019)).g;
  vec2 ridges=vec2(sin(waterUV.y*99.+uTide*1.4+4.*ripple),
                   cos(dot(waterUV,vec2(71.,57.))-uTide*1.3));
  vec3 drift=mat3(viewMatrix)*vec3(ridges.x,0.,ridges.y);
  normal=normalize(normal+drift*(.018+.042*nearSea));
  float fresnel=pow(1.-clamp(dot(eyeDir,normal),0.,1.),3.6);
  float crest=smoothstep(.61,.96,vSwell);
  vec3 depthTone=mix(vec3(.27,.48,.68),vec3(.55,1.25,1.03),vShoal);
  diffuseColor.rgb*=depthTone*(.81+.18*vSwell+.26*ripple);
  vec3 surface=mix(vec3(.22,.35,.48),vec3(.53,.78,.94),vShoal);
  diffuseColor.rgb=mix(diffuseColor.rgb,surface*uSkyTint,fresnel*.67);
  float fleck=smoothstep(.53,.81,ripple+.065*ridges.y);
  diffuseColor.rgb+=uSkyTint*(.12*crest+.52*vShoal)*fleck*(.35+.65*nearSea);
`;

// Integrate density along the camera ray inside each ellipsoid. The light
// gradient follows the sun, with a cheaper single midpoint in economy mode.
export function cloudMaterial(world){
  return new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.BackSide,
    uniforms:{
      uDetail:world.surfaceDetail,uSky:world.waterSkyTint,uDay:world.dayStrength,
      uWind:world.tide,uLight:{value:world.sun.position}
    },
    vertexShader:`
      uniform vec3 uLight;
      varying vec3 vShell,vEye,vSun;
      varying float vRange;
      void main(){
        vec3 center=instanceMatrix[3].xyz;
        vec3 radii=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
        vShell=position;
        vEye=(cameraPosition-center)/radii;
        vRange=length(cameraPosition-center);
        vSun=normalize(uLight);
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float uDay,uDetail,uWind;
      uniform vec3 uSky;
      varying vec3 vShell,vEye,vSun;
      varying float vRange;
      void main(){
        vec3 ray=normalize(vEye-vShell);
        float chord=min(length(vEye-vShell),max(0.,-2.*dot(ray,vShell)));
        float count=uDetail<.5?1.:(uDetail<1.5?3.:5.);
        float mass=0.,lit=0.;
        for(int i=0;i<5;i++){
          if(float(i)>=count)break;
          vec3 p=vShell+ray*chord*((float(i)+.5)/count);
          vec3 curl=sin(6.*p.zxy+sin(p.yzx*4.+uWind*.07));
          float rim=dot(p,p)+dot(curl,vec3(.065,.11,.085));
          float d=1.-smoothstep(.51,1.01,rim);
          mass+=d;
          lit+=d*clamp(.54+.39*p.y+.46*dot(p,vSun)+.095*curl.x,0.,1.);
        }
        float light=lit/max(.001,mass);
        float depth=mass*chord/count;
        float fade=smoothstep(28.,72.,vRange)*(1.-smoothstep(335.,448.,vRange));
        vec3 cloud=mix(vec3(.33,.46,.61),vec3(1.5,1.47,1.38),light)*uDay;
        cloud=mix(cloud,uSky,smoothstep(130.,580.,vRange)*.61);
        gl_FragColor=vec4(cloud,(1.-exp(-2.25*depth))*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}
