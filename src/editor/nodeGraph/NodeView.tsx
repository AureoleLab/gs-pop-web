import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { NodeViewData } from '@/editor/nodeGraph/graphUiAdapters';
import { inputHandleId, outputHandleId } from '@/editor/nodeGraph/graphUiAdapters';

export function NodeView({ data }: NodeProps) {
  const node = data as NodeViewData;

  return (
    <div
      className={`pop-node pop-node-${node.category} ${node.selected ? 'is-selected' : ''}`}
      data-testid={`pop-node-${node.nodeId}`}
    >
      <div className="pop-node-header">
        <span>{node.label}</span>
      </div>
      <div className="pop-node-type">{node.type}</div>
      <div className="pop-node-ports">
        <div className="pop-node-port-column">
          {node.inputs.map((port, index) => (
            <div className="pop-node-port-row" key={port.name}>
              <Handle
                id={inputHandleId(port.name)}
                type="target"
                position={Position.Left}
                style={{ top: 54 + index * 22 }}
              />
              <span>{port.name}</span>
            </div>
          ))}
        </div>
        <div className="pop-node-port-column align-right">
          {node.outputs.map((port, index) => (
            <div className="pop-node-port-row" key={port.name}>
              <span>{port.name}</span>
              <Handle
                id={outputHandleId(port.name)}
                type="source"
                position={Position.Right}
                style={{ top: 54 + index * 22 }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
