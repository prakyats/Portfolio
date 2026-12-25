import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

const GLOW_LEVELS = 6;
/** How much each level adds, from the tightest glow to the widest. */
const GLOW_WEIGHTS = [0.44, 0.52, 0.6, 0.68, 0.5, 0.35];
const GLOW_STRENGTH = 0.42;
const GLOW_THRESHOLD = 0.92;

const vertexShader = "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}";

const pass = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string) =>
  new FullScreenQuad(
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: `varying vec2 vUv;uniform sampler2D tImage;uniform vec2 uTexel;${fragmentShader}`,
      depthTest: false,
      depthWrite: false,
    }),
  );

/**
 * Draws the scene once with smooth edges, adds a soft glow around anything
 * brighter than white, and finishes with tone, vignette and film grain. The
 * stock three.js effect chain smooths edges again at every step, which costs
 * more than the scene itself.
 */
export function createFinish(renderer: THREE.WebGLRenderer, samples: number) {
  const target = (options: THREE.RenderTargetOptions = {}) =>
    new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, ...options });
  const picture = target({ samples, depthBuffer: true });
  const levels = Array.from({ length: GLOW_LEVELS }, () => target());

  const common = () => ({ tImage: { value: null as THREE.Texture | null }, uTexel: { value: new THREE.Vector2() } });
  const shrinkUniforms = { ...common(), uThreshold: { value: 0 } };
  const growUniforms = { ...common(), uWeight: { value: 1 } };
  const finalUniforms = { ...common(), tGlow: { value: levels[0].texture }, uSeed: { value: 0 } };

  const shrink = pass(shrinkUniforms, /* glsl */ `
    uniform float uThreshold;
    vec3 tap(float x,float y){return texture2D(tImage,vUv+vec2(x,y)*uTexel).rgb;}
    void main(){
      vec3 color=tap(0.,0.)*.5+(tap(-1.,-1.)+tap(1.,-1.)+tap(-1.,1.)+tap(1.,1.))*.125;
      if(uThreshold>0.)color*=smoothstep(uThreshold,uThreshold+.01,dot(color,vec3(.299,.587,.114)));
      gl_FragColor=vec4(color,1.);
    }`);
  const grow = pass(growUniforms, /* glsl */ `
    uniform float uWeight;
    vec3 tap(float x,float y){return texture2D(tImage,vUv+vec2(x,y)*uTexel).rgb;}
    void main(){
      vec3 color=(tap(-1.,0.)+tap(1.,0.)+tap(0.,-1.)+tap(0.,1.))*2.+tap(-1.,-1.)+tap(1.,-1.)+tap(-1.,1.)+tap(1.,1.)+tap(0.,0.)*4.;
      gl_FragColor=vec4(color/16.,uWeight);
    }`);
  // Each level gathers the wider ones, weighted against its own share.
  Object.assign(grow.material, { transparent: true, blending: THREE.AdditiveBlending });
  const final = pass(finalUniforms, /* glsl */ `
    uniform sampler2D tGlow;uniform float uSeed;
    float grain(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23))+uSeed)*43758.5);}
    void main(){
      gl_FragColor=vec4(texture2D(tImage,vUv).rgb+texture2D(tGlow,vUv).rgb*${(GLOW_STRENGTH * GLOW_WEIGHTS[0]).toFixed(4)},1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec2 q=vUv-.5;
      gl_FragColor.rgb*=1.-dot(q,q)*.62;
      gl_FragColor.rgb+=(grain(vUv*900.)-.5)*.026;
    }`);

  const draw = (quad: FullScreenQuad, uniforms: ReturnType<typeof common>, from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget | null) => {
    uniforms.tImage.value = from.texture;
    uniforms.uTexel.value.set(1 / from.width, 1 / from.height);
    renderer.setRenderTarget(to);
    quad.render(renderer);
  };

  return {
    setSize(width: number, height: number) {
      picture.setSize(width, height);
      levels.forEach((level, i) => level.setSize(Math.max(1, width >> (i + 1)), Math.max(1, height >> (i + 1))));
    },
    render(scene: THREE.Scene, camera: THREE.Camera, time: number) {
      renderer.autoClear = true;
      renderer.setRenderTarget(picture);
      renderer.render(scene, camera);
      renderer.autoClear = false; // every pass below covers its whole target
      levels.forEach((level, i) => {
        shrinkUniforms.uThreshold.value = i === 0 ? GLOW_THRESHOLD : 0;
        draw(shrink, shrinkUniforms, i === 0 ? picture : levels[i - 1], level);
      });
      for (let i = GLOW_LEVELS - 2; i >= 0; i--) {
        growUniforms.uWeight.value = GLOW_WEIGHTS[i + 1] / GLOW_WEIGHTS[i];
        draw(grow, growUniforms, levels[i + 1], levels[i]);
      }
      finalUniforms.uSeed.value = time % 10;
      draw(final, finalUniforms, picture, null);
      renderer.autoClear = true;
    },
    dispose() {
      for (const quad of [shrink, grow, final]) {
        quad.material.dispose();
        quad.dispose();
      }
      for (const each of [picture, ...levels]) each.dispose();
    },
  };
}
