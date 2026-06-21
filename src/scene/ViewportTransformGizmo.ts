import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import type {
  ForceFieldState,
  ViewportEditorState,
} from '@/interaction/ViewportGizmoState';
import type { CameraControlsController } from '@/scene/cameraControls';
import type { ModelTransformState, SceneCollectionState } from '@/scene/sceneControls';

export type ViewportTransformUpdate = {
  readonly target: 'model' | 'force-field';
  readonly transform: ModelTransformState;
};

export type ViewportTransformGizmoOptions = {
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly controls: CameraControlsController;
  readonly modelTarget: THREE.Object3D;
  readonly onTransformUpdate?: (update: ViewportTransformUpdate) => void;
};

export class ViewportTransformGizmo {
  readonly forceFieldRoot = new THREE.Group();
  private readonly transformControls: TransformControls;
  private readonly transformControlsHelper: THREE.Object3D;
  private readonly forceFieldVisual = new THREE.Group();
  private viewportEditor: ViewportEditorState | null = null;
  private sceneCollection: SceneCollectionState | null = null;
  private draggingTarget: 'model' | 'force-field' = 'model';
  private attachedTarget: 'model' | 'force-field' | null = null;
  private attachedMode: 'translate' | 'rotate' | 'scale' | null = null;

  constructor(private readonly options: ViewportTransformGizmoOptions) {
    this.forceFieldRoot.name = 'EditorForceFieldRoot';
    this.forceFieldVisual.name = 'EditorForceFieldVisual';
    this.forceFieldRoot.add(this.forceFieldVisual);
    options.scene.add(this.forceFieldRoot);

    this.transformControls = new TransformControls(options.camera, options.renderer.domElement);
    this.transformControlsHelper = this.transformControls.getHelper();
    this.transformControlsHelper.name = 'ViewportTransformControls';
    this.transformControls.setSize(0.85);
    enableTransformControlPickers(this.transformControls);
    options.scene.add(this.transformControlsHelper);

    this.transformControls.addEventListener('dragging-changed', (event) => {
      options.controls.orbit.enabled = !event.value;
      if (!event.value) {
        this.emitTransformUpdate();
      }
    });

    this.transformControls.addEventListener('objectChange', () => {
      this.emitTransformUpdate();
    });
  }

  setViewportEditor(state: ViewportEditorState) {
    this.viewportEditor = state;
    this.applyForceFieldState(state.forceField, state.forceHelperVisible);
    this.updateAttachment();
  }

  setSceneCollection(collection: SceneCollectionState) {
    this.sceneCollection = collection;
    this.updateAttachment();
  }

  setModelTransform(transform: ModelTransformState) {
    if (!this.transformControls.dragging || this.draggingTarget !== 'model') {
      applyModelTransform(this.options.modelTarget, transform);
    }
    this.updateAttachment();
  }

  dispose() {
    this.transformControls.detach();
    this.transformControls.dispose();
    this.options.scene.remove(this.transformControlsHelper);
    this.options.scene.remove(this.forceFieldRoot);
    disposeObject(this.forceFieldRoot);
  }

  private updateAttachment() {
    const state = this.viewportEditor;
    const selectedId = this.sceneCollection?.selectedObjectId ?? 'particle-cloud';
    const mode = state?.transformMode ?? 'none';

    if (!state || mode === 'none' || selectedId === 'camera') {
      if (this.attachedTarget !== null) {
        this.transformControls.detach();
      }
      this.attachedTarget = null;
      this.attachedMode = null;
      this.transformControlsHelper.visible = false;
      return;
    }

    this.transformControlsHelper.visible = true;

    if (selectedId === 'force-field') {
      this.draggingTarget = 'force-field';
      this.attachTransformControls('force-field', mode);
      return;
    }

    this.draggingTarget = 'model';
    this.attachTransformControls('model', mode);
  }

  private attachTransformControls(
    target: 'model' | 'force-field',
    mode: 'translate' | 'rotate' | 'scale',
  ) {
    if (this.transformControls.dragging) {
      return;
    }

    if (this.attachedMode !== mode) {
      this.transformControls.setMode(mode);
      this.attachedMode = mode;
    }

    if (this.attachedTarget === target) {
      return;
    }

    this.transformControls.attach(target === 'force-field' ? this.forceFieldRoot : this.options.modelTarget);
    this.attachedTarget = target;
  }

  private applyForceFieldState(forceField: ForceFieldState, forceHelperVisible: boolean) {
    if (!this.transformControls.dragging || this.draggingTarget !== 'force-field') {
      applyForceFieldTransform(this.forceFieldRoot, forceField);
    }

    this.forceFieldRoot.visible = forceHelperVisible && forceField.visible;
    rebuildForceFieldVisual(this.forceFieldVisual, forceField);
  }

  private emitTransformUpdate() {
    const object = this.draggingTarget === 'force-field' ? this.forceFieldRoot : this.options.modelTarget;
    this.options.onTransformUpdate?.({
      target: this.draggingTarget,
      transform: modelTransformFromObject(object),
    });
  }
}

export function applyModelTransform(object: THREE.Object3D, transform: ModelTransformState) {
  object.position.set(transform.position.x, transform.position.y, transform.position.z);
  object.rotation.set(
    THREE.MathUtils.degToRad(transform.rotationDegrees.x),
    THREE.MathUtils.degToRad(transform.rotationDegrees.y),
    THREE.MathUtils.degToRad(transform.rotationDegrees.z),
  );
  object.scale.set(
    transform.scale.x * transform.uniformScale,
    transform.scale.y * transform.uniformScale,
    transform.scale.z * transform.uniformScale,
  );
}

function applyForceFieldTransform(object: THREE.Object3D, forceField: ForceFieldState) {
  object.position.set(forceField.position.x, forceField.position.y, forceField.position.z);
  object.rotation.set(
    THREE.MathUtils.degToRad(forceField.rotationDegrees.x),
    THREE.MathUtils.degToRad(forceField.rotationDegrees.y),
    THREE.MathUtils.degToRad(forceField.rotationDegrees.z),
  );
  object.scale.set(
    forceField.scale.x * forceField.radius,
    forceField.scale.y * forceField.radius,
    forceField.scale.z * forceField.radius,
  );
}

function modelTransformFromObject(object: THREE.Object3D): ModelTransformState {
  return {
    position: {
      x: roundForUi(object.position.x),
      y: roundForUi(object.position.y),
      z: roundForUi(object.position.z),
    },
    rotationDegrees: {
      x: roundForUi(THREE.MathUtils.radToDeg(object.rotation.x)),
      y: roundForUi(THREE.MathUtils.radToDeg(object.rotation.y)),
      z: roundForUi(THREE.MathUtils.radToDeg(object.rotation.z)),
    },
    scale: {
      x: roundForUi(object.scale.x),
      y: roundForUi(object.scale.y),
      z: roundForUi(object.scale.z),
    },
    uniformScale: 1,
  };
}

function rebuildForceFieldVisual(group: THREE.Group, forceField: ForceFieldState) {
  clearGroup(group);

  const rangeMaterial = new THREE.LineBasicMaterial({
    color: forceField.type === 'wind' ? 0x62c8ff : forceField.type === 'vortex' ? 0xffaa38 : 0xb48cff,
    transparent: true,
    opacity: 0.9,
  });
  const accentMaterial = new THREE.MeshBasicMaterial({
    color: forceField.type === 'wind' ? 0x62c8ff : forceField.type === 'vortex' ? 0xffaa38 : 0xb48cff,
    wireframe: true,
    transparent: true,
    opacity: 0.72,
  });

  if (forceField.type === 'wind') {
    const arrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-0.65, 0, 0), 1.3, 0x62c8ff);
    arrow.name = 'WindDirectionArrow';
    group.add(arrow);
    const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.4, 40, 1, true), accentMaterial);
    cylinder.name = 'WindInfluenceCylinder';
    cylinder.rotation.z = Math.PI / 2;
    group.add(cylinder);
    return;
  }

  if (forceField.type === 'vortex') {
    const ringX = new THREE.Line(new THREE.BufferGeometry().setFromPoints(circlePoints('x')), rangeMaterial);
    const ringY = new THREE.Line(new THREE.BufferGeometry().setFromPoints(circlePoints('y')), rangeMaterial.clone());
    const ringZ = new THREE.Line(new THREE.BufferGeometry().setFromPoints(circlePoints('z')), rangeMaterial.clone());
    group.add(ringX, ringY, ringZ);
    const helix = new THREE.Line(new THREE.BufferGeometry().setFromPoints(helixPoints()), rangeMaterial.clone());
    helix.name = 'VortexHelix';
    group.add(helix);
    return;
  }

  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.72, 32, 16), accentMaterial);
  sphere.name = forceField.type === 'turbulence' ? 'TurbulenceInfluenceSphere' : 'GenericInfluenceSphere';
  group.add(sphere);
  const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(circlePoints('y')), rangeMaterial);
  ring.name = 'ForceFieldRangeRing';
  group.add(ring);
}

function circlePoints(axis: 'x' | 'y' | 'z') {
  const points: THREE.Vector3[] = [];
  for (let index = 0; index <= 96; index += 1) {
    const angle = (index / 96) * Math.PI * 2;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    points.push(
      axis === 'x'
        ? new THREE.Vector3(0, x, y)
        : axis === 'y'
          ? new THREE.Vector3(x, 0, y)
          : new THREE.Vector3(x, y, 0),
    );
  }
  return points;
}

function helixPoints() {
  const points: THREE.Vector3[] = [];
  for (let index = 0; index <= 120; index += 1) {
    const ratio = index / 120;
    const angle = ratio * Math.PI * 6;
    points.push(new THREE.Vector3(Math.cos(angle) * 0.48, ratio * 1.2 - 0.6, Math.sin(angle) * 0.48));
  }
  return points;
}

function clearGroup(group: THREE.Group) {
  for (const child of [...group.children]) {
    group.remove(child);
    disposeObject(child);
  }
}

function disposeObject(object: THREE.Object3D) {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const material = mesh.material;
    if (Array.isArray(material)) {
      material.forEach((item) => item.dispose());
    } else if (material) {
      material.dispose();
    }
  });
}

function enableTransformControlPickers(transformControls: TransformControls) {
  const controlsWithGizmo = transformControls as TransformControls & {
    readonly _gizmo?: {
      readonly picker?: Partial<Record<'translate' | 'rotate' | 'scale', THREE.Object3D>>;
    };
  };

  // Three.js r179 keeps picker groups invisible. Some browser/event paths then never raycast them,
  // so the visual gizmo appears but cannot be dragged. Materials remain invisible; only picking wakes up.
  for (const picker of Object.values(controlsWithGizmo._gizmo?.picker ?? {})) {
    if (picker) {
      picker.visible = true;
    }
  }
}

function roundForUi(value: number) {
  return Math.round(value * 1000) / 1000;
}
