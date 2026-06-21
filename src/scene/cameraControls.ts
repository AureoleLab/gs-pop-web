import * as THREE from 'three';
import type { PerspectiveCamera } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type NavigationMode = 'orbit' | 'fly';

export type NavigationSettings = {
  readonly mode: NavigationMode;
  readonly moveSpeed: number;
  readonly lookSpeed: number;
};

export const DEFAULT_NAVIGATION_SETTINGS: NavigationSettings = {
  mode: 'orbit',
  moveSpeed: 4,
  lookSpeed: 0.0026,
};

export type CameraControlsController = {
  readonly orbit: OrbitControls;
  setNavigationSettings: (settings: Partial<NavigationSettings>) => void;
  resetCamera: () => void;
  update: (deltaSeconds: number) => void;
  dispose: () => void;
};

const INITIAL_CAMERA_POSITION = new THREE.Vector3(4, 3, 5);
const INITIAL_ORBIT_TARGET = new THREE.Vector3(0, 0.6, 0);

export function createCameraControls(
  camera: PerspectiveCamera,
  domElement: HTMLElement,
): CameraControlsController {
  const orbit = new OrbitControls(camera, domElement);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.08;
  orbit.target.copy(INITIAL_ORBIT_TARGET);
  orbit.update();

  let settings: NavigationSettings = { ...DEFAULT_NAVIGATION_SETTINGS };
  const pressedKeys = new Set<string>();
  let rightMouseLooking = false;
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const direction = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  const setOrbitEnabled = () => {
    orbit.enabled = settings.mode === 'orbit';
    domElement.style.cursor = settings.mode === 'fly' ? 'crosshair' : '';
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (settings.mode !== 'fly' || isEditableTarget(event.target)) {
      return;
    }
    pressedKeys.add(event.code);
  };

  const onKeyUp = (event: KeyboardEvent) => {
    pressedKeys.delete(event.code);
  };

  const onContextMenu = (event: MouseEvent) => {
    if (settings.mode === 'fly') {
      event.preventDefault();
    }
  };

  const onPointerDown = (event: PointerEvent) => {
    if (settings.mode !== 'fly' || event.button !== 2) {
      return;
    }
    rightMouseLooking = true;
    domElement.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  const onPointerUp = (event: PointerEvent) => {
    if (event.button === 2) {
      rightMouseLooking = false;
      if (domElement.hasPointerCapture(event.pointerId)) {
        domElement.releasePointerCapture(event.pointerId);
      }
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    if (settings.mode !== 'fly') {
      return;
    }

    if (!rightMouseLooking && document.pointerLockElement !== domElement) {
      return;
    }

    rotateCamera(event.movementX, event.movementY);
  };

  const onDoubleClick = () => {
    if (settings.mode === 'fly') {
      void domElement.requestPointerLock();
    }
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  domElement.addEventListener('contextmenu', onContextMenu);
  domElement.addEventListener('pointerdown', onPointerDown);
  domElement.addEventListener('pointerup', onPointerUp);
  domElement.addEventListener('pointermove', onPointerMove);
  domElement.addEventListener('dblclick', onDoubleClick);
  setOrbitEnabled();

  return {
    orbit,
    setNavigationSettings: (nextSettings) => {
      settings = {
        ...settings,
        ...nextSettings,
      };
      setOrbitEnabled();
      if (settings.mode === 'orbit' && document.pointerLockElement === domElement) {
        document.exitPointerLock();
      }
    },
    resetCamera: () => {
      camera.position.copy(INITIAL_CAMERA_POSITION);
      camera.rotation.set(0, 0, 0);
      orbit.target.copy(INITIAL_ORBIT_TARGET);
      orbit.update();
    },
    update: (deltaSeconds) => {
      if (settings.mode === 'orbit') {
        orbit.update();
        return;
      }

      updateFlyPosition(deltaSeconds);
    },
    dispose: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      domElement.removeEventListener('contextmenu', onContextMenu);
      domElement.removeEventListener('pointerdown', onPointerDown);
      domElement.removeEventListener('pointerup', onPointerUp);
      domElement.removeEventListener('pointermove', onPointerMove);
      domElement.removeEventListener('dblclick', onDoubleClick);
      if (document.pointerLockElement === domElement) {
        document.exitPointerLock();
      }
      orbit.dispose();
      domElement.style.cursor = '';
    },
  };

  function rotateCamera(movementX: number, movementY: number) {
    euler.setFromQuaternion(camera.quaternion);
    euler.y -= movementX * settings.lookSpeed;
    euler.x -= movementY * settings.lookSpeed;
    euler.x = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, euler.x));
    camera.quaternion.setFromEuler(euler);
  }

  function updateFlyPosition(deltaSeconds: number) {
    const speedMultiplier = pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight') ? 3 : 1;
    const distance = settings.moveSpeed * speedMultiplier * Math.min(deltaSeconds, 0.08);
    direction.set(0, 0, 0);

    if (pressedKeys.has('KeyW')) direction.z -= 1;
    if (pressedKeys.has('KeyS')) direction.z += 1;
    if (pressedKeys.has('KeyA')) direction.x -= 1;
    if (pressedKeys.has('KeyD')) direction.x += 1;
    if (pressedKeys.has('KeyQ')) direction.y -= 1;
    if (pressedKeys.has('KeyE')) direction.y += 1;

    if (direction.lengthSq() === 0) {
      return;
    }

    direction.normalize();
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    camera.position.addScaledVector(forward, -direction.z * distance);
    camera.position.addScaledVector(right, direction.x * distance);
    camera.position.addScaledVector(up, direction.y * distance);
  }
}

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;
}
