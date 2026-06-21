import * as THREE from 'three';

export class RaycasterSystem {
  readonly raycaster = new THREE.Raycaster();

  setFromCamera(pointer: THREE.Vector2, camera: THREE.Camera) {
    this.raycaster.setFromCamera(pointer, camera);
  }
}
