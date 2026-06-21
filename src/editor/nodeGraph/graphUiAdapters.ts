import type { Connection, Edge, Node } from '@xyflow/react';
import type { GraphDocument, GraphEdge } from '@/pop/graph/GraphDocument';
import type { NodeDefinition, NodeRegistry } from '@/pop/graph/NodeRegistry';
export { createGraphNode } from '@/pop/graph/GraphDocumentUtils';

export type NodeViewData = {
  readonly nodeId: string;
  readonly type: string;
  readonly label: string;
  readonly category: NodeDefinition['category'] | 'unknown';
  readonly inputs: NodeDefinition['inputs'];
  readonly outputs: NodeDefinition['outputs'];
  readonly selected: boolean;
};

export function graphDocumentToFlow(
  document: GraphDocument,
  registry: NodeRegistry,
  selectedNodeId: string | null,
) {
  const nodes: Node<NodeViewData>[] = document.nodes.map((node, index) => {
    const definition = registry.get(node.type);

    return {
      id: node.id,
      type: 'popNode',
      position: node.position ?? { x: 40 + index * 32, y: 40 + index * 28 },
      selected: node.id === selectedNodeId,
      data: {
        nodeId: node.id,
        type: node.type,
        label: node.label ?? definition?.label ?? node.type,
        category: definition?.category ?? 'unknown',
        inputs: definition?.inputs ?? [],
        outputs: definition?.outputs ?? [],
        selected: node.id === selectedNodeId,
      },
    };
  });

  const edges: Edge[] = document.edges.map((edge) => ({
    id: edge.id,
    source: edge.sourceNodeId,
    sourceHandle: outputHandleId(edge.sourcePort),
    target: edge.targetNodeId,
    targetHandle: inputHandleId(edge.targetPort),
    animated: false,
  }));

  return { nodes, edges };
}

export function updateGraphNodePositions(
  document: GraphDocument,
  nodes: readonly Node[],
): GraphDocument {
  const positionById = new Map(nodes.map((node) => [node.id, node.position]));

  return {
    ...document,
    nodes: document.nodes.map((node) => ({
      ...node,
      position: positionById.get(node.id) ?? node.position,
    })),
  };
}

export function createGraphEdgeFromConnection(
  connection: Connection,
  existingEdges: readonly GraphEdge[],
): GraphEdge | null {
  if (!connection.source || !connection.target || !connection.sourceHandle || !connection.targetHandle) {
    return null;
  }

  const sourcePort = parseHandleId(connection.sourceHandle);
  const targetPort = parseHandleId(connection.targetHandle);

  if (!sourcePort || !targetPort) {
    return null;
  }

  return {
    id: `edge-${existingEdges.length + 1}-${connection.source}-${connection.target}`,
    sourceNodeId: connection.source,
    sourcePort,
    targetNodeId: connection.target,
    targetPort,
  };
}

export function outputHandleId(portName: string) {
  return `out:${portName}`;
}

export function inputHandleId(portName: string) {
  return `in:${portName}`;
}

export function parseHandleId(handleId: string) {
  const [, portName] = handleId.split(':');
  return portName || null;
}
