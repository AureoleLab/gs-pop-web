export type GraphPortDataType =
  | 'source'
  | 'force'
  | 'simulation'
  | 'render'
  | 'attribute'
  | 'texture'
  | 'number'
  | 'boolean'
  | 'trigger';

export type GraphParamDataType = 'number' | 'boolean' | 'string' | 'select';

export type GraphNodePosition = {
  readonly x: number;
  readonly y: number;
};

export type GraphParamValue = string | number | boolean | null;

export type GraphParam = {
  readonly name: string;
  readonly value: GraphParamValue;
};

export type GraphNode = {
  readonly id: string;
  readonly type: string;
  readonly label?: string;
  readonly position?: GraphNodePosition;
  readonly params?: Record<string, GraphParamValue>;
};

export type GraphEdge = {
  readonly id: string;
  readonly sourceNodeId: string;
  readonly sourcePort: string;
  readonly targetNodeId: string;
  readonly targetPort: string;
};

export type GraphDocument = {
  readonly version: number;
  readonly name?: string;
  readonly nodes: readonly GraphNode[];
  readonly edges: readonly GraphEdge[];
  readonly params?: Record<string, GraphParamValue>;
};

export type GraphPort = {
  readonly name: string;
  readonly dataType: GraphPortDataType;
  readonly optional?: boolean;
};

export type GraphParamSchema = {
  readonly name: string;
  readonly dataType: GraphParamDataType;
  readonly defaultValue: GraphParamValue;
  readonly min?: number;
  readonly max?: number;
  readonly options?: readonly string[];
};
