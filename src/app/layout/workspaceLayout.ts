export const WORKSPACE_LAYOUT_STORAGE_KEY = 'gs-pop-web.workspaceLayout.v2';

export type WorkspacePanelId = 'outliner' | 'nodes' | 'viewport' | 'inspector' | 'status';

export type WorkspacePanelState = {
  readonly collapsed: boolean;
};

export type WorkspaceLayoutState = {
  readonly version: 1;
  readonly leftWidth: number;
  readonly inspectorWidth: number;
  readonly topHeight: number;
  readonly statusHeight: number;
  readonly maximizedPanel: WorkspacePanelId | null;
  readonly panels: Record<WorkspacePanelId, WorkspacePanelState>;
};

export type WorkspaceLayoutStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const DEFAULT_WORKSPACE_LAYOUT: WorkspaceLayoutState = {
  version: 1,
  leftWidth: 340,
  inspectorWidth: 360,
  topHeight: 190,
  statusHeight: 40,
  maximizedPanel: null,
  panels: {
    outliner: { collapsed: false },
    nodes: { collapsed: false },
    viewport: { collapsed: false },
    inspector: { collapsed: false },
    status: { collapsed: false },
  },
};

export function resetWorkspaceLayout(): WorkspaceLayoutState {
  return {
    ...DEFAULT_WORKSPACE_LAYOUT,
    panels: { ...DEFAULT_WORKSPACE_LAYOUT.panels },
  };
}

export function clampWorkspaceLayout(layout: WorkspaceLayoutState): WorkspaceLayoutState {
  return {
    ...layout,
    leftWidth: clamp(layout.leftWidth, 220, 620),
    inspectorWidth: clamp(layout.inspectorWidth, 260, 620),
    topHeight: clamp(layout.topHeight, 96, 360),
    statusHeight: clamp(layout.statusHeight, 36, 52),
  };
}

export function loadWorkspaceLayout(storage: WorkspaceLayoutStorage = localStorage): WorkspaceLayoutState {
  try {
    const raw = storage.getItem(WORKSPACE_LAYOUT_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<WorkspaceLayoutState>) : null;

    if (!parsed || parsed.version !== 1) {
      return resetWorkspaceLayout();
    }

    return clampWorkspaceLayout({
      ...DEFAULT_WORKSPACE_LAYOUT,
      ...parsed,
      panels: {
        ...DEFAULT_WORKSPACE_LAYOUT.panels,
        ...parsed.panels,
      },
      maximizedPanel: isPanelId(parsed.maximizedPanel) ? parsed.maximizedPanel : null,
    });
  } catch {
    return resetWorkspaceLayout();
  }
}

export function saveWorkspaceLayout(
  layout: WorkspaceLayoutState,
  storage: WorkspaceLayoutStorage = localStorage,
) {
  storage.setItem(WORKSPACE_LAYOUT_STORAGE_KEY, JSON.stringify(clampWorkspaceLayout(layout)));
}

export function isPanelId(value: unknown): value is WorkspacePanelId {
  return value === 'outliner' || value === 'nodes' || value === 'viewport' || value === 'inspector' || value === 'status';
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}
