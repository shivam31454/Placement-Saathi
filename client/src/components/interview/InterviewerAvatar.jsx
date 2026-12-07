import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Skeleton } from '../ui';
import { VISEME_KEYS } from '../../hooks/useLipSync';

const MODEL_PATHS = {
  male: '/models/male.glb',
  female: '/models/female.glb',
};

const VISEME_GAIN = {
  aa: 0.52,
  E: 0.92,
  I: 0.92,
  O: 0.72,
  U: 0.95,
  PP: 1.05,
  FF: 1.05,
  TH: 0.75,
  DD: 0.7,
  kk: 0.7,
  nn: 0.7,
};

const FRAME_HEIGHT_M = 0.505;
const MIN_FRAME_WIDTH_M = 0.44;
const CAMERA_FOV_DEG = 32;

function hasWebGLSupport() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function disposeObject(root) {
  if (!root) return;
  const resources = new Set();
  root.traverse((child) => {
    if (!child.isMesh) return;
    if (child.geometry) resources.add(child.geometry);
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    for (const mat of mats) {
      if (!mat) continue;
      resources.add(mat);
      for (const value of Object.values(mat)) {
        if (value && value.isTexture) resources.add(value);
      }
    }
  });
  for (const res of resources) {
    if (typeof res.dispose === 'function') res.dispose();
  }
}

/**
 * Calibrate Rocketbox head/body materials for soft portrait lighting while
 * preserving alpha-blended hair & lash materials.
 */
function refineMaterial(mesh, source) {
  if (
    !(source instanceof THREE.MeshStandardMaterial) ||
    source.roughnessMap ||
    !/^[fm]\d+_(head|body)$/.test(source.name)
  ) {
    return source;
  }
  const material = new THREE.MeshPhysicalMaterial();
  if (source instanceof THREE.MeshPhysicalMaterial) {
    material.copy(source);
  } else {
    THREE.MeshStandardMaterial.prototype.copy.call(material, source);
  }
  material.metalness = 0;
  material.roughness = 0.82;
  material.specularIntensity = 0.45;

  if (source.name.endsWith('_head')) {
    const indices = mesh.geometry?.getAttribute('skinIndex');
    const weights = mesh.geometry?.getAttribute('skinWeight');
    const eyeBones = new Set(
      mesh.skeleton?.bones.flatMap((b, i) => (/eye$/i.test(b.name) ? [i] : [])) ?? []
    );
    let eyeVerts = 0;
    if (indices && weights) {
      for (let i = 0; i < indices.count; i += 1) {
        for (let c = 0; c < 4; c += 1) {
          if (eyeBones.has(indices.getComponent(i, c)) && weights.getComponent(i, c) > 0.5) {
            eyeVerts += 1;
            break;
          }
        }
      }
    }
    const isEye = Boolean(indices && eyeVerts > indices.count / 2);
    const blinkIdx = mesh.morphTargetDictionary?.eyeBlinkLeft ?? -1;
    const blinkAttr = mesh.geometry?.morphAttributes?.position?.[blinkIdx];
    let isSkin = false;
    if (blinkAttr) {
      for (let i = 0; i < blinkAttr.count && !isSkin; i += 1) {
        isSkin =
          Math.abs(blinkAttr.getX(i)) +
            Math.abs(blinkAttr.getY(i)) +
            Math.abs(blinkAttr.getZ(i)) >
          1e-4;
      }
    }
    material.roughness = isEye ? 0.22 : isSkin ? 0.62 : 0.72;
    material.specularIntensity = isEye ? 0.6 : 0.35;
    material.clearcoat = isEye ? 0.25 : 0;
    material.clearcoatRoughness = 0.12;
    if (isEye) material.normalScale.multiplyScalar(0.2);
  }

  return material;
}

function findFaceCenter(root, faceMeshes) {
  const box = new THREE.Box3();
  const vertex = new THREE.Vector3();

  for (const mesh of faceMeshes) {
    const pos = mesh.geometry?.getAttribute('position');
    const blinkIdx = mesh.morphTargetDictionary?.eyeBlinkLeft ?? -1;
    const blinkDelta = mesh.geometry?.morphAttributes?.position?.[blinkIdx];
    const jawIdx = mesh.morphTargetDictionary?.jawOpen ?? -1;
    const jawDelta = mesh.geometry?.morphAttributes?.position?.[jawIdx];
    const morphs = [blinkDelta, jawDelta].filter(Boolean);
    if (!pos || !morphs.length) continue;

    for (let i = 0; i < pos.count; i += 1) {
      let moved = false;
      for (const delta of morphs) {
        if (
          Math.abs(delta.getX(i)) + Math.abs(delta.getY(i)) + Math.abs(delta.getZ(i)) >
          1e-4
        ) {
          moved = true;
          break;
        }
      }
      if (moved) {
        vertex.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        box.expandByPoint(vertex);
      }
    }
  }

  if (!box.isEmpty()) return box.getCenter(new THREE.Vector3());

  const head = root.getObjectByName('Head');
  if (head) return head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.05, 0));

  const whole = new THREE.Box3().setFromObject(root);
  const center = whole.getCenter(new THREE.Vector3());
  return new THREE.Vector3(center.x, whole.max.y - 0.18, center.z);
}

function applyCameraFraming(camera, face, width, height) {
  if (!camera || !face) return;
  const aspect = Math.max(0.5, width / Math.max(1, height));
  const halfV = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV_DEG / 2));
  const requiredH = Math.max(FRAME_HEIGHT_M, MIN_FRAME_WIDTH_M / aspect);
  const distance = requiredH / 2 / halfV;

  const eyeY = face.y + 0.025;
  const lookAtY = eyeY - 0.085;

  camera.fov = CAMERA_FOV_DEG;
  camera.aspect = aspect;
  camera.position.set(face.x, eyeY - 0.015, face.z + distance);
  camera.lookAt(face.x, lookAtY, face.z);
  camera.updateProjectionMatrix();
}

class AvatarErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    if (this.state.hasError) return this.props.fallback || null;
    return this.props.children;
  }
}

function AvatarStageScene({
  personaId,
  stateMode,
  isGreeting,
  lipSync,
  reducedMotion,
  threeCtxRef,
  onReady,
  onLoadError,
}) {
  const size = useThree((state) => state.size);
  const mountGroupRef = useRef(null);
  const rigRef = useRef(null);
  const [faceCenterPos, setFaceCenterPos] = useState([0, 1.55, 0]);

  const animRef = useRef({
    blinkAt: -1,
    nextBlinkAt: 2.2,
    nextNodAt: 4.5,
    nodPulseUntil: 0,
    nextGazeShiftAt: 1.5,
    gazeTargetX: 0,
    gazeTargetY: 0,
    brow: 0.05,
    smile: 0.12,
    headYaw: 0,
    headPitch: 0,
    eyeYaw: 0,
    eyePitch: 0,
    breathOffset: 0,
    morphCurrent: {},
  });

  // Self-contained RoomEnvironment (zero external HDR fetch)
  useEffect(() => {
    const ctx = threeCtxRef.current;
    if (!ctx?.gl || !ctx?.scene) return undefined;
    const { gl, scene } = ctx;
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.35;
    return () => {
      scene.environment = null;
      envTarget.dispose();
      pmrem.dispose();
    };
  }, [threeCtxRef]);

  // Load local meshopt-compressed GLB when personaId changes
  useEffect(() => {
    let cancelled = false;
    const modelUrl = MODEL_PATHS[personaId] || MODEL_PATHS.female;
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    let currentScene = null;
    const mountGroup = mountGroupRef.current;

    loader.load(
      modelUrl,
      (gltf) => {
        if (cancelled) {
          disposeObject(gltf.scene);
          return;
        }

        const root = gltf.scene;
        currentScene = root;

        const faceMeshes = [];
        const boneList = [];
        const morphSet = new Set();

        root.traverse((child) => {
          if (child.isBone) boneList.push(child.name);
          if (!child.isMesh) return;
          child.frustumCulled = false;
          if (child.morphTargetDictionary && child.morphTargetInfluences) {
            faceMeshes.push(child);
            Object.keys(child.morphTargetDictionary).forEach((k) => morphSet.add(k));
          }
          if (Array.isArray(child.material)) {
            child.material = child.material.map((m) => refineMaterial(child, m));
          } else if (child.material) {
            child.material = refineMaterial(child, child.material);
          }
        });

        root.updateMatrixWorld(true);

        if (import.meta.env.DEV) {
          console.info(`[InterviewerAvatar] Loaded ${modelUrl}`, {
            bones: boneList,
            morphTargets: Array.from(morphSet),
          });
        }

        const face = findFaceCenter(root, faceMeshes);

        const captureBone = (name) => {
          const bone = root.getObjectByName(name);
          if (!bone) return null;
          const parentQuat = new THREE.Quaternion();
          if (bone.parent) {
            bone.parent.getWorldQuaternion(parentQuat);
          }
          return {
            bone,
            baseQuat: bone.quaternion.clone(),
            parentInvQuat: parentQuat.clone().invert(),
          };
        };

        if (mountGroup) {
          mountGroup.clear();
          mountGroup.add(root);
        }

        rigRef.current = {
          root,
          face,
          faceMeshes,
          morphSet,
          bones: {
            head: captureBone('Head'),
            neck: captureBone('Bip01_Neck'),
            spine2: captureBone('Bip01_Spine2'),
            leftEye: captureBone('Bip01_LEye'),
            rightEye: captureBone('Bip01_REye'),
          },
        };

        setFaceCenterPos([face.x, face.y, face.z]);
        applyCameraFraming(
          threeCtxRef.current?.camera,
          face,
          size.width,
          size.height
        );
        onReady?.();
      },
      undefined,
      (error) => {
        if (!cancelled) {
          onLoadError?.(error);
        }
      }
    );

    return () => {
      cancelled = true;
      rigRef.current = null;
      if (mountGroup) mountGroup.clear();
      if (currentScene) {
        disposeObject(currentScene);
      }
    };
  }, [personaId, threeCtxRef, size.width, size.height, onReady, onLoadError]);

  // Responsive head-and-shoulders framing on container resize (360px / 768px / 1280px)
  useEffect(() => {
    const face = rigRef.current?.face;
    if (!face) return;
    applyCameraFraming(threeCtxRef.current?.camera, face, size.width, size.height);
  }, [threeCtxRef, size.width, size.height]);

  const tempWorldAxis = useMemo(() => new THREE.Vector3(), []);
  const tempQuatYaw = useMemo(() => new THREE.Quaternion(), []);
  const tempQuatPitch = useMemo(() => new THREE.Quaternion(), []);
  const worldUp = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const worldRight = useMemo(() => new THREE.Vector3(1, 0, 0), []);

  useFrame((state, delta) => {
    const rig = rigRef.current;
    if (!rig) return;
    const dt = Math.min(delta, 0.05);
    const dtMs = dt * 1000;
    const t = state.clock.elapsedTime;
    const anim = animRef.current;

    const { faceMeshes, morphSet, bones } = rig;

    const setMorphSmooth = (name, targetVal, tauMs) => {
      if (!morphSet.has(name)) return;
      const cur = anim.morphCurrent[name] ?? 0;
      const alpha = tauMs <= 0 ? 1 : 1 - Math.exp(-dtMs / tauMs);
      const next = THREE.MathUtils.lerp(cur, targetVal, alpha);
      anim.morphCurrent[name] = next;
      for (const mesh of faceMeshes) {
        const idx = mesh.morphTargetDictionary?.[name];
        const inf = mesh.morphTargetInfluences;
        if (idx !== undefined && inf) inf[idx] = next;
      }
    };

    // 1. Speech lip-sync morphs
    const { weights, energy } = lipSync?.getFrame
      ? lipSync.getFrame(dtMs)
      : { weights: { sil: 1 }, energy: 0 };

    for (const key of VISEME_KEYS) {
      const gain = VISEME_GAIN[key] ?? 1;
      setMorphSmooth(`viseme_${key}`, Math.min(1, (weights[key] ?? 0) * gain), 35);
    }

    const ppWeight = weights.PP ?? 0;
    const vowelOpen = Math.max(
      weights.aa ?? 0,
      weights.E ?? 0,
      weights.I ?? 0,
      weights.O ?? 0,
      weights.U ?? 0
    );
    setMorphSmooth('jawOpen', 0.14 * vowelOpen * (1 - ppWeight), 45);
    setMorphSmooth(
      'mouthFunnel',
      Math.min(1, 1.1 * (weights.O ?? 0) + 0.85 * (weights.U ?? 0) + 0.7 * (weights.CH ?? 0)),
      55
    );
    setMorphSmooth(
      'mouthPucker',
      Math.min(1, 1.05 * (weights.U ?? 0) + 0.65 * (weights.O ?? 0)),
      55
    );
    setMorphSmooth(
      'mouthRollLower',
      Math.min(1, 0.25 * ((weights.FF ?? 0) + (weights.U ?? 0))),
      55
    );
    setMorphSmooth('mouthClose', Math.min(1, 0.28 * ppWeight), 45);
    setMorphSmooth('mouthPressLeft', Math.min(1, 0.35 * ppWeight), 40);
    setMorphSmooth('mouthPressRight', Math.min(1, 0.35 * ppWeight), 40);

    // 2. Procedural blinks
    if (t >= anim.nextBlinkAt) {
      anim.blinkAt = t;
      const minGap = stateMode === 'speaking' || stateMode === 'thinking' ? 1.8 : 2.8;
      const maxGap = stateMode === 'speaking' || stateMode === 'thinking' ? 4.4 : 6.0;
      anim.nextBlinkAt = t + 0.2 + minGap + Math.random() * (maxGap - minGap);
    }
    const blinkProgress = (t - anim.blinkAt) / 0.19;
    const blinkWeight =
      blinkProgress >= 1 || blinkProgress < 0
        ? 0
        : blinkProgress < 0.35
        ? blinkProgress / 0.35
        : 1 - (blinkProgress - 0.35) / 0.65;
    setMorphSmooth('eyeBlinkLeft', blinkWeight, 0);
    setMorphSmooth('eyeBlinkRight', blinkWeight, 0);

    // 3. State expressions (eased ~350-450ms; muted under prefers-reduced-motion)
    const targetBrow = reducedMotion
      ? 0
      : stateMode === 'thinking'
      ? 0.2
      : stateMode === 'listening'
      ? 0.06
      : 0.04;
    setMorphSmooth('browInnerUp', targetBrow, 140);

    const targetSmile = reducedMotion
      ? 0
      : isGreeting && morphSet.has('mouthSmileLeft')
      ? 0.18
      : stateMode === 'listening'
      ? 0.1
      : 0;
    setMorphSmooth('mouthSmileLeft', targetSmile, 160);
    setMorphSmooth('mouthSmileRight', targetSmile, 160);

    // 4. Gaze shift + nods + breathing (disabled under prefers-reduced-motion)
    let desiredHeadYaw = 0;
    let desiredHeadPitch = 0;
    let desiredEyeYaw = 0;
    let desiredEyePitch = 0;
    let desiredBreath = 0;

    if (!reducedMotion) {
      desiredBreath = Math.sin(t * 1.45) * 0.008;

      if (stateMode === 'thinking') {
        if (t >= anim.nextGazeShiftAt) {
          anim.gazeTargetX = anim.gazeTargetX === 0 ? 0.085 : 0;
          anim.gazeTargetY = anim.gazeTargetY === 0 ? -0.045 : 0;
          anim.nextGazeShiftAt = t + (anim.gazeTargetX === 0 ? 1.4 : 2.1);
        }
        desiredHeadYaw = anim.gazeTargetX;
        desiredHeadPitch = anim.gazeTargetY;
        desiredEyeYaw = anim.gazeTargetX * 0.65;
        desiredEyePitch = anim.gazeTargetY * 0.65;
      } else {
        anim.gazeTargetX = 0;
        anim.gazeTargetY = 0;
        anim.nextGazeShiftAt = t + 0.5;

        if (isGreeting) {
          desiredHeadPitch = Math.sin(Math.min(1, t) * Math.PI) * 0.045;
        } else if (stateMode === 'speaking') {
          const phrasePulse = Math.max(0, Math.sin(t * 2.1)) * energy;
          desiredHeadPitch = phrasePulse * 0.035;
          desiredHeadYaw = Math.sin(t * 0.9) * 0.02;
        } else if (stateMode === 'listening') {
          if (t >= anim.nextNodAt) {
            anim.nodPulseUntil = t + 0.75;
            anim.nextNodAt = t + 4.0 + Math.random() * 3.0;
          }
          if (t < anim.nodPulseUntil) {
            const nodP = 1 - (anim.nodPulseUntil - t) / 0.75;
            desiredHeadPitch = Math.sin(nodP * Math.PI) * 0.048;
          }
          desiredHeadYaw = Math.sin(t * 0.45) * 0.015;
        }
      }
    }

    const boneAlpha = 1 - Math.exp(-dtMs / 135);
    anim.headYaw = THREE.MathUtils.lerp(anim.headYaw, desiredHeadYaw, boneAlpha);
    anim.headPitch = THREE.MathUtils.lerp(anim.headPitch, desiredHeadPitch, boneAlpha);
    anim.eyeYaw = THREE.MathUtils.lerp(anim.eyeYaw, desiredEyeYaw, boneAlpha);
    anim.eyePitch = THREE.MathUtils.lerp(anim.eyePitch, desiredEyePitch, boneAlpha);
    anim.breathOffset = THREE.MathUtils.lerp(anim.breathOffset, desiredBreath, boneAlpha);

    setMorphSmooth('eyeLookOutLeft', reducedMotion ? 0 : Math.max(0, anim.eyeYaw * 3.2), 160);
    setMorphSmooth('eyeLookInRight', reducedMotion ? 0 : Math.max(0, anim.eyeYaw * 3.2), 160);
    setMorphSmooth('eyeLookUpLeft', reducedMotion ? 0 : Math.max(0, -anim.eyePitch * 3.5), 160);
    setMorphSmooth('eyeLookUpRight', reducedMotion ? 0 : Math.max(0, -anim.eyePitch * 3.5), 160);

    const applyWorldDelta = (entry, yawRad, pitchRad) => {
      if (!entry) return;
      entry.bone.quaternion.copy(entry.baseQuat);
      if (Math.abs(yawRad) > 1e-5) {
        tempWorldAxis.copy(worldUp).applyQuaternion(entry.parentInvQuat).normalize();
        tempQuatYaw.setFromAxisAngle(tempWorldAxis, yawRad);
        entry.bone.quaternion.premultiply(tempQuatYaw);
      }
      if (Math.abs(pitchRad) > 1e-5) {
        tempWorldAxis.copy(worldRight).applyQuaternion(entry.parentInvQuat).normalize();
        tempQuatPitch.setFromAxisAngle(tempWorldAxis, pitchRad);
        entry.bone.quaternion.premultiply(tempQuatPitch);
      }
    };

    applyWorldDelta(bones.neck, anim.headYaw * 0.35, anim.headPitch * 0.35);
    applyWorldDelta(bones.head, anim.headYaw * 0.65, anim.headPitch * 0.65);
    applyWorldDelta(bones.leftEye, anim.eyeYaw, anim.eyePitch);
    applyWorldDelta(bones.rightEye, anim.eyeYaw, anim.eyePitch);
    applyWorldDelta(bones.spine2, 0, anim.breathOffset);
  });

  const [fx, fy, fz] = faceCenterPos;

  return (
    <>
      <directionalLight
        position={[fx - 0.85, fy + 0.55, fz + 1.35]}
        intensity={1.75}
        color={0xfff3e8}
      />
      <directionalLight
        position={[fx + 0.95, fy + 0.15, fz + 1.0]}
        intensity={0.75}
        color={0xe5efff}
      />
      <directionalLight
        position={[fx + 0.1, fy + 0.6, fz - 1.1]}
        intensity={0.85}
        color={0xdbeafe}
      />
      <ambientLight intensity={0.25} />
      <group ref={mountGroupRef} />
    </>
  );
}

export default function InterviewerAvatar({
  personaId = 'female',
  name = 'Sarah',
  stateMode = 'listening',
  isGreeting = false,
  lipSync,
  ringClass = 'border-line',
}) {
  const [webglOk] = useState(() => hasWebGLSupport());
  const [statusInfo, setStatusInfo] = useState({ personaId, status: 'loading' });
  const [isHidden, setIsHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const threeCtxRef = useRef(null);
  const contextLostCleanupRef = useRef(null);

  const loading = statusInfo.personaId !== personaId || statusInfo.status === 'loading';
  const failed = statusInfo.personaId === personaId && statusInfo.status === 'error';

  useEffect(() => {
    const onVisibility = () => setIsHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    return () => {
      contextLostCleanupRef.current?.();
      contextLostCleanupRef.current = null;
      threeCtxRef.current = null;
    };
  }, []);

  const fallbackPortrait = (
    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
      <div
        className={`w-28 h-28 rounded-full border-2 bg-panel-2 flex items-center justify-center transition-colors ${ringClass}`}
      >
        <span className="font-mono text-3xl font-bold text-ink">
          {name.charAt(0)}
        </span>
      </div>
      <p className="font-mono text-[11px] text-muted mt-3">
        3d unavailable · monogram mode
      </p>
    </div>
  );

  if (!webglOk || failed) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        {fallbackPortrait}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full rounded-xl overflow-hidden border-2 bg-panel-2 transition-colors ${ringClass}`}
    >
      {loading && (
        <div className="absolute inset-0 z-10 p-4 flex flex-col items-center justify-center gap-3 bg-panel-2">
          <Skeleton className="w-32 h-32 rounded-full" />
          <Skeleton className="w-40 h-4" />
        </div>
      )}

      <AvatarErrorBoundary
        fallback={fallbackPortrait}
        onError={() => {
          setStatusInfo({ personaId, status: 'error' });
        }}
      >
        <Canvas
          dpr={[1, 1.5]}
          shadows={false}
          frameloop={isHidden ? 'never' : 'always'}
          camera={{ fov: CAMERA_FOV_DEG, near: 0.05, far: 10 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl, scene, camera }) => {
            threeCtxRef.current = { gl, scene, camera };
            contextLostCleanupRef.current?.();
            const domEl = gl.domElement;
            const onLost = (e) => {
              e.preventDefault();
              setStatusInfo({ personaId, status: 'error' });
            };
            domEl.addEventListener('webglcontextlost', onLost);
            contextLostCleanupRef.current = () => domEl.removeEventListener('webglcontextlost', onLost);

            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 0.95;
            gl.outputColorSpace = THREE.SRGBColorSpace;
          }}
        >
          <AvatarStageScene
            personaId={personaId}
            stateMode={stateMode === 'ready' ? 'listening' : stateMode}
            isGreeting={isGreeting}
            lipSync={lipSync}
            reducedMotion={reducedMotion}
            threeCtxRef={threeCtxRef}
            onReady={() => setStatusInfo({ personaId, status: 'ready' })}
            onLoadError={() => setStatusInfo({ personaId, status: 'error' })}
          />
        </Canvas>
      </AvatarErrorBoundary>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, transparent 48%, rgb(var(--ide-canvas) / 0.65) 100%)',
        }}
      />
    </div>
  );
}
