"use client";
// Post-processing: the scene (Zayed included, in the normal pass), then the holograms bloom (only what is brighter than 1.0 in
// luma: light lines, city lights, the screens' frames; Zayed's shader keeps his colours under it, so he never glows), then ACES
// tone mapping and sRGB (OutputPass). His shader undoes that tone mapping (ZayedCharacter): a natural, solid person, not a hologram.
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";

// the room went black while it played (owner, 2026-12-04: «وهو شغال بيفصل»): one pixel that is not a number (NaN) or is infinite
// in the half-float scene buffer is spread over the whole screen by the bloom's blur, and the frame turns black. This pass, before
// the bloom, replaces such a pixel with black and caps the rest under half-float's range, so one bad pixel stays one pixel.
const SANITIZE = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
float ok(float x) { return (x > -6.0e4 && x < 6.0e4) ? x : 0.0; }
void main(){ vec4 c = texture2D(tDiffuse, vUv); gl_FragColor = vec4(clamp(ok(c.r), 0.0, 6.0e4), clamp(ok(c.g), 0.0, 6.0e4), clamp(ok(c.b), 0.0, 6.0e4), clamp(ok(c.a), 0.0, 1.0)); }`,
};

export function Effects({ strength = 0.62 }: { strength?: number }) {
  const { gl, scene, camera, size } = useThree();
  const dpr = useThree((st) => st.viewport.dpr);
  const composer = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    const c = new EffectComposer(gl, rt);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new ShaderPass(SANITIZE));
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), strength, 0.55, 1.0);
    c.addPass(bloom);
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera, strength]);
  useEffect(() => {
    composer.setPixelRatio(gl.getPixelRatio());
    composer.setSize(size.width, size.height);
    const bloom = composer.passes[2] as UnrealBloomPass;
    bloom.resolution.set(size.width / 2, size.height / 2);
  }, [composer, size, gl, dpr]);
  useEffect(() => () => composer.dispose(), [composer]);
  useFrame(() => { composer.render(); }, 1);
  return null;
}
