import * as THREE from "three";

/** Shared by every material, so the whole valley sits in the same light and haze. */
export const atmosphere = {
  uTime: { value: 0 },
  uHaze: { value: new THREE.Color("#51708c") },
  uZenith: { value: new THREE.Color("#122339") },
  uSunColor: { value: new THREE.Color("#d9a58c") },
  uSunDirection: { value: new THREE.Vector3(0.5, 0, -1).normalize() },
  uDensity: { value: 0.005 },
  uGlow: { value: 0 },
  uMist: { value: 0.6 },
  uStars: { value: 1 },
  uBoat: { value: new THREE.Vector3() },
  /** 1 in the main view, 0 in the reflection, where fine relief cannot be seen. */
  uDetail: { value: 1 },
};

export const NOISE_GLSL = /* glsl */ `
float hash3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise3(vec3 x){
  vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(
    mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){return noise3(p)*.5+noise3(p*2.03)*.27+noise3(p*4.1)*.15+noise3(p*8.3)*.08;}`;

/** Distance haze that warms toward the sun, plus mist lying on the water. */
export const HAZE_GLSL = /* glsl */ `
uniform vec3 uHaze,uSunColor,uSunDirection;uniform float uDensity,uGlow,uMist,uTime,uDetail;
vec3 applyHaze(vec3 color,vec3 world){
  vec3 view=world-cameraPosition;float d=length(view);
  float toSun=pow(max(dot(view/d,uSunDirection),0.),7.);
  vec3 haze=mix(uHaze,uSunColor,toSun*uGlow*.75);
  float far=1.-exp(-d*uDensity);
  float low=(1.-exp(-d*.018))*exp(-max(world.y,0.)*.2)*uMist;
  vec3 result=mix(color,haze,clamp(1.-(1.-far)*(1.-low),0.,1.));
  // An invalid pixel would spread through the bloom pass, so replace it here.
  if(!(result.r+result.g+result.b<400.))result=haze;
  return result;
}`;

type Surface = "plain" | "stone" | "land";

const SURFACE_COLOR: Record<Exclude<Surface, "plain">, string> = {
  stone: /* glsl */ `
    float patches=fbm(vWorld*.42),streaks=noise3(vWorld*vec3(2.4,.16,2.4)+7.)*.64+noise3(vWorld*vec3(5.2,.34,5.2)+7.)*.36;
    diffuseColor.rgb*=.5+.95*patches;
    diffuseColor.rgb*=mix(1.,.55,smoothstep(.5,.72,streaks));
    float seam=abs(fract(vWorld.y/2.6)-.5)*2.6;
    diffuseColor.rgb*=mix(.62,1.,smoothstep(.0,.05,seam));
    diffuseColor.rgb*=mix(.3,1.,smoothstep(.1,2.4,vWorld.y+patches*1.6));`,
  land: /* glsl */ `
    diffuseColor.rgb*=.5+.95*fbm(vWorld*.11);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.85,.6),smoothstep(.45,.6,fbm(vWorld*.05+3.)));`,
};

const surfaceRelief = (scale: string, depth: string) => /* glsl */ `
  if(uDetail>.5){
    float relief=fbm(vWorld*${scale})*${depth};
    vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
    vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);
    vec3 bumped=abs(det)*normal-sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2);
    float len=length(bumped);if(len>1e-9&&len<1e9)normal=bumped/len;
  }`;

/** Adds the shared haze, and optionally a weathered surface, to a built-in material. */
function inValley<T extends THREE.Material>(material: T, surface: Surface = "plain"): T {
  material.customProgramCacheKey = () => `valley-${surface}-${material.type}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, atmosphere);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWorld;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 worldPoint=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        worldPoint=instanceMatrix*worldPoint;
        #endif
        vWorld=(modelMatrix*worldPoint).xyz;`,
      );
    let fragment = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vWorld;${NOISE_GLSL}${HAZE_GLSL}`)
      .replace("#include <fog_fragment>", "gl_FragColor.rgb=applyHaze(gl_FragColor.rgb,vWorld);");
    if (surface !== "plain") {
      const relief = surface === "land" ? surfaceRelief(".6", "1.5") : surfaceRelief("1.7", ".22");
      fragment = fragment
        .replace("#include <color_fragment>", `#include <color_fragment>\n${SURFACE_COLOR[surface]}`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${relief}`);
    }
    shader.fragmentShader = fragment;
  };
  return material;
}

export const stoneMaterial = () => inValley(new THREE.MeshLambertMaterial({ color: "#a7a39b" }), "stone");

export const landMaterial = () => inValley(new THREE.MeshLambertMaterial({ color: "#6b7169" }), "land");

export const matte = (color: string, roughness = 0.7, side: THREE.Side = THREE.FrontSide) =>
  inValley(new THREE.MeshStandardMaterial({ color, roughness, side }));

/** Unlit and brighter than white when `strength` is above 1, so it blooms. */
export const glowing = (color: string, strength = 1, options: THREE.MeshBasicMaterialParameters = {}) =>
  inValley(new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), ...options }));

export const skyMaterial = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: atmosphere,
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: /* glsl */ `
      varying vec3 vDirection;
      uniform vec3 uHaze,uSunColor,uSunDirection,uZenith;uniform float uGlow,uStars,uTime;
      ${NOISE_GLSL}
      void main(){
        vec3 d=normalize(vDirection);float y=max(d.y,0.);
        vec3 color=mix(uHaze,uZenith,1.-pow(1.-clamp(y*1.5,0.,1.),2.6));
        float toSun=max(dot(d,uSunDirection),0.);
        color=mix(color,uSunColor,pow(toSun,7.)*uGlow*.75*(1.-smoothstep(.0,.75,y)));
        vec2 plane=d.xz/(y+.16);
        float cloud=smoothstep(.47,.78,fbm(vec3(plane*vec2(.55,1.5)+uTime*.004,uTime*.006)))*smoothstep(.015,.2,y);
        color=mix(color,mix(mix(uZenith,uHaze,.75)*1.15,uSunColor*1.3,pow(toSun,3.)*uGlow),cloud*.6);
        color+=uSunColor*(pow(toSun,240.)*1.1+smoothstep(.99935,.9996,toSun)*5.)*uGlow*smoothstep(-.004,.004,d.y);
        vec3 cell=floor(d*260.);float pick=hash3(cell);
        float star=step(.9975,pick)*smoothstep(.5,.0,length(fract(d*260.)-.5));
        star*=.65+.35*sin(uTime*1.7+pick*9000.);
        color+=star*uStars*(1.-cloud)*smoothstep(.06,.4,y)*vec3(1.05,1.1,1.25)*1.3;
        gl_FragColor=vec4(color,1.);
      }`,
  });

/** Used by the Reflector: broken-up reflections, a boat wake and shared haze. */
export const waterShader = {
  name: "ValleyWater",
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;varying vec4 vReflect;varying vec3 vWorld;
    void main(){
      vReflect=textureMatrix*vec4(position,1.);vWorld=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;varying vec4 vReflect;varying vec3 vWorld;uniform vec3 uBoat,uZenith;
    ${NOISE_GLSL}${HAZE_GLSL}
    // The slope of noise3 in x and y, worked out in one go.
    vec2 noiseSlope(vec3 x){
      vec3 i=floor(x),f=fract(x);vec2 d=6.*f.xy*(1.-f.xy);f=f*f*(3.-2.*f);
      vec4 near=vec4(hash3(i),hash3(i+vec3(1,0,0)),hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)));
      vec4 next=vec4(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)));
      vec4 v=mix(near,next,f.z);
      return d*vec2(mix(v.y-v.x,v.w-v.z,f.y),mix(v.z-v.x,v.w-v.y,f.x));
    }
    // Small ripples fade with distance, where they would only shimmer.
    vec2 ripples(vec2 p,float d){
      vec2 slope=noiseSlope(vec3(p*vec2(.5,.9),uTime*.35))*vec2(.5,.9)*.6;
      slope+=noiseSlope(vec3(p*vec2(1.7,2.6)+4.,uTime*.6))*vec2(1.7,2.6)*.28/(1.+d*.012);
      if(d<90.)slope+=noiseSlope(vec3(p*5.1,uTime*.9))*.51*(1.-d/90.);
      return slope;
    }
    void main(){
      vec3 view=cameraPosition-vWorld;float d=length(view);view/=d;
      vec2 p=vWorld.xz;vec2 slope=ripples(p,d);
      vec2 b=p-uBoat.xz;float behind=clamp(b.y,-1.,90.),side=abs(b.x);
      float wake=exp(-pow((side-behind*.3-.5)*1.5,2.))*step(0.,behind)*exp(-behind*.075);
      slope+=vec2(sign(b.x),.4)*wake*.9*sin((side-behind*.3)*5.);
      slope*=1./(1.+d*.011);
      vec2 uv=vReflect.xy/vReflect.w+vec2(slope.x*.022,slope.y*.062-.004*noise3(vec3(p*vec2(.05,.3),uTime*.2)));
      vec3 reflection=texture2D(tDiffuse,uv).rgb*.86;
      float fresnel=.24+.76*pow(1.-max(view.y,0.),3.2);
      vec3 deep=uZenith*.3+uHaze*.03;
      vec3 color=mix(deep,reflection,fresnel)+uHaze*wake*.12;
      gl_FragColor=vec4(applyHaze(color,vec3(vWorld.x,3.,vWorld.z)),1.);
    }`,
};
