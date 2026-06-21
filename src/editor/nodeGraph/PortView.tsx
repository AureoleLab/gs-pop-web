import type { GraphPort } from '@/pop/graph/GraphDocument';

export function PortView({ port }: { readonly port: GraphPort }) {
  return (
    <span className="pop-port-label" title={port.dataType}>
      {port.name}
    </span>
  );
}
