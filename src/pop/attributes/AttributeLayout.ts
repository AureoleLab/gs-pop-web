export type AttributeScalarType = 'float32' | 'uint32';
export type AttributeSemantic = 'position' | 'velocity' | 'force' | 'color' | 'scalar' | 'mask';
export type AttributeGpuPackingHint =
  | 'state0.positionAge'
  | 'state1.velocityLife'
  | 'state2.forceMass'
  | 'state3.colorAlpha'
  | 'state4.metadata'
  | 'base'
  | 'none';

export type AttributeDefinition = {
  readonly name: string;
  readonly components: 1 | 2 | 3 | 4;
  readonly type: AttributeScalarType;
  readonly semantic: AttributeSemantic;
  readonly gpuPackingHint: AttributeGpuPackingHint;
};

export type AttributeLayoutEntry = AttributeDefinition & {
  readonly offset: number;
};

export class AttributeLayout {
  readonly entries: readonly AttributeLayoutEntry[];
  readonly stride: number;
  readonly componentCount: number;

  constructor(attributes: readonly AttributeDefinition[]) {
    validateAttributeDefinitions(attributes);

    let offset = 0;
    this.entries = attributes.map((attribute) => {
      const entry = { ...attribute, offset };
      offset += attribute.components;
      return entry;
    });
    this.stride = offset;
    this.componentCount = offset;
  }

  get(name: string) {
    return this.entries.find((entry) => entry.name === name);
  }

  has(name: string) {
    return this.get(name) !== undefined;
  }

  list() {
    return [...this.entries];
  }

  validate() {
    return validateAttributeDefinitions(this.entries);
  }
}

export function validateAttributeDefinitions(attributes: readonly AttributeDefinition[]) {
  const errors: string[] = [];
  const seen = new Set<string>();

  for (const attribute of attributes) {
    if (seen.has(attribute.name)) {
      errors.push(`Duplicate attribute: ${attribute.name}`);
    }

    seen.add(attribute.name);

    if (attribute.components < 1 || attribute.components > 4) {
      errors.push(`Invalid component count for ${attribute.name}`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Invalid attribute layout: ${errors.join('; ')}`);
  }
}
