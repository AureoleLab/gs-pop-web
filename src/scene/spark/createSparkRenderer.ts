import { SparkRenderer } from '@sparkjsdev/spark';
import type * as THREE from 'three';

export function createSparkRenderer(renderer: THREE.WebGLRenderer) {
  return new SparkRenderer({
    renderer,
    minPixelRadius: 0.35,
    maxPixelRadius: 384,
    sortRadial: true,
  });
}
