import {
  AttributeLayout,
  validateAttributeDefinitions,
  type AttributeDefinition,
} from '@/pop/attributes/AttributeLayout';

export class AttributeRegistry {
  private readonly attributes = new Map<string, AttributeDefinition>();

  register(attribute: AttributeDefinition) {
    if (this.attributes.has(attribute.name)) {
      throw new Error(`Attribute already registered: ${attribute.name}`);
    }

    this.attributes.set(attribute.name, attribute);
    return this;
  }

  get(name: string) {
    return this.attributes.get(name);
  }

  list() {
    return [...this.attributes.values()];
  }

  has(name: string) {
    return this.attributes.has(name);
  }

  validate() {
    validateAttributeDefinitions(this.list());
  }

  toLayout() {
    return new AttributeLayout(this.list());
  }
}
