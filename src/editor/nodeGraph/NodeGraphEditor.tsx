import '@xyflow/react/dist/style.css';
import {
  Background,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
  type OnNodeDrag,
} from '@xyflow/react';
import { useEffect, useMemo, useState } from 'react';
import {
  labelForNodeType,
  uiLabel,
} from '@/app/i18n/labels';
import type { Locale } from '@/app/i18n/locales';
import { useAppStore } from '@/app/store/useAppStore';
import { NodeView } from '@/editor/nodeGraph/NodeView';
import {
  createGraphEdgeFromConnection,
  graphDocumentToFlow,
  type NodeViewData,
} from '@/editor/nodeGraph/graphUiAdapters';
import { createDefaultNodeRegistry } from '@/pop/graph/NodeRegistry';

const nodeTypes = {
  popNode: NodeView,
};

export function NodeGraphEditor({ locale }: { readonly locale: Locale }) {
  return (
    <ReactFlowProvider>
      <NodeGraphEditorInner locale={locale} />
    </ReactFlowProvider>
  );
}

function NodeGraphEditorInner({ locale }: { readonly locale: Locale }) {
  const document = useAppStore((state) => state.currentGraphDocument);
  const selectedNodeId = useAppStore((state) => state.selectedNodeId);
  const setSelectedNodeId = useAppStore((state) => state.setSelectedNodeId);
  const addGraphNode = useAppStore((state) => state.addGraphNode);
  const removeGraphNode = useAppStore((state) => state.removeGraphNode);
  const updateGraphNodePosition = useAppStore((state) => state.updateGraphNodePosition);
  const connectGraphNodes = useAppStore((state) => state.connectGraphNodes);
  const removeGraphEdge = useAppStore((state) => state.removeGraphEdge);
  const registry = useMemo(() => createDefaultNodeRegistry(), []);
  const flow = useMemo(
    () => graphDocumentToFlow(document, registry, selectedNodeId),
    [document, registry, selectedNodeId],
  );
  const localizedFlow = useMemo(
    () => ({
      nodes: flow.nodes.map((node) => ({
        ...node,
        data: {
          ...node.data,
          label: labelForNodeType(locale, node.data.type, node.data.label),
          type: labelForNodeType(locale, node.data.type, node.data.type),
        },
      })),
      edges: flow.edges,
    }),
    [flow, locale],
  );
  const [nodes, setNodes] = useState(localizedFlow.nodes);
  const [edges, setEdges] = useState(flow.edges);

  useEffect(() => {
    setNodes(localizedFlow.nodes);
    setEdges(localizedFlow.edges);
  }, [localizedFlow]);

  const handleConnect = (connection: Connection) => {
    const edge = createGraphEdgeFromConnection(connection, document.edges);

    if (edge) {
      connectGraphNodes(edge);
    }
  };

  const handleNodeDragStop: OnNodeDrag<Node<NodeViewData>> = (_event, node) => {
    updateGraphNodePosition(node.id, node.position);
  };

  const handleNodesChange = (changes: NodeChange<Node<NodeViewData>>[]) => {
    setNodes((currentNodes) => applyNodeChanges<Node<NodeViewData>>(changes, currentNodes));
  };

  const handleEdgesChange = (changes: EdgeChange[]) => {
    setEdges((currentEdges) => applyEdgeChanges(changes, currentEdges));
  };

  const handleNodesDelete = (nodes: Node[]) => {
    for (const node of nodes) {
      removeGraphNode(node.id);
    }
  };

  const handleEdgesDelete = (edges: Edge[]) => {
    for (const edge of edges) {
      removeGraphEdge(edge.id);
    }
  };

  return (
    <div className="node-graph-editor" data-testid="node-graph-editor">
      <div className="node-graph-toolbar">
        <div className="node-graph-title">
          <span>{document.name ?? uiLabel(locale, 'untitledPopGraph')}</span>
          <small>
            {document.nodes.length} {uiLabel(locale, 'nodes')} / {document.edges.length} {uiLabel(locale, 'edges')}
          </small>
        </div>
        {selectedNodeId ? (
          <button type="button" onClick={() => removeGraphNode(selectedNodeId)}>
            {uiLabel(locale, 'deleteSelected')}
          </button>
        ) : null}
      </div>
      <div className="node-palette" data-testid="node-palette">
        {registry.list().map((definition) => (
          <button type="button" key={definition.type} onClick={() => addGraphNode(definition.type)}>
            {labelForNodeType(locale, definition.type, definition.label)}
          </button>
        ))}
      </div>
      <div className="node-graph-canvas">
        {document.nodes.length === 0 ? (
          <div className="empty-graph-hint">{uiLabel(locale, 'emptyGraphHint')}</div>
        ) : null}
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
          onConnect={handleConnect}
          onNodeDragStop={handleNodeDragStop}
          onNodesDelete={handleNodesDelete}
          onEdgesDelete={handleEdgesDelete}
          onNodeClick={(_event, node) => setSelectedNodeId(node.id)}
          onPaneClick={() => setSelectedNodeId(null)}
          fitView
          deleteKeyCode={['Backspace', 'Delete']}
        >
          <Background gap={18} size={1} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
    </div>
  );
}
