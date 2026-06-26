import * as THREE from 'three';
import type { ModelTransformState, Vec3State } from '@/scene/sceneControls';

export const MAX_RENDER_DOMAINS = 8;
export const RENDER_DOMAIN_SCHEMA_VERSION = 1;
export const RENDER_DOMAIN_STORAGE_KEY = 'gs-pop-web.renderDomains.v1';

export type RenderDomainShape = 'box' | 'sphere' | 'cylinder' | 'planeBand';
export type RenderDomainInterpolation = 'step' | 'linear' | 'smooth';
export type RenderDomainKeyframeTrack = 'position' | 'rotationDegrees' | 'scale';

export type RenderDomainOverride = {
  readonly splatScale?: number;
  readonly opacity?: number;
  readonly blurSoftness?: number;
  readonly gaussianFalloff?: number;
  readonly colorTint?: readonly [number, number, number];
  readonly hidden?: boolean;
  readonly anisotropy?: number;
  readonly stretch?: readonly [number, number, number];
};

export type RenderDomainKeyframe = {
  readonly frame: number;
  readonly position?: Vec3State;
  readonly rotationDegrees?: Vec3State;
  readonly scale?: Vec3State;
  readonly interpolation?: RenderDomainInterpolation;
};

export type RenderDomain = {
  readonly id: string;
  readonly name: string;
  readonly enabled: boolean;
  readonly visible: boolean;
  readonly locked: boolean;
  readonly parentId?: string | null;
  readonly layer: number;
  readonly priority: number;
  readonly shape: RenderDomainShape;
  readonly position: Vec3State;
  readonly rotationDegrees: Vec3State;
  readonly scale: Vec3State;
  readonly softness: number;
  readonly falloff: number;
  readonly renderOverride: RenderDomainOverride;
  readonly keyframes: readonly RenderDomainKeyframe[];
};

export type RenderDomainTimeline = {
  readonly currentFrame: number;
  readonly isPlaying: boolean;
  readonly interpolation: RenderDomainInterpolation;
};

export type RenderDomainState = {
  readonly schemaVersion: 1;
  readonly domains: readonly RenderDomain[];
  readonly selectedDomainId: string | null;
  readonly helperVisible: boolean;
  readonly timeline: RenderDomainTimeline;
};

export type RenderDomainPreset = {
  readonly schemaVersion: 1;
  readonly name: string;
  readonly domains: readonly RenderDomain[];
  readonly selectedDomainId: string | null;
  readonly helperVisible: boolean;
  readonly timeline: RenderDomainTimeline;
};

export type DomainMaskInput = Pick<RenderDomain, 'shape' | 'softness' | 'scale'> & {
  readonly localPosition: Vec3State;
};

export function createDefaultRenderDomainState(): RenderDomainState {
  return {
    schemaVersion: RENDER_DOMAIN_SCHEMA_VERSION,
    domains: [],
    selectedDomainId: null,
    helperVisible: true,
    timeline: {
      currentFrame: 0,
      isPlaying: false,
      interpolation: 'linear',
    },
  };
}

export function createRenderDomain(
  shape: RenderDomainShape = 'box',
  index = 0,
  overrides: Partial<RenderDomain> = {},
): RenderDomain {
  const baseScale = shape === 'planeBand'
    ? { x: 3.2, y: 0.24, z: 3.2 }
    : shape === 'cylinder'
      ? { x: 1.4, y: 2, z: 1.4 }
      : { x: 1.6, y: 1.6, z: 1.6 };

  return {
    id: overrides.id ?? `render-domain-${Date.now()}-${index}`,
    name: overrides.name ?? `${shape} Domain`,
    enabled: overrides.enabled ?? true,
    visible: overrides.visible ?? true,
    locked: overrides.locked ?? false,
    parentId: overrides.parentId ?? null,
    layer: overrides.layer ?? 0,
    priority: overrides.priority ?? index,
    shape,
    position: overrides.position ?? { x: 0, y: 0, z: 0 },
    rotationDegrees: overrides.rotationDegrees ?? { x: 0, y: 0, z: 0 },
    scale: overrides.scale ?? baseScale,
    softness: overrides.softness ?? 0.18,
    falloff: overrides.falloff ?? 1,
    renderOverride: overrides.renderOverride ?? {
      splatScale: 0.6,
      opacity: 0.55,
      colorTint: [0.25, 0.85, 1],
    },
    keyframes: overrides.keyframes ?? [],
  };
}

export function createGaussianDomainDemoPreset(): RenderDomainPreset {
  const box = createRenderDomain('box', 0, {
    id: 'domain-demo-box',
    name: 'Outer Box Domain',
    layer: 1,
    priority: 1,
    position: { x: 0, y: 0, z: 0 },
    scale: { x: 3.2, y: 2.6, z: 3.2 },
    softness: 0.28,
    falloff: 0.85,
    renderOverride: {
      splatScale: 1.8,
      opacity: 0.34,
      blurSoftness: 1.4,
      gaussianFalloff: 1.4,
      colorTint: [0.8, 0.92, 1],
    },
  });
  const sphere = createRenderDomain('sphere', 1, {
    id: 'domain-demo-sphere',
    name: 'Inner Sphere Priority Domain',
    layer: 3,
    priority: 4,
    position: { x: 0.25, y: 0.15, z: 0 },
    scale: { x: 1.1, y: 1.1, z: 1.1 },
    softness: 0.12,
    falloff: 1.3,
    renderOverride: {
      splatScale: 0.34,
      opacity: 0.9,
      blurSoftness: 5.8,
      gaussianFalloff: 7.5,
      colorTint: [1, 0.38, 0.22],
    },
    keyframes: [
      { frame: 0, position: { x: -0.7, y: 0.15, z: 0 }, scale: { x: 0.85, y: 0.85, z: 0.85 }, interpolation: 'smooth' },
      { frame: 60, position: { x: 0.7, y: 0.15, z: 0 }, scale: { x: 1.25, y: 1.25, z: 1.25 }, interpolation: 'smooth' },
    ],
  });
  const planeBand = createRenderDomain('planeBand', 2, {
    id: 'domain-demo-plane-band',
    name: 'PlaneBand Scan Domain',
    layer: 2,
    priority: 2,
    position: { x: 0, y: 0, z: 0 },
    rotationDegrees: { x: 0, y: 0, z: 18 },
    scale: { x: 3.5, y: 0.18, z: 3.5 },
    softness: 0.22,
    falloff: 1,
    renderOverride: {
      splatScale: 0.75,
      opacity: 0.82,
      blurSoftness: 4.2,
      gaussianFalloff: 4.2,
      colorTint: [0.25, 0.92, 1],
    },
    keyframes: [
      { frame: 0, position: { x: -1.2, y: 0, z: 0 }, interpolation: 'linear' },
      { frame: 80, position: { x: 1.2, y: 0, z: 0 }, interpolation: 'linear' },
    ],
  });

  return {
    schemaVersion: RENDER_DOMAIN_SCHEMA_VERSION,
    name: 'Gaussian Domain Demo',
    domains: [box, sphere, planeBand],
    selectedDomainId: sphere.id,
    helperVisible: true,
    timeline: {
      currentFrame: 0,
      isPlaying: false,
      interpolation: 'smooth',
    },
  };
}

export function sortRenderDomainsForShader(domains: readonly RenderDomain[]) {
  return domains
    .map((domain, index) => ({ domain, index }))
    .filter(({ domain }) => domain.enabled)
    .sort((a, b) => {
      const layer = a.domain.layer - b.domain.layer;
      if (layer !== 0) return layer;
      const priority = a.domain.priority - b.domain.priority;
      if (priority !== 0) return priority;
      return a.index - b.index;
    })
    .map(({ domain }) => domain)
    .slice(0, MAX_RENDER_DOMAINS);
}

export function resolveDomainOverride(
  domains: readonly RenderDomain[],
  base: Required<Pick<RenderDomainOverride, 'splatScale' | 'opacity' | 'blurSoftness' | 'gaussianFalloff' | 'hidden'>> & {
    readonly colorTint: readonly [number, number, number];
  },
) {
  return sortRenderDomainsForShader(domains).reduce(
    (next, domain) => ({
      splatScale: domain.renderOverride.splatScale ?? next.splatScale,
      opacity: domain.renderOverride.opacity ?? next.opacity,
      blurSoftness: domain.renderOverride.blurSoftness ?? next.blurSoftness,
      gaussianFalloff: domain.renderOverride.gaussianFalloff ?? next.gaussianFalloff,
      colorTint: domain.renderOverride.colorTint ?? next.colorTint,
      hidden: domain.renderOverride.hidden ?? next.hidden,
    }),
    base,
  );
}

export function shapeMask({ shape, localPosition, softness, scale }: DomainMaskInput) {
  const soft = Math.max(softness, 0.0001);
  const half = {
    x: Math.max(Math.abs(scale.x) * 0.5, 0.0001),
    y: Math.max(Math.abs(scale.y) * 0.5, 0.0001),
    z: Math.max(Math.abs(scale.z) * 0.5, 0.0001),
  };

  if (shape === 'sphere') {
    const normalized = Math.sqrt(
      (localPosition.x / half.x) ** 2 +
      (localPosition.y / half.y) ** 2 +
      (localPosition.z / half.z) ** 2,
    );
    return softMask(1 - normalized, soft);
  }

  if (shape === 'cylinder') {
    const radial = Math.sqrt((localPosition.x / half.x) ** 2 + (localPosition.z / half.z) ** 2);
    const axial = Math.abs(localPosition.y) / half.y;
    return Math.min(softMask(1 - radial, soft), softMask(1 - axial, soft));
  }

  if (shape === 'planeBand') {
    return softMask(1 - Math.abs(localPosition.y) / half.y, soft);
  }

  const boxDistance = Math.max(
    Math.abs(localPosition.x) / half.x,
    Math.abs(localPosition.y) / half.y,
    Math.abs(localPosition.z) / half.z,
  );
  return softMask(1 - boxDistance, soft);
}

export function evaluateRenderDomainKeyframes(
  domain: RenderDomain,
  frame: number,
  fallbackInterpolation: RenderDomainInterpolation = 'linear',
): RenderDomain {
  if (domain.keyframes.length === 0) {
    return domain;
  }

  const sorted = [...domain.keyframes].sort((a, b) => a.frame - b.frame);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];

  if (frame <= first.frame) {
    return applyKeyframe(domain, first);
  }
  if (frame >= last.frame) {
    return applyKeyframe(domain, last);
  }

  const nextIndex = sorted.findIndex((keyframe) => keyframe.frame >= frame);
  const previous = sorted[Math.max(0, nextIndex - 1)];
  const next = sorted[nextIndex];
  const interpolation = previous.interpolation ?? fallbackInterpolation;

  if (interpolation === 'step' || previous.frame === next.frame) {
    return applyKeyframe(domain, previous);
  }

  const rawT = (frame - previous.frame) / (next.frame - previous.frame);
  const t = interpolation === 'smooth' ? rawT * rawT * (3 - 2 * rawT) : rawT;

  return {
    ...domain,
    position: lerpVec(previous.position ?? domain.position, next.position ?? previous.position ?? domain.position, t),
    rotationDegrees: lerpVec(previous.rotationDegrees ?? domain.rotationDegrees, next.rotationDegrees ?? previous.rotationDegrees ?? domain.rotationDegrees, t),
    scale: lerpVec(previous.scale ?? domain.scale, next.scale ?? previous.scale ?? domain.scale, t),
  };
}

export function evaluateRenderDomains(state: RenderDomainState) {
  return {
    ...state,
    domains: state.domains.map((domain) =>
      evaluateRenderDomainKeyframes(domain, state.timeline.currentFrame, state.timeline.interpolation),
    ),
  };
}

export function renderDomainToMatrix(domain: RenderDomain) {
  const position = new THREE.Vector3(domain.position.x, domain.position.y, domain.position.z);
  const rotation = new THREE.Euler(
    THREE.MathUtils.degToRad(domain.rotationDegrees.x),
    THREE.MathUtils.degToRad(domain.rotationDegrees.y),
    THREE.MathUtils.degToRad(domain.rotationDegrees.z),
  );
  return new THREE.Matrix4().compose(
    position,
    new THREE.Quaternion().setFromEuler(rotation),
    new THREE.Vector3(1, 1, 1),
  );
}

export function renderDomainToModelTransform(domain: RenderDomain): ModelTransformState {
  return {
    position: domain.position,
    rotationDegrees: domain.rotationDegrees,
    scale: domain.scale,
    uniformScale: 1,
  };
}

export function modelTransformToRenderDomain(domain: RenderDomain, transform: ModelTransformState): RenderDomain {
  return {
    ...domain,
    position: transform.position,
    rotationDegrees: transform.rotationDegrees,
    scale: transform.scale,
  };
}

export function migrateRenderDomainState(value: unknown): RenderDomainState {
  if (!isRecord(value)) {
    return createDefaultRenderDomainState();
  }

  const domains = Array.isArray(value.domains)
    ? value.domains.map((domain, index) => migrateRenderDomain(domain, index))
    : [];
  const selectedDomainId =
    typeof value.selectedDomainId === 'string' && domains.some((domain) => domain.id === value.selectedDomainId)
      ? value.selectedDomainId
      : domains[0]?.id ?? null;
  const timeline = isRecord(value.timeline)
    ? {
        currentFrame: finiteNumber(value.timeline.currentFrame, 0),
        isPlaying: Boolean(value.timeline.isPlaying),
        interpolation: isInterpolation(value.timeline.interpolation) ? value.timeline.interpolation : 'linear',
      }
    : createDefaultRenderDomainState().timeline;

  return {
    schemaVersion: RENDER_DOMAIN_SCHEMA_VERSION,
    domains,
    selectedDomainId,
    helperVisible: typeof value.helperVisible === 'boolean' ? value.helperVisible : true,
    timeline,
  };
}

export function loadRenderDomainState(storage: Pick<Storage, 'getItem'> = localStorage) {
  try {
    return migrateRenderDomainState(JSON.parse(storage.getItem(RENDER_DOMAIN_STORAGE_KEY) ?? 'null'));
  } catch {
    return createDefaultRenderDomainState();
  }
}

export function saveRenderDomainState(
  state: RenderDomainState,
  storage: Pick<Storage, 'setItem'> = localStorage,
) {
  storage.setItem(RENDER_DOMAIN_STORAGE_KEY, JSON.stringify(migrateRenderDomainState(state)));
}

export function serializeRenderDomainPreset(state: RenderDomainState, name = 'Render Domain Preset') {
  const migrated = migrateRenderDomainState(state);
  return JSON.stringify({
    schemaVersion: RENDER_DOMAIN_SCHEMA_VERSION,
    name,
    domains: migrated.domains,
    selectedDomainId: migrated.selectedDomainId,
    helperVisible: migrated.helperVisible,
    timeline: migrated.timeline,
  } satisfies RenderDomainPreset, null, 2);
}

export function parseRenderDomainPreset(json: string) {
  const value = JSON.parse(json) as Partial<RenderDomainPreset>;
  return migrateRenderDomainState(value);
}

function migrateRenderDomain(value: unknown, index: number): RenderDomain {
  if (!isRecord(value)) {
    return createRenderDomain('box', index);
  }

  return createRenderDomain(isShape(value.shape) ? value.shape : 'box', index, {
    id: typeof value.id === 'string' ? value.id : `render-domain-${index}`,
    name: typeof value.name === 'string' ? value.name : `Render Domain ${index + 1}`,
    enabled: typeof value.enabled === 'boolean' ? value.enabled : true,
    visible: typeof value.visible === 'boolean' ? value.visible : true,
    locked: typeof value.locked === 'boolean' ? value.locked : false,
    parentId: typeof value.parentId === 'string' ? value.parentId : null,
    layer: finiteNumber(value.layer, 0),
    priority: finiteNumber(value.priority, index),
    position: migrateVec3(value.position, { x: 0, y: 0, z: 0 }),
    rotationDegrees: migrateVec3(value.rotationDegrees, { x: 0, y: 0, z: 0 }),
    scale: migrateVec3(value.scale, { x: 1, y: 1, z: 1 }),
    softness: finiteNumber(value.softness, 0.18),
    falloff: finiteNumber(value.falloff, 1),
    renderOverride: migrateOverride(value.renderOverride),
    keyframes: Array.isArray(value.keyframes) ? value.keyframes.map(migrateKeyframe) : [],
  });
}

function migrateOverride(value: unknown): RenderDomainOverride {
  if (!isRecord(value)) {
    return {};
  }

  return {
    splatScale: optionalNumber(value.splatScale),
    opacity: optionalNumber(value.opacity),
    blurSoftness: optionalNumber(value.blurSoftness),
    gaussianFalloff: optionalNumber(value.gaussianFalloff),
    colorTint: migrateColor(value.colorTint),
    hidden: typeof value.hidden === 'boolean' ? value.hidden : undefined,
    anisotropy: optionalNumber(value.anisotropy),
    stretch: migrateColor(value.stretch),
  };
}

function migrateKeyframe(value: unknown): RenderDomainKeyframe {
  if (!isRecord(value)) {
    return { frame: 0 };
  }

  return {
    frame: finiteNumber(value.frame, 0),
    position: isRecord(value.position) ? migrateVec3(value.position, { x: 0, y: 0, z: 0 }) : undefined,
    rotationDegrees: isRecord(value.rotationDegrees) ? migrateVec3(value.rotationDegrees, { x: 0, y: 0, z: 0 }) : undefined,
    scale: isRecord(value.scale) ? migrateVec3(value.scale, { x: 1, y: 1, z: 1 }) : undefined,
    interpolation: isInterpolation(value.interpolation) ? value.interpolation : undefined,
  };
}

function applyKeyframe(domain: RenderDomain, keyframe: RenderDomainKeyframe): RenderDomain {
  return {
    ...domain,
    position: keyframe.position ?? domain.position,
    rotationDegrees: keyframe.rotationDegrees ?? domain.rotationDegrees,
    scale: keyframe.scale ?? domain.scale,
  };
}

function lerpVec(a: Vec3State, b: Vec3State, t: number): Vec3State {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
  };
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * Math.min(1, Math.max(0, t));
}

function softMask(distanceInside: number, softness: number) {
  const edge0 = -Math.max(softness, 0.0001);
  const edge1 = Math.max(softness, 0.0001);
  const t = Math.min(1, Math.max(0, (distanceInside - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function migrateVec3(value: unknown, fallback: Vec3State): Vec3State {
  return isRecord(value)
    ? {
        x: finiteNumber(value.x, fallback.x),
        y: finiteNumber(value.y, fallback.y),
        z: finiteNumber(value.z, fallback.z),
      }
    : fallback;
}

function migrateColor(value: unknown): readonly [number, number, number] | undefined {
  if (!Array.isArray(value) || value.length < 3) {
    return undefined;
  }
  return [
    Math.min(1, Math.max(0, finiteNumber(value[0], 1))),
    Math.min(1, Math.max(0, finiteNumber(value[1], 1))),
    Math.min(1, Math.max(0, finiteNumber(value[2], 1))),
  ];
}

function optionalNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function finiteNumber(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isShape(value: unknown): value is RenderDomainShape {
  return value === 'box' || value === 'sphere' || value === 'cylinder' || value === 'planeBand';
}

function isInterpolation(value: unknown): value is RenderDomainInterpolation {
  return value === 'step' || value === 'linear' || value === 'smooth';
}
