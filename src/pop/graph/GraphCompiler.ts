import type { GraphDocument, GraphNode, GraphParamValue } from '@/pop/graph/GraphDocument';
import {
  GraphCompileError,
  type CompiledNode,
  type GraphCompileIssue,
  type GraphCompileResult,
  type GraphExecutionPlan,
  type GraphPlanRenderSettings,
  type GraphPlanSimulationSettings,
  type GraphPlanSource,
} from '@/pop/graph/ExecutionPlan';
import type { NodeDefinition, NodeRegistry } from '@/pop/graph/NodeRegistry';

export class GraphCompiler {
  constructor(private readonly registry: NodeRegistry) {}

  compile(document: GraphDocument): GraphCompileResult {
    const warnings: GraphCompileIssue[] = [];
    const errors: GraphCompileIssue[] = [];
    const nodeLookup = new Map<string, GraphNode>();
    const definitionLookup = new Map<string, NodeDefinition>();

    for (const node of document.nodes) {
      if (nodeLookup.has(node.id)) {
        errors.push({
          code: 'duplicate-node-id',
          nodeId: node.id,
          message: `Duplicate node id: ${node.id}`,
        });
        continue;
      }

      nodeLookup.set(node.id, node);
      const definition = this.registry.get(node.type);

      if (!definition) {
        errors.push({
          code: 'missing-node-type',
          nodeId: node.id,
          message: `Unknown node type: ${node.type}`,
        });
      } else {
        definitionLookup.set(node.id, definition);
        collectUnknownParamWarnings(node, definition, warnings);
      }
    }

    validateEdges(document, nodeLookup, definitionLookup, errors);

    const topoResult = topoSort(document, nodeLookup, errors);
    if (errors.length > 0) {
      return {
        ok: false,
        plan: null,
        warnings,
        errors,
      };
    }

    const compiledNodes: CompiledNode[] = [];

    for (const nodeId of topoResult) {
      const node = nodeLookup.get(nodeId);
      const definition = definitionLookup.get(nodeId);

      if (!node || !definition) {
        continue;
      }

      const params = mergeParamDefaults(node, definition);
      compiledNodes.push(definition.compile({ node, params }));
    }

    const plan = createExecutionPlan(document, compiledNodes, topoResult, warnings);

    return {
      ok: true,
      plan,
      warnings,
      errors: [],
    };
  }

  compileOrThrow(document: GraphDocument): GraphExecutionPlan {
    const result = this.compile(document);

    if (!result.ok) {
      throw new GraphCompileError(result.errors);
    }

    return result.plan;
  }
}

export function mergeParamDefaults(
  node: GraphNode,
  definition: NodeDefinition,
): Record<string, GraphParamValue> {
  const params: Record<string, GraphParamValue> = {};

  for (const schema of definition.params) {
    params[schema.name] = schema.defaultValue;
  }

  for (const [key, value] of Object.entries(node.params ?? {})) {
    params[key] = value;
  }

  return params;
}

function validateEdges(
  document: GraphDocument,
  nodeLookup: Map<string, GraphNode>,
  definitionLookup: Map<string, NodeDefinition>,
  errors: GraphCompileIssue[],
) {
  for (const edge of document.edges) {
    const sourceNode = nodeLookup.get(edge.sourceNodeId);
    const targetNode = nodeLookup.get(edge.targetNodeId);

    if (!sourceNode || !targetNode) {
      errors.push({
        code: 'invalid-edge-node',
        edgeId: edge.id,
        message: `Edge ${edge.id} references a missing node.`,
      });
      continue;
    }

    const sourceDefinition = definitionLookup.get(sourceNode.id);
    const targetDefinition = definitionLookup.get(targetNode.id);

    if (!sourceDefinition || !targetDefinition) {
      continue;
    }

    const sourcePort = sourceDefinition.outputs.find((port) => port.name === edge.sourcePort);
    const targetPort = targetDefinition.inputs.find((port) => port.name === edge.targetPort);

    if (!sourcePort || !targetPort) {
      errors.push({
        code: 'invalid-port',
        edgeId: edge.id,
        message: `Edge ${edge.id} references an invalid port.`,
      });
      continue;
    }

    if (sourcePort.dataType !== targetPort.dataType) {
      errors.push({
        code: 'port-type-mismatch',
        edgeId: edge.id,
        message: `Edge ${edge.id} connects ${sourcePort.dataType} to ${targetPort.dataType}.`,
      });
    }
  }
}

function topoSort(
  document: GraphDocument,
  nodeLookup: Map<string, GraphNode>,
  errors: GraphCompileIssue[],
) {
  const incomingCount = new Map<string, number>();
  const outgoing = new Map<string, string[]>();

  for (const node of document.nodes) {
    incomingCount.set(node.id, 0);
    outgoing.set(node.id, []);
  }

  for (const edge of document.edges) {
    if (!nodeLookup.has(edge.sourceNodeId) || !nodeLookup.has(edge.targetNodeId)) {
      continue;
    }

    outgoing.get(edge.sourceNodeId)?.push(edge.targetNodeId);
    incomingCount.set(edge.targetNodeId, (incomingCount.get(edge.targetNodeId) ?? 0) + 1);
  }

  const queue = [...incomingCount.entries()]
    .filter(([, count]) => count === 0)
    .map(([nodeId]) => nodeId);
  const order: string[] = [];

  while (queue.length > 0) {
    const nodeId = queue.shift();

    if (!nodeId) {
      continue;
    }

    order.push(nodeId);

    for (const targetId of outgoing.get(nodeId) ?? []) {
      const nextCount = (incomingCount.get(targetId) ?? 0) - 1;
      incomingCount.set(targetId, nextCount);

      if (nextCount === 0) {
        queue.push(targetId);
      }
    }
  }

  if (order.length !== document.nodes.length) {
    errors.push({
      code: 'cycle-detected',
      message: 'Graph contains a cycle.',
    });
  }

  return order;
}

function collectUnknownParamWarnings(
  node: GraphNode,
  definition: NodeDefinition,
  warnings: GraphCompileIssue[],
) {
  const knownParams = new Set(definition.params.map((param) => param.name));

  for (const key of Object.keys(node.params ?? {})) {
    if (!knownParams.has(key)) {
      warnings.push({
        code: 'unknown-param',
        nodeId: node.id,
        message: `Node ${node.id} has unknown param: ${key}`,
      });
    }
  }
}

function createExecutionPlan(
  document: GraphDocument,
  compiledNodes: readonly CompiledNode[],
  topologicalOrder: readonly string[],
  warnings: readonly GraphCompileIssue[],
): GraphExecutionPlan {
  let source: GraphPlanSource | null = null;
  const simulation: Writable<GraphPlanSimulationSettings> = {};
  const render: Writable<GraphPlanRenderSettings> = {};

  for (const compiledNode of compiledNodes) {
    if (compiledNode.source) {
      source = compiledNode.source;
    }

    if (compiledNode.simulation) {
      mergeDefined(simulation, compiledNode.simulation);
    }

    if (compiledNode.render) {
      mergeDefined(render, compiledNode.render);
    }
  }

  return {
    graphName: document.name ?? 'Untitled POP Graph',
    topologicalOrder,
    compiledNodes,
    source,
    simulation,
    render,
    statelessModifiers: [],
    simulationPasses: [],
    renderAdapters: [],
    uniforms: [],
    resources: [],
    warnings,
  };
}

function mergeDefined<T extends Record<string, unknown>>(target: T, source: Partial<T>) {
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined) {
      target[key as keyof T] = value as T[keyof T];
    }
  }
}

type Writable<T> = {
  -readonly [K in keyof T]: T[K];
};
