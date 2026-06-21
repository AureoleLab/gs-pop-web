import { describe, expect, it } from 'vitest';
import {
  createGraphEdgeFromConnection,
  graphDocumentToFlow,
  inputHandleId,
  outputHandleId,
  updateGraphNodePositions,
} from '@/editor/nodeGraph/graphUiAdapters';
import {
  addGraphNode,
  connectGraphEdge,
  removeGraphEdge,
  removeGraphNode,
  updateGraphNodeParams,
} from '@/pop/graph/GraphDocumentUtils';
import { createDefaultNodeRegistry } from '@/pop/graph/NodeRegistry';
import { proceduralParticleGraph } from '@/pop/graph/presets/defaultGraphs';

describe('graphUiAdapters', () => {
  it('converts GraphDocument nodes and edges to React Flow data', () => {
    const flow = graphDocumentToFlow(
      proceduralParticleGraph,
      createDefaultNodeRegistry(),
      'source-procedural',
    );

    expect(flow.nodes.length).toBe(proceduralParticleGraph.nodes.length);
    expect(flow.edges.length).toBe(proceduralParticleGraph.edges.length);
    expect(flow.nodes[0]?.type).toBe('popNode');
    expect(flow.nodes[0]?.data.selected).toBe(true);
    expect(flow.edges[0]?.sourceHandle).toBe(outputHandleId('source'));
    expect(flow.edges[0]?.targetHandle).toBe(inputHandleId('source'));
  });

  it('updates node positions from React Flow nodes', () => {
    const updated = updateGraphNodePositions(proceduralParticleGraph, [
      { id: 'source-procedural', position: { x: 123, y: 456 }, data: {} },
    ]);

    expect(updated.nodes.find((node) => node.id === 'source-procedural')?.position).toEqual({
      x: 123,
      y: 456,
    });
  });

  it('creates a GraphEdge from a React Flow connection', () => {
    const edge = createGraphEdgeFromConnection(
      {
        source: 'a',
        sourceHandle: outputHandleId('source'),
        target: 'b',
        targetHandle: inputHandleId('source'),
      },
      [],
    );

    expect(edge).toMatchObject({
      sourceNodeId: 'a',
      sourcePort: 'source',
      targetNodeId: 'b',
      targetPort: 'source',
    });
  });
});

describe('GraphDocumentUtils', () => {
  it('adds, updates, connects, and removes graph entities', () => {
    const registry = createDefaultNodeRegistry();
    const withNode = addGraphNode({ version: 1, nodes: [], edges: [] }, 'GravityForce', registry);

    expect(withNode.nodes[0]).toMatchObject({
      type: 'GravityForce',
      params: { strength: 0 },
    });

    const updated = updateGraphNodeParams(withNode, withNode.nodes[0]!.id, { strength: 2 });
    expect(updated.nodes[0]?.params).toMatchObject({ strength: 2 });

    const connected = connectGraphEdge(updated, {
      id: 'edge-1',
      sourceNodeId: withNode.nodes[0]!.id,
      sourcePort: 'force',
      targetNodeId: 'missing',
      targetPort: 'in',
    });
    expect(connected.edges).toHaveLength(1);

    const withoutEdge = removeGraphEdge(connected, 'edge-1');
    expect(withoutEdge.edges).toHaveLength(0);

    const withoutNode = removeGraphNode(connected, withNode.nodes[0]!.id);
    expect(withoutNode.nodes).toHaveLength(0);
    expect(withoutNode.edges).toHaveLength(0);
  });
});
