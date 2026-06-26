# Gaussian Render Domains

Render Domains are 3D Gaussian display control volumes for `Gaussian Ellipsoid`
mode only. They do not edit splat or particle source data, do not change POP
solver textures, and do not create a mixed Point/Gaussian render path.

Point mode shows this disabled hint:

```txt
Render Domain only works in Gaussian Ellipsoid mode.
```

## Version 1 Scope

- Active domain budget: 8 domains sent to the Gaussian shader.
- Shapes: Box, Sphere, Cylinder, and PlaneBand.
- Transform: position, rotation, and scale through Inspector inputs or the
  existing Shift+P / Shift+R / Shift+S viewport gizmo.
- Soft borders: each domain has `softness` and `falloff`.
- Overrides: splat scale, opacity, blur softness, Gaussian falloff, color tint,
  hidden flag, plus reserved anisotropy/stretch fields.
- Overlap resolution: enabled domains are sorted by layer, then priority, then
  list order, so higher layer/priority domains override lower domains.
- Animation: P/R/S keyframes are evaluated in app state on the CPU before
  uniforms are uploaded; the shader only receives evaluated transforms.
- Persistence: Render Domains save to `localStorage`, scene presets, and JSON
  import/export.

Use `Gaussian Domain Demo` in the Render Domains panel for a quick validation
preset with an outer Box domain, an inner higher-priority Sphere domain, and a
PlaneBand scan domain.

## Current Limits

- Render Domains affect only `Particle` render mode with `Gaussian Ellipsoid`
  render style.
- Spark Gaussian/Hybrid rendering ignores Render Domains.
- Parent/child nesting is represented in UI and preset data, but shader
  resolution is layer/priority based rather than tree-evaluated.
- Anisotropy/stretch fields are present in the data model but not yet consumed
  by the current screen-facing Gaussian billboard shader.
