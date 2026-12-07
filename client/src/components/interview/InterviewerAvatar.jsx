import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCcw } from 'lucide-react';
import { Button, Skeleton } from '../ui';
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

// Quick-tuning camera constants for head-and-shoulders framing:
// - FRAMING_HEAD_MULTIPLIER: controls visible vertical height (multiples of head height) and, with CAMERA_FOV_DEG, camera distance
// - EYE_LINE_FROM_TOP: controls vertical eye placement (fraction from top of the stage, shifting the lookAt target)
// - CAMERA_FOV_DEG: vertical field of view in degrees (tighter FOV flattens perspective and increases camera distance)
const FRAMING_HEAD_MULTIPLIER = 2.7;
const EYE_LINE_FROM_TOP = 0.32;
const CAMERA_FOV_DEG = 32;
const LOAD_TIMEOUT_MS = 8000;
const DEFAULT_MODEL_HEIGHT_M = 1.7;

function readNonSkinnedHeight(root) {
  const box = new THREE.Box3();
  const temp = new THREE.Box3();
  root.traverse((child) => {
    if (child.isMesh && !child.isSkinnedMesh && child.geometry) {
      child.geometry.computeBoundingBox();
      if (child.geometry.boundingBox) {
        temp.copy(child.geometry.boundingBox).applyMatrix4(child.matrixWorld);
        box.union(temp);
      }
    }
  });
  if (!box.isEmpty()) {
    return Math.max(0.5, box.max.y - box.min.y);
  }
  return DEFAULT_MODEL_HEIGHT_M;
}

function isDebugCamEnabled() {
  return (
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('debugCam') === '1'
  );
}

/**
 * Frames the character head-and-shoulders cleanly using bone world positions
 * (never relying on Box3.setFromObject for skinned meshes).
 */
function frameHeadAndShoulders(root, camera, size) {
  if (!root || !camera) return null;
  root.updateMatrixWorld(true);

  const headBone = root.getObjectByName('Head');
  const neckBone = root.getObjectByName('Bip01_Neck') || root.getObjectByName('Neck');
  const pelvisBone = root.getObjectByName('Bip01_Pelvis') || root.getObjectByName('Pelvis');
  const leftFootBone = root.getObjectByName('Bip01_L_Foot') || root.getObjectByName('LeftFoot');
  const rightFootBone = root.getObjectByName('Bip01_R_Foot') || root.getObjectByName('RightFoot');
  const leftEyeBone = root.getObjectByName('Bip01_LEye');
  const rightEyeBone = root.getObjectByName('Bip01_REye');
  const leftShoulderBone = root.getObjectByName('Bip01_L_UpperArm');
  const rightShoulderBone = root.getObjectByName('Bip01_R_UpperArm');

  const headWorld = headBone
    ? headBone.getWorldPosition(new THREE.Vector3())
    : null;
  const neckWorld = neckBone
    ? neckBone.getWorldPosition(new THREE.Vector3())
    : null;
  const pelvisWorld = pelvisBone
    ? pelvisBone.getWorldPosition(new THREE.Vector3())
    : null;

  let modelHeight = DEFAULT_MODEL_HEIGHT_M;
  if (headWorld && (leftFootBone || rightFootBone)) {
    const footPos = (leftFootBone || rightFootBone).getWorldPosition(new THREE.Vector3());
    // Head bone sits at skull base (~88% of total stature; ankle bone sits ~5.5% above sole)
    modelHeight = Math.max(0.8, (headWorld.y - footPos.y) / 0.82);
  } else if (!headWorld && !neckWorld) {
    modelHeight = readNonSkinnedHeight(root);
  }

  // Head position: Head bone -> Neck bone -> 87% of model height
  const anchorHead = headWorld
    ? headWorld.clone()
    : neckWorld
    ? neckWorld.clone().add(new THREE.Vector3(0, modelHeight * 0.038, 0))
    : new THREE.Vector3(0, modelHeight * 0.87, 0);

  // Determine exact eye level for straight-ahead camera elevation
  let eyePos;
  if (leftEyeBone && rightEyeBone) {
    const le = leftEyeBone.getWorldPosition(new THREE.Vector3());
    const re = rightEyeBone.getWorldPosition(new THREE.Vector3());
    eyePos = le.add(re).multiplyScalar(0.5);
  } else {
    eyePos = anchorHead.clone().add(new THREE.Vector3(0, modelHeight * 0.048, 0));
  }

  // Head-to-pelvis distance & anthropometry-scaled head height (~13% of stature)
  const headToPelvis = pelvisWorld
    ? Math.max(modelHeight * 0.25, anchorHead.y - pelvisWorld.y)
    : modelHeight * 0.38;
  const headHeight = THREE.MathUtils.clamp(headToPelvis * 0.35, 0.18, 0.28);

  // Shoulder span guard so narrow portrait viewports (e.g. 360px phone) never crop shoulders
  let minShoulderSpan = modelHeight * 0.29;
  if (leftShoulderBone && rightShoulderBone) {
    const ls = leftShoulderBone.getWorldPosition(new THREE.Vector3());
    const rs = rightShoulderBone.getWorldPosition(new THREE.Vector3());
    minShoulderSpan = Math.max(minShoulderSpan, ls.distanceTo(rs) * 1.38);
  }

  const width = Math.max(1, size?.width || 1);
  const height = Math.max(1, size?.height || 1);
  const aspect = Math.max(0.45, width / height);
  const halfV = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV_DEG / 2));

  // Distance derived from FRAMING_HEAD_MULTIPLIER * headHeight, expanded for narrow aspects so shoulders stay unclipped
  const visibleHeight = Math.max(
    headHeight * FRAMING_HEAD_MULTIPLIER,
    minShoulderSpan / aspect
  );
  const distance = visibleHeight / (2 * halfV);

  // Place camera target below eye level so eyes align at EYE_LINE_FROM_TOP (~32% from top)
  const target = new THREE.Vector3(
    anchorHead.x,
    eyePos.y - (0.5 - EYE_LINE_FROM_TOP) * visibleHeight,
    anchorHead.z
  );

  camera.fov = CAMERA_FOV_DEG;
  camera.aspect = aspect;
  camera.near = Math.max(0.02, modelHeight * 0.03);
  camera.far = Math.max(10, distance + modelHeight * 4);
  camera.position.set(anchorHead.x, eyePos.y, anchorHead.z + distance);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);

  return {
    target,
    eyePos,
    headWorld: anchorHead,
    neckWorld,
    visibleHeight,
    distance,
    aspect,
  };
}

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

export class AvatarErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('[InterviewerAvatar] Scene error caught by ErrorBoundary:', error);
    this.props.onError?.(error);
  }

  render() {
    if (this.state.hasError) {
      return typeof this.props.fallback === 'function'
        ? this.props.fallback(() => this.setState({ hasError: false }))
        : this.props.fallback || null;
    }
    return this.props.children;
  }
}

function AvatarStageScene({
  personaId,
  retryCount,
  stateMode,
  isGreeting,
  lipSync,
  reducedMotion,
  canvasReady,
  threeCtxRef,
  onReady,
  onFirstFrame,
  onLoadError,
}) {
  const size = useThree((state) => state.size);
  const mountGroupRef = useRef(null);
  const rigRef = useRef(null);
  const firstFrameEmittedRef = useRef(false);
  const [faceCenterPos, setFaceCenterPos] = useState([0, 1.55, 0]);
  const [debugPoints, setDebugPoints] = useState(null);

  const sizeRef = useRef({ width: size.width, height: size.height });
  useEffect(() => {
    sizeRef.current = { width: size.width, height: size.height };
  }, [size.width, size.height]);

  const onReadyRef = useRef(onReady);
  const onFirstFrameRef = useRef(onFirstFrame);
  const onLoadErrorRef = useRef(onLoadError);
  useEffect(() => {
    onReadyRef.current = onReady;
    onFirstFrameRef.current = onFirstFrame;
    onLoadErrorRef.current = onLoadError;
  }, [onReady, onFirstFrame, onLoadError]);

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

  // Self-contained RoomEnvironment (initialized deterministically once Canvas onCreated sets threeCtxRef)
  useEffect(() => {
    if (!canvasReady) return undefined;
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
  }, [canvasReady, threeCtxRef]);

  // Load local meshopt-compressed GLB when personaId or retryCount changes (never on speaking/resize)
  useEffect(() => {
    if (!canvasReady) return undefined;
    let cancelled = false;
    firstFrameEmittedRef.current = false;
    const modelUrl = MODEL_PATHS[personaId] || MODEL_PATHS.female;
    const mountGroup = mountGroupRef.current;
    let currentScene = null;

    const loadAvatar = async () => {
      try {
        if (import.meta.env.DEV) {
          console.info(`[InterviewerAvatar] Requesting GLB: ${modelUrl} (persona=${personaId})`);
        }

        // Wait for inline Meshopt WASM decoder to finish instantiating cleanly
        if (MeshoptDecoder.ready) {
          await MeshoptDecoder.ready;
        }
        if (cancelled) return;

        // Verify local file availability and binary glTF header (guards against SPA index.html rewrites)
        const probeRes = await fetch(modelUrl);
        if (!probeRes.ok) {
          throw new Error(`Failed to fetch ${modelUrl}: HTTP ${probeRes.status}`);
        }
        const contentType = probeRes.headers.get('content-type') || '';
        const arrayBuffer = await probeRes.arrayBuffer();
        const headerMagic = String.fromCharCode(...new Uint8Array(arrayBuffer, 0, Math.min(4, arrayBuffer.byteLength)));

        if (import.meta.env.DEV) {
          console.info(
            `[InterviewerAvatar] Fetched ${modelUrl} status=${probeRes.status} content-type=${contentType} bytes=${arrayBuffer.byteLength} magic=${JSON.stringify(headerMagic)}`
          );
        }

        if (headerMagic !== 'glTF') {
          throw new Error(
            `Invalid GLB header for ${modelUrl} (content-type: ${contentType}, header: ${JSON.stringify(headerMagic)})`
          );
        }

        if (cancelled) return;

        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        if (import.meta.env.DEV) {
          console.info('[InterviewerAvatar] MeshoptDecoder registered on GLTFLoader, supported=', MeshoptDecoder.supported);
        }

        loader.parse(
          arrayBuffer,
          '/models/',
          (gltf) => {
            if (cancelled) {
              disposeObject(gltf.scene);
              return;
            }
            try {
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
                console.info(`[InterviewerAvatar] GLTFLoader parsed ${modelUrl}`, {
                  bones: boneList.length,
                  morphTargets: morphSet.size,
                });
              }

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
              root.updateMatrixWorld(true);

              const framed = frameHeadAndShoulders(
                root,
                threeCtxRef.current?.camera,
                sizeRef.current
              );
              const faceLightCenter = framed?.eyePos || framed?.headWorld || new THREE.Vector3(0, 1.55, 0);

              rigRef.current = {
                root,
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

              setFaceCenterPos([faceLightCenter.x, faceLightCenter.y, faceLightCenter.z]);
              if (isDebugCamEnabled() && framed) {
                setDebugPoints({
                  head: framed.headWorld?.toArray() || null,
                  neck: framed.neckWorld?.toArray() || null,
                });
                const cam = threeCtxRef.current?.camera;
                console.info('[InterviewerAvatar][debugCam]', {
                  modelUrl,
                  headWorld: framed.headWorld?.toArray(),
                  neckWorld: framed.neckWorld?.toArray(),
                  eyePos: framed.eyePos?.toArray(),
                  target: framed.target?.toArray(),
                  cameraPos: cam?.position?.toArray(),
                  fov: cam?.fov,
                  aspect: cam?.aspect,
                });
              } else {
                setDebugPoints(null);
              }
              onReadyRef.current?.();
            } catch (setupError) {
              console.error(`[InterviewerAvatar] Scene setup failed for ${modelUrl}:`, setupError);
              onLoadErrorRef.current?.(setupError);
            }
          },
          (parseError) => {
            if (!cancelled) {
              console.error(`[InterviewerAvatar] GLTFLoader parse failed for ${modelUrl}:`, parseError);
              onLoadErrorRef.current?.(parseError);
            }
          }
        );
      } catch (err) {
        if (!cancelled) {
          console.error(`[InterviewerAvatar] Model load failed for ${modelUrl}:`, err);
          onLoadErrorRef.current?.(err);
        }
      }
    };

    loadAvatar();

    return () => {
      cancelled = true;
      rigRef.current = null;
      if (mountGroup) mountGroup.clear();
      if (currentScene) {
        disposeObject(currentScene);
      }
    };
  }, [personaId, retryCount, canvasReady, threeCtxRef]);

  // Responsive head-and-shoulders framing on container resize (360px / 768px / 1280px)
  useEffect(() => {
    const root = rigRef.current?.root;
    const camera = threeCtxRef.current?.camera;
    if (!root || !camera) return;
    frameHeadAndShoulders(root, camera, { width: size.width, height: size.height });
  }, [threeCtxRef, canvasReady, size.width, size.height]);

  const tempWorldAxis = useMemo(() => new THREE.Vector3(), []);
  const tempQuatYaw = useMemo(() => new THREE.Quaternion(), []);
  const tempQuatPitch = useMemo(() => new THREE.Quaternion(), []);
  const worldUp = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const worldRight = useMemo(() => new THREE.Vector3(1, 0, 0), []);

  useFrame((state, delta) => {
    const rig = rigRef.current;
    if (!rig) return;

    if (!firstFrameEmittedRef.current) {
      firstFrameEmittedRef.current = true;
      if (import.meta.env.DEV) {
        console.info('[InterviewerAvatar] First rendered frame executed with loaded rig');
      }
      onFirstFrameRef.current?.();
    }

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

    // 3. State expressions (eased ~350-450ms; off under prefers-reduced-motion)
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
      {isDebugCamEnabled() && debugPoints?.head && (
        <mesh position={debugPoints.head} renderOrder={999}>
          <sphereGeometry args={[0.015, 16, 16]} />
          <meshBasicMaterial color="#00ffff" depthTest={false} />
        </mesh>
      )}
      {isDebugCamEnabled() && debugPoints?.neck && (
        <mesh position={debugPoints.neck} renderOrder={999}>
          <sphereGeometry args={[0.015, 16, 16]} />
          <meshBasicMaterial color="#facc15" depthTest={false} />
        </mesh>
      )}
    </>
  );
}

export function MonogramFallback({ name = 'Sarah', ringClass = 'border-line', notice, onRetry }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
      <div
        className={`w-28 h-28 rounded-full border-2 bg-panel-2 flex items-center justify-center transition-colors ${ringClass}`}
      >
        <span className="font-mono text-3xl font-bold text-ink">
          {name.charAt(0)}
        </span>
      </div>
      {notice && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="font-mono text-[11px] text-muted">{notice}</span>
          {onRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={RotateCcw}
              onClick={onRetry}
            >
              Retry
            </Button>
          )}
        </div>
      )}
    </div>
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
  const [webglOk] = useState(() => {
    const ok = hasWebGLSupport();
    if (!ok) console.error('[InterviewerAvatar] WebGL unavailable in this browser/context');
    return ok;
  });
  const [retryCount, setRetryCount] = useState(0);
  const [canvasReady, setCanvasReady] = useState(false);
  const [statusInfo, setStatusInfo] = useState({
    personaId,
    retryCount: 0,
    status: 'loading', // 'loading' | 'ready' | 'error'
    firstFrame: false,
  });

  // Always start as 'always' (isHidden = false), then re-check after mount
  const [isHidden, setIsHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const threeCtxRef = useRef(null);
  const contextLostCleanupRef = useRef(null);
  const firstFrameRef = useRef(false);
  const timeoutRef = useRef(null);

  const isCurrentAttempt =
    statusInfo.personaId === personaId && statusInfo.retryCount === retryCount;
  const loading = !isCurrentAttempt || statusInfo.status === 'loading';
  const failed = isCurrentAttempt && statusInfo.status === 'error';
  const renderedFirstFrame = isCurrentAttempt && statusInfo.firstFrame;

  useEffect(() => {
    const syncVisibility = () => setIsHidden(document.hidden);
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => document.removeEventListener('visibilitychange', syncVisibility);
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  // 8-second safety net: if model has not rendered its first frame, switch to simple fallback
  useEffect(() => {
    firstFrameRef.current = false;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (!webglOk || failed || renderedFirstFrame) return undefined;
    timeoutRef.current = setTimeout(() => {
      if (firstFrameRef.current) return;
      console.error(
        `[InterviewerAvatar] Load timeout (${LOAD_TIMEOUT_MS}ms): avatar did not render first frame for persona=${personaId}`
      );
      setStatusInfo({
        personaId,
        retryCount,
        status: 'error',
        firstFrame: false,
      });
    }, LOAD_TIMEOUT_MS);
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [webglOk, failed, renderedFirstFrame, personaId, retryCount]);

  useEffect(() => {
    return () => {
      contextLostCleanupRef.current?.();
      contextLostCleanupRef.current = null;
      threeCtxRef.current = null;
    };
  }, []);

  const handleReady = useCallback(() => {
    if (import.meta.env.DEV) {
      console.info(`[InterviewerAvatar] Skeleton hidden for persona=${personaId}`);
    }
    setStatusInfo((prev) => ({
      personaId,
      retryCount,
      status: 'ready',
      firstFrame: prev.personaId === personaId && prev.retryCount === retryCount ? prev.firstFrame : false,
    }));
  }, [personaId, retryCount]);

  const handleFirstFrame = useCallback(() => {
    firstFrameRef.current = true;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setStatusInfo((prev) => ({
      personaId,
      retryCount,
      status: prev.status === 'error' ? 'error' : 'ready',
      firstFrame: true,
    }));
  }, [personaId, retryCount]);

  const handleLoadError = useCallback(() => {
    setStatusInfo({
      personaId,
      retryCount,
      status: 'error',
      firstFrame: false,
    });
  }, [personaId, retryCount]);

  const handleRetry = useCallback(() => {
    setCanvasReady(false);
    setRetryCount((c) => {
      const next = c + 1;
      setStatusInfo({ personaId, retryCount: next, status: 'loading', firstFrame: false });
      return next;
    });
  }, [personaId]);

  if (!webglOk || failed) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <MonogramFallback
          name={name}
          ringClass={ringClass}
          notice="3d unavailable, using simple view"
          onRetry={webglOk ? handleRetry : undefined}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full rounded-xl overflow-hidden border-2 bg-panel-2 transition-colors ${ringClass}`}
    >
      {loading && (
        <div
          data-avatar-skeleton="true"
          className="absolute inset-0 z-10 p-4 flex flex-col items-center justify-center gap-3 bg-panel-2"
        >
          <Skeleton className="w-32 h-32 rounded-full" />
          <Skeleton className="w-40 h-4" />
        </div>
      )}

      <AvatarErrorBoundary
        fallback={(resetBoundary) => (
          <MonogramFallback
            name={name}
            ringClass={ringClass}
            notice="3d unavailable, using simple view"
            onRetry={() => {
              resetBoundary();
              handleRetry();
            }}
          />
        )}
        onError={handleLoadError}
      >
        <Canvas
          dpr={[1, 1.5]}
          shadows={false}
          frameloop={isHidden ? 'never' : 'always'}
          camera={{ fov: CAMERA_FOV_DEG, near: 0.05, far: 10 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl, scene, camera }) => {
            if (import.meta.env.DEV) {
              const rect = gl.domElement.getBoundingClientRect();
              console.info('[InterviewerAvatar] Canvas mounted', {
                width: rect.width,
                height: rect.height,
              });
            }
            threeCtxRef.current = { gl, scene, camera };
            setCanvasReady(true);

            contextLostCleanupRef.current?.();
            const domEl = gl.domElement;
            const onLost = (e) => {
              e.preventDefault();
              if (!domEl.isConnected) return;
              console.error('[InterviewerAvatar] WebGL context lost');
              handleLoadError();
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
            retryCount={retryCount}
            stateMode={stateMode === 'ready' ? 'listening' : stateMode}
            isGreeting={isGreeting}
            lipSync={lipSync}
            reducedMotion={reducedMotion}
            canvasReady={canvasReady}
            threeCtxRef={threeCtxRef}
            onReady={handleReady}
            onFirstFrame={handleFirstFrame}
            onLoadError={handleLoadError}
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
