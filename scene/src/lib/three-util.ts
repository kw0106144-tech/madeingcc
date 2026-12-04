import type * as THREE from "three";
// R3F copies a <shaderMaterial uniforms={…}> object on mount; the components animate their own uniform objects, so the material
// is given exactly that object (a ref callback runs before the first frame is drawn).
export const bindUniforms = (u: Record<string, THREE.IUniform>) => (m: THREE.ShaderMaterial | null) => { if (m && m.uniforms !== u) { m.uniforms = u; m.needsUpdate = true; } };
