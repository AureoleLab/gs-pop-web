import * as THREE from 'three';

export function createPlaceholderScene() {
  const group = new THREE.Group();
  group.name = 'Phase0PlaceholderScene';

  const grid = new THREE.GridHelper(8, 16, 0x607080, 0x2d3742);
  grid.name = 'Phase0PlaceholderGrid';
  group.add(grid);

  const axes = new THREE.AxesHelper(2);
  axes.name = 'Phase0PlaceholderAxes';
  axes.position.y = 0.01;
  group.add(axes);

  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.9, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x4ea5ff, roughness: 0.55, metalness: 0.1 }),
  );
  cube.name = 'Phase0PlaceholderCube';
  cube.position.set(-0.8, 0.55, 0);
  group.add(cube);

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 32, 16),
    new THREE.MeshStandardMaterial({ color: 0xffc857, roughness: 0.5, metalness: 0.05 }),
  );
  sphere.name = 'Phase0PlaceholderSphere';
  sphere.position.set(0.8, 0.55, 0.2);
  group.add(sphere);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
  group.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2);
  keyLight.position.set(4, 6, 3);
  group.add(keyLight);

  return group;
}
