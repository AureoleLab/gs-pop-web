import { describe, expect, it } from 'vitest';
import {
  clearProjectSnapshot,
  createProjectSnapshot,
  loadProjectSnapshot,
  saveProjectSnapshot,
} from '@/app/persistence/projectPersistence';
import { proceduralParticleGraph } from '@/pop/graph/presets/defaultGraphs';

describe('projectPersistence', () => {
  it('saves, loads, and clears a JSON-safe project snapshot', () => {
    const storage = createMemoryStorage();
    const snapshot = createProjectSnapshot({
      currentGraphDocument: proceduralParticleGraph,
      selectedNodeId: 'gravity',
      activeRenderMode: 'particle',
      particleRenderSettings: {
        pointSize: 2,
        renderStyle: 'gaussianEllipsoid',
        opacity: 0.8,
        alpha: 1,
        colorMode: 'sourceColor',
        depthWrite: false,
        blending: 'normal',
        flowStrength: 0.035,
        flowSpeed: 0.45,
        flowScale: 3,
        flowDirection: 'y',
        flowFieldType: 'vortexTurbulence',
        flowAxis: 'y',
        vortexStrength: 0.012,
        swirlScale: 4,
        axialStrength: 0.004,
        turbulenceStrength: 0.002,
        maxOffsetClamp: 0.02,
        transitionProgress: 1,
        debugFlowMode: 'normal',
        noiseAmplitude: 0.035,
        noiseSpeed: 0.45,
        noiseScale: 3,
        waveAxis: 'y',
        scanEnabled: false,
        scanProgress: 1,
        scanDirection: 'y',
        scanWidth: 0.16,
        scanEdgeSoftness: 0.08,
        explodeProgress: 0,
        explodeStrength: 0,
        explodeTurbulence: 1.4,
        returnToNormal: false,
        ellipsoidSize: 1,
        splatScale: 1.35,
        maxOpacity: 0.28,
        minRadius: 0.65,
        maxRadius: 18,
        blurSoftness: 3.2,
        gaussianFalloff: 3.2,
        alphaCutoff: 0.004,
        useSourceOpacity: true,
        useSourceScale: true,
      },
      simulation: {
        isPlaying: true,
        gravityStrength: 0.1,
        radialStrength: 0.7,
        drag: 0.2,
        motionMode: 'staticModel',
      },
      modelTransform: {
        position: { x: 1, y: 2, z: 3 },
        rotationDegrees: { x: 0, y: 45, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
        uniformScale: 1.2,
      },
      sceneCollection: {
        selectedObjectId: 'particle-cloud',
        objects: [
          { id: 'particle-cloud', name: 'Particle Cloud', type: 'Points', visible: true, selectable: true },
        ],
      },
      navigation: {
        mode: 'fly',
        moveSpeed: 6,
        lookSpeed: 0.003,
      },
      lastPreset: null,
    });

    saveProjectSnapshot(snapshot, storage);
    expect(loadProjectSnapshot(storage)).toMatchObject({
      selectedNodeId: 'gravity',
      activeRenderMode: 'particle',
    });

    clearProjectSnapshot(storage);
    expect(loadProjectSnapshot(storage)).toBeNull();
  });

  it('returns null for invalid stored snapshot JSON shape', () => {
    const storage = createMemoryStorage();
    storage.setItem('gs-pop-web.projectSnapshot.v1', JSON.stringify({ nope: true }));

    expect(loadProjectSnapshot(storage)).toBeNull();
  });
});

function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
}
