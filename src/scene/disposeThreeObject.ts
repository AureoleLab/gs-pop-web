import * as THREE from 'three';

type DisposableMaterial = THREE.Material & {
  [key: string]: unknown;
};

function disposeMaterialTextures(material: DisposableMaterial) {
  for (const value of Object.values(material)) {
    if (value instanceof THREE.Texture) {
      value.dispose();
    }
  }
}

export function disposeThreeObject(object: THREE.Object3D) {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;

    if (mesh.geometry) {
      mesh.geometry.dispose();
    }

    const material = mesh.material;

    if (Array.isArray(material)) {
      for (const item of material) {
        disposeMaterialTextures(item as DisposableMaterial);
        item.dispose();
      }
      return;
    }

    if (material) {
      disposeMaterialTextures(material as DisposableMaterial);
      material.dispose();
    }
  });
}
