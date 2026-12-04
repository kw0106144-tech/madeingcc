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

export function Effects({ strength = 0.62 }: { strength?: number }) {
  const { gl, scene, camera, size } = useThree();
  const composer = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    const c = new EffectComposer(gl, rt);
    c.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), strength, 0.55, 1.0);
    c.addPass(bloom);
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera, strength]);
  useEffect(() => {
    composer.setPixelRatio(gl.getPixelRatio());
    composer.setSize(size.width, size.height);
    const bloom = composer.passes[1] as UnrealBloomPass;
    bloom.resolution.set(size.width / 2, size.height / 2);
  }, [composer, size, gl]);
  useEffect(() => () => composer.dispose(), [composer]);
  useFrame(() => { composer.render(); }, 1);
  return null;
}
