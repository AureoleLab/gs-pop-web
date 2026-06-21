import type { GraphDocument, GraphEdge, GraphNode, GraphParamValue } from '@/pop/graph/GraphDocument';
import type { NodeRegistry } from '@/pop/graph/NodeRegistry';

export function createGraphNode(
  type: string,
  registry: NodeRegistry,
  existingNodes: readonly GraphNode[],
): GraphNode {
  const definition = registry.get(type);
  const sameTypeCount = existingNodes.filter((node) => node.type === type).length;
  const index = existingNodes.length;

  return {
    id: `${type}-${sameTypeCount + 1}`,
    type,
    label: definition?.label ?? type,
    position: {
      x: 48 + (index % 3) * 180,
      y: 48 + Math.floor(index / 3) * 140,
    },
    params: Object.fromEntries(
      (definition?.params ?? []).map((param) => [param.name, param.defaultValue]),
    ),
  };
}

export function updateGraphNodeParams(
  document: GraphDocument,
  nodeId: string,
  params: Record<string, GraphParamValue>,
): GraphDocument {
  return {
    ...document,
    nodes: document.nodes.map((node) =>
      node.id === nodeId
        ? {
            ...node,
            params: {
              ...node.params,
              ...params,
            },
          }
        : node,
    ),
  };
}

export function addGraphNode(
  document: GraphDocument,
  type: string,
  registry: NodeRegistry,
): GraphDocument {
  return {
    ...document,
    nodes: [...document.nodes, createGraphNode(type, registry, document.nodes)],
  };
}

export function removeGraphNode(document: GraphDocument, nodeId: string): GraphDocument {
  return {
    ...document,
    nodes: document.nodes.filter((node) => node.id !== nodeId),
    edges: document.edges.filter(
      (edge) => edge.sourceNodeId !== nodeId && edge.targetNodeId !== nodeId,
    ),
  };
}

export function connectGraphEdge(document: GraphDocument, edge: GraphEdge): GraphDocument {
  return {
    ...document,
    edges: [
      ...document.edges.filter(
        (existingEdge) =>
          !(
            existingEdge.sourceNodeId === edge.sourceNodeId &&
            existingEdge.sourcePort === edge.sourcePort &&
            existingEdge.targetNodeId === edge.targetNodeId &&
            existingEdge.targetPort === edge.targetPort
          ),
      ),
      edge,
    ],
  };
}

export function removeGraphEdge(document: GraphDocument, edgeId: string): GraphDocument {
  return {
    ...document,
    edges: document.edges.filter((edge) => edge.id !== edgeId),
  };
}
