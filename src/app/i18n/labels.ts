import type { Locale } from '@/app/i18n/locales';
import type { SceneCollectionObject } from '@/scene/sceneControls';

const uiLabels: Record<Locale, Record<string, string>> = {
  zh: {
    untitledPopGraph: '未命名 POP 图',
    nodes: '节点',
    edges: '连线',
    deleteSelected: '删除选中',
    emptyGraphHint: '选择预设或添加节点开始。',
    gizmo: 'Gizmo',
    viewportShortcutHint: 'Shift+P 位置 / Shift+R 旋转 / Shift+S 缩放 / Shift+F 力场 / Esc 关闭 Gizmo',
    forceFieldShortcut: 'Shift+F 力场辅助',
    selectForceField: '选择力场',
    parser: '解析器',
    extractor: '提取器',
    baseSplatCount: 'BaseSplat 数量',
    stateTexture: '状态纹理',
    stateMemory: '状态显存',
    sourceNode: '源节点',
    popLabParticles: 'POP Lab 粒子数',
    applySourceToSolver: '应用源到求解器',
    initialPositionTexture: '初始位置纹理',
    pingPongGpuState: 'Ping-pong GPU 状态',
    solver: '求解器',
    source: '来源',
    graph: '图',
    compile: '编译',
    render: '渲染',
    preset: '预设',
    executionPlan: '执行计划',
    publicApiChecked: '已检查公开 API',
    pending: '待处理',
    fallback: '回退',
    flowStrengthRotationSpeed: '流动强度 / 旋转速度',
    sessionPersistence: '会话持久化',
    nodeTypeSplatSource: 'Splat 源',
    nodeTypeProceduralSource: '程序源',
    nodeTypeGravityForce: '重力',
    sourceBounds: '源边界',
    particleBounds: '粒子边界',
    center: '中心',
    size: '尺寸',
    diag: '对角线',
  },
  en: {
    untitledPopGraph: 'Untitled POP Graph',
    nodes: 'nodes',
    edges: 'edges',
    deleteSelected: 'Delete Selected',
    emptyGraphHint: 'Choose a preset or add a node to start.',
    gizmo: 'Gizmo',
    viewportShortcutHint: 'Shift+P Position / Shift+R Rotate / Shift+S Scale / Shift+F Force Field / Esc Close Gizmo',
    forceFieldShortcut: 'Shift+F Force Field Helper',
    selectForceField: 'Select Force Field',
    parser: 'Parser',
    extractor: 'Extractor',
    baseSplatCount: 'BaseSplat count',
    stateTexture: 'State texture',
    stateMemory: 'State memory',
    sourceNode: 'Source Node',
    popLabParticles: 'POP Lab Particles',
    applySourceToSolver: 'Apply Source To Solver',
    initialPositionTexture: 'initial position texture',
    pingPongGpuState: 'ping-pong GPU state',
    solver: 'Solver',
    source: 'Source',
    graph: 'Graph',
    compile: 'Compile',
    render: 'Render',
    preset: 'Preset',
    executionPlan: 'ExecutionPlan',
    publicApiChecked: 'Public API checked',
    pending: 'pending',
    fallback: 'Fallback',
    flowStrengthRotationSpeed: 'Flow Strength / Rotation Speed',
    sessionPersistence: 'Session Persistence',
    nodeTypeSplatSource: 'Splat Source',
    nodeTypeProceduralSource: 'Procedural Source',
    nodeTypeGravityForce: 'Gravity Force',
    sourceBounds: 'Source bounds',
    particleBounds: 'Particle bounds',
    center: 'center',
    size: 'size',
    diag: 'diag',
  },
};

const sceneObjectNames: Record<Locale, Record<string, string>> = {
  zh: {
    'spark-splat': '已加载 GS / Spark Splat',
    'particle-cloud': '粒子云',
    grid: '网格',
    axes: '坐标轴 / 占位体',
    'force-field': '力场',
  },
  en: {
    'spark-splat': 'Loaded GS / Spark Splat',
    'particle-cloud': 'Particle Cloud',
    grid: 'Grid',
    axes: 'Axes / Placeholder',
    'force-field': 'Force Field',
  },
};

const sceneObjectTypes: Record<Locale, Record<string, string>> = {
  zh: {
    '3DGS': '3DGS',
    Points: '点云',
    Helper: '辅助',
    Camera: '相机',
    'Force Field': '力场',
  },
  en: {
    '3DGS': '3DGS',
    Points: 'Points',
    Helper: 'Helper',
    Camera: 'Camera',
    'Force Field': 'Force Field',
  },
};

const nodeTypeLabels: Record<Locale, Record<string, string>> = {
  zh: {
    SplatSource: 'Splat 源',
    ProceduralSource: '程序源',
    GravityForce: '重力',
    AttractorForce: '吸引力',
    Drag: '阻力',
    Integrate: '积分',
    Life: '生命周期',
    RenderParticles: '粒子渲染',
    RenderGaussian: '高斯渲染',
    RenderHybridUnsupported: 'Hybrid 渲染',
  },
  en: {
    SplatSource: 'Splat Source',
    ProceduralSource: 'Procedural Source',
    GravityForce: 'Gravity Force',
    AttractorForce: 'Attractor Force',
    Drag: 'Drag',
    Integrate: 'Integrate',
    Life: 'Life',
    RenderParticles: 'Render Particles',
    RenderGaussian: 'Render Gaussian',
    RenderHybridUnsupported: 'Render Hybrid',
  },
};

const nodeParamLabels: Record<Locale, Record<string, string>> = {
  zh: {
    maxParticles: '最大粒子数',
    particleCount: '粒子数',
    strength: '强度',
    gravityStrength: '重力强度',
    radialStrength: '径向强度',
    drag: '阻力',
    isPlaying: '播放',
    motionMode: '运动模式',
    lifeMultiplier: '生命周期倍数',
    renderStyle: '渲染样式',
    pointSize: '点大小',
    opacity: '不透明度',
    flowStrength: '流动强度',
    flowSpeed: '流动速度',
    flowScale: '流动尺度',
    flowDirection: '流动方向',
    flowFieldType: '流场类型',
    flowAxis: '流动轴',
    vortexStrength: '涡旋强度',
    swirlScale: '旋涡尺度',
    axialStrength: '轴向强度',
    turbulenceStrength: '湍流强度',
    maxOffsetClamp: '最大偏移限制',
    transitionProgress: '转换进度',
    debugFlowMode: '流动调试模式',
    ellipsoidSize: '椭球大小',
    splatScale: 'Splat 缩放',
    maxOpacity: '最大不透明度',
    minRadius: '最小半径',
    maxRadius: '最大半径',
    blurSoftness: '模糊柔和度',
    gaussianFalloff: '高斯衰减',
    alphaCutoff: 'Alpha 截断',
    useSourceOpacity: '使用源不透明度',
    useSourceScale: '使用源缩放',
    effectBlend: '效果混合',
    scaleMultiplier: '缩放倍数',
    opacityMultiplier: '不透明度倍数',
    blending: '混合',
  },
  en: {},
};

const optionLabels: Record<Locale, Record<string, string>> = {
  zh: {
    none: '无',
    translate: '位置',
    rotate: '旋转',
    scale: '缩放',
    gaussian: 'Gaussian',
    particle: '粒子',
    debug: '调试',
    hybrid: 'Hybrid',
    orbit: '轨道',
    fly: '飞行',
    low: '低',
    medium: '中',
    high: '高',
    wind: '风',
    vortex: '涡旋',
    turbulence: '湍流',
    generic: '通用',
    point: '点',
    gaussianEllipsoid: '高斯椭球',
    staticModel: '静态模型',
    simulate: '模拟',
    ready: '就绪',
    idle: '空闲',
    loading: '加载中',
    error: '错误',
    unsupported: '不支持',
    supported: '支持',
    unknown: '未知',
    full: '完整',
    sampled: '采样',
    bound: '已绑定',
    pending: '待处理',
    'not ready': '未就绪',
    'parsed-ply': '已解析 PLY',
    procedural: '程序源',
    sourceColor: '源颜色',
    velocity: '速度',
    age: '年龄',
    normal: '普通',
    additive: '加法',
    off: '关闭',
    exaggerated: '夸张',
    wave: '波浪',
    vortexTurbulence: '涡旋 + 湍流',
    grid: '网格',
    sphere: '球体',
    ring: '环形',
    box: '盒体',
    loadedSplat: '已加载 Splat',
    ui: 'UI 预设',
    layout: '布局预设',
    render: '渲染',
    particlePreset: '粒子预设',
    fullScenePreset: '完整场景预设',
    customNone: '自定义 / 无',
    toParticle: '转为粒子',
    toGs: '转回 GS',
  },
  en: {
    customNone: 'custom/none',
    particlePreset: 'Particle Preset',
    fullScenePreset: 'Full Scene Preset',
  },
};

const graphPresetLabels: Record<Locale, Record<string, string>> = {
  zh: {
    'Procedural Particle Graph': '程序粒子图',
    'Model Particle Preview': '模型粒子预览',
    'Procedural Particles': '程序粒子',
  },
  en: {},
};

export function uiLabel(locale: Locale, key: string) {
  return uiLabels[locale][key] ?? uiLabels.en[key] ?? key;
}

export function labelForSceneObject(locale: Locale, object: SceneCollectionObject) {
  return sceneObjectNames[locale][object.id] ?? object.name;
}

export function labelForSceneObjectType(locale: Locale, type: string) {
  return sceneObjectTypes[locale][type] ?? type;
}

export function labelForNodeType(locale: Locale, type: string, fallback?: string) {
  return nodeTypeLabels[locale][type] ?? nodeTypeLabels.en[type] ?? fallback ?? type;
}

export function labelForNodeParam(locale: Locale, name: string) {
  return nodeParamLabels[locale][name] ?? nodeParamLabels.en[name] ?? name;
}

export function labelForOption(locale: Locale, value: string | null | undefined) {
  if (!value) {
    return optionLabels[locale].none ?? optionLabels.en.none ?? 'none';
  }

  return optionLabels[locale][value] ?? optionLabels.en[value] ?? value;
}

export function labelForScenePresetType(locale: Locale, value: string) {
  if (value === 'particle') {
    return locale === 'zh' ? '粒子预设' : 'Particle Preset';
  }

  if (value === 'full') {
    return labelForOption(locale, 'fullScenePreset');
  }

  if (value === 'render') {
    return locale === 'zh' ? '渲染预设' : 'Render Preset';
  }

  if (value === 'layout') {
    return locale === 'zh' ? '布局预设' : 'Layout Preset';
  }

  if (value === 'ui') {
    return locale === 'zh' ? 'UI 预设' : 'UI Preset';
  }

  return labelForOption(locale, value);
}

export function labelForGraphPreset(locale: Locale, name: string) {
  return graphPresetLabels[locale][name] ?? name;
}
