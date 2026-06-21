import { describe, expect, it } from 'vitest';
import { useAppStore } from '@/app/store/useAppStore';
import { loadedSplatParticleGraph, proceduralParticleGraph } from '@/pop/graph/presets/defaultGraphs';

describe('useAppStore render mode state', () => {
  it('stores render mode and particle render settings', () => {
    useAppStore.getState().setActiveRenderMode('hybrid');
    useAppStore.getState().setParticleRenderSettings({ colorMode: 'age', pointSize: 3 });
    useAppStore.getState().setGpuSimulationMotionMode('staticModel');
    useAppStore.getState().setHybridBridgeSettings({ effectBlend: 0.5, scaleMultiplier: 1.5 });

    expect(useAppStore.getState().activeRenderMode).toBe('hybrid');
    expect(useAppStore.getState().particleRenderSettings).toMatchObject({
      colorMode: 'age',
      pointSize: 3,
    });
    expect(useAppStore.getState().gpuSimulation.motionMode).toBe('staticModel');
    expect(useAppStore.getState().hybridBridge).toMatchObject({
      effectBlend: 0.5,
      scaleMultiplier: 1.5,
    });

    useAppStore.getState().setActiveRenderMode('gaussian');
  });

  it('updates and resets model transform and scene collection state', () => {
    useAppStore.getState().updateModelTransformVector('position', 'x', 2);
    useAppStore.getState().updateModelTransformVector('rotationDegrees', 'y', 35);
    useAppStore.getState().setModelUniformScale(1.5);
    useAppStore.getState().selectSceneObject('grid');
    useAppStore.getState().setSceneObjectVisible('grid', false);

    expect(useAppStore.getState().modelTransform.position.x).toBe(2);
    expect(useAppStore.getState().modelTransform.rotationDegrees.y).toBe(35);
    expect(useAppStore.getState().modelTransform.uniformScale).toBe(1.5);
    expect(useAppStore.getState().sceneCollection.selectedObjectId).toBe('grid');
    expect(useAppStore.getState().sceneCollection.objects.find((object) => object.id === 'grid')?.visible).toBe(false);

    useAppStore.getState().resetModelTransform();
    expect(useAppStore.getState().modelTransform.position.x).toBe(0);
    useAppStore.getState().setSceneObjectVisible('grid', true);
  });

  it('tracks GS particle transition state and outliner visibility', () => {
    useAppStore.getState().startGsToParticleTransition(0.75);
    useAppStore.getState().updateGsParticleTransitionProgress(0.4);
    useAppStore.getState().setSceneObjectVisible('spark-splat', false);
    useAppStore.getState().setSceneObjectVisible('particle-cloud', true);

    expect(useAppStore.getState().gsParticleTransition).toMatchObject({
      mode: 'toParticle',
      progress: 0.4,
      duration: 0.75,
      targetRenderMode: 'particle',
    });
    expect(useAppStore.getState().sceneCollection.objects.find((object) => object.id === 'spark-splat')?.visible).toBe(false);
    expect(useAppStore.getState().sceneCollection.objects.find((object) => object.id === 'particle-cloud')?.visible).toBe(true);

    useAppStore.getState().finishGsParticleTransition('particle');
    expect(useAppStore.getState().gsParticleTransition.mode).toBe('particle');

    useAppStore.getState().startParticleToGsTransition(0.5);
    useAppStore.getState().finishGsParticleTransition('gs');
    expect(useAppStore.getState().gsParticleTransition).toMatchObject({
      mode: 'gs',
      progress: 0,
      targetRenderMode: 'gaussian',
    });
    useAppStore.getState().setSceneObjectVisible('spark-splat', true);
  });

  it('loads, edits, compiles, and applies graph documents', () => {
    useAppStore.getState().setCurrentGraphDocument(proceduralParticleGraph);
    useAppStore.getState().updateGraphNodeParams('gravity', { strength: 1.25 });
    const result = useAppStore.getState().compileGraph();

    expect(result.ok).toBe(true);
    expect(useAppStore.getState().popGraph.compileStatus).toBe('success');

    const summary = useAppStore.getState().applyGraphPlan();
    expect(summary?.renderMode).toBe('particle');
    expect(useAppStore.getState().gpuSimulation.gravityStrength).toBe(1.25);
    expect(useAppStore.getState().activeRenderMode).toBe('particle');
  });

  it('adds, connects, and removes graph nodes through store actions', () => {
    useAppStore.getState().setCurrentGraphDocument({
      version: 1,
      name: 'Store Graph',
      nodes: [],
      edges: [],
    });
    useAppStore.getState().addGraphNode('ProceduralSource');
    useAppStore.getState().addGraphNode('GravityForce');

    const [source, gravity] = useAppStore.getState().currentGraphDocument.nodes;
    expect(source?.type).toBe('ProceduralSource');
    expect(gravity?.type).toBe('GravityForce');

    useAppStore.getState().connectGraphNodes({
      id: 'edge-store',
      sourceNodeId: source!.id,
      sourcePort: 'source',
      targetNodeId: gravity!.id,
      targetPort: 'source',
    });
    expect(useAppStore.getState().currentGraphDocument.edges).toHaveLength(1);

    useAppStore.getState().removeGraphEdge('edge-store');
    expect(useAppStore.getState().currentGraphDocument.edges).toHaveLength(0);

    useAppStore.getState().removeGraphNode(source!.id);
    expect(useAppStore.getState().currentGraphDocument.nodes).toHaveLength(1);

    useAppStore.getState().setCurrentGraphDocument(loadedSplatParticleGraph);
  });
});
