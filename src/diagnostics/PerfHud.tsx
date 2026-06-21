import { useAppStore } from '@/app/store/useAppStore';

export function PerfHud() {
  const frameStats = useAppStore((state) => state.frameStats);
  const gpuSimulation = useAppStore((state) => state.gpuSimulation);
  const viewerQuality = useAppStore((state) => state.viewerQuality);

  return (
    <div className="perf-hud" data-testid="perf-hud" aria-label="Performance HUD">
      <span>{frameStats.fps.toFixed(0)} FPS</span>
      <span>{frameStats.frameTimeMs.toFixed(1)} ms</span>
      <span>{gpuSimulation.particleCount.toLocaleString()} particles</span>
      <span>{viewerQuality.preset}</span>
      <span>{gpuSimulation.memoryEstimate}</span>
    </div>
  );
}
