"use client";
// Post-processing: the holograms bloom (only what is brighter than 1: light lines, city lights, screens' frames), then Zayed's
// figure is drawn (FIGURE_LAYER, after the bloom: he never glows), then ACES tone mapping and sRGB (OutputPass). His shader
// undoes that tone mapping exactly (ZayedCharacter), so he keeps his clip's own colours: a natural, solid person, not a hologram.
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { Pass } from "three/examples/jsm/postprocessing/Pass.js";
import { FIGURE_LAYER } from "./layout";

/** draws only the figure layer over the bloomed scene, in the same buffer (the scene's depth stays: the table still hides him) */
class FigurePass extends Pass {
  scene: THREE.Scene; camera: THREE.Camera;
  constructor(scene: THREE.Scene, camera: THREE.Camera) { super(); this.scene = scene; this.camera = camera; this.needsSwap = false; }
  render(renderer: THREE.WebGLRenderer, _w: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    const cam = this.camera, mask = cam.layers.mask, bg = this.scene.background, auto = renderer.autoClear;
    cam.layers.set(FIGURE_LAYER); this.scene.background = null; renderer.autoClear = false;
    renderer.setRenderTarget(readBuffer);
    renderer.render(this.scene, cam);
    cam.layers.mask = mask; this.scene.background = bg; renderer.autoClear = auto;
  }
}

export function Effects({ strength = 0.62 }: { strength?: number }) {
  const { gl, scene, camera, size } = useThree();
  const composer = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    const c = new EffectComposer(gl, rt);
    c.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), strength, 0.55, 1.0);
    c.addPass(bloom);
    c.addPass(new FigurePass(scene, camera));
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
