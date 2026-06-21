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

export function NodeGraphEditor() {
  return (
    <ReactFlowProvider>
      <NodeGraphEditorInner />
    </ReactFlowProvider>
  );
}

function NodeGraphEditorInner() {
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
  const [nodes, setNodes] = useState(flow.nodes);
  const [edges, setEdges] = useState(flow.edges);

  useEffect(() => {
    setNodes(flow.nodes);
    setEdges(flow.edges);
  }, [flow]);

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
          <span>{document.name ?? 'Untitled POP Graph'}</span>
          <small>
            {document.nodes.length} nodes / {document.edges.length} edges
          </small>
        </div>
        {selectedNodeId ? (
          <button type="button" onClick={() => removeGraphNode(selectedNodeId)}>
            Delete Selected
          </button>
        ) : null}
      </div>
      <div className="node-palette" data-testid="node-palette">
        {registry.list().map((definition) => (
          <button type="button" key={definition.type} onClick={() => addGraphNode(definition.type)}>
            {definition.label}
          </button>
        ))}
      </div>
      <div className="node-graph-canvas">
        {document.nodes.length === 0 ? (
          <div className="empty-graph-hint">Choose a preset or add a node to start.</div>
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
