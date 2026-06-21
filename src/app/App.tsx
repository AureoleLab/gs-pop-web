import { ErrorBoundary } from '@/app/ErrorBoundary';
import { EditorShell } from '@/app/layout/EditorShell';

export function App() {
  return (
    <ErrorBoundary>
      <EditorShell />
    </ErrorBoundary>
  );
}
