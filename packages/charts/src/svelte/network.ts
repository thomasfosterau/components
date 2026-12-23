export interface NetworkNode {
  readonly id: string;
  readonly label: string;
  readonly kind: string;
  readonly href: string;
}

export interface NetworkEdge {
  readonly source: string;
  readonly target: string;
  readonly kind: string;
}

export interface NetworkData {
  readonly nodes: readonly NetworkNode[];
  readonly edges: readonly NetworkEdge[];
}

export interface NetworkNeighbour {
  readonly node: NetworkNode;
  readonly edge: NetworkEdge;
}

export interface NetworkLayoutNode extends NetworkNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fixed: boolean;
}

export interface NetworkLayoutEdge {
  readonly source: number;
  readonly target: number;
  readonly kind: string;
}

export interface NetworkLayout {
  readonly nodes: readonly NetworkLayoutNode[];
  readonly edges: readonly NetworkLayoutEdge[];
}

export interface NetworkPoint {
  readonly x: number;
  readonly y: number;
}

export interface NetworkViewport {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly zoom: number;
}

export const panNetworkViewport = (
  viewport: NetworkViewport,
  dx: number,
  dy: number,
): NetworkViewport => ({
  ...viewport,
  offsetX: viewport.offsetX + dx,
  offsetY: viewport.offsetY + dy,
});

export const zoomNetworkViewport = (
  viewport: NetworkViewport,
  point: NetworkPoint,
  factor: number,
): NetworkViewport => {
  const zoom = Math.max(0.25, Math.min(4, viewport.zoom * factor));
  const anchorX = (point.x - viewport.offsetX) / viewport.zoom;
  const anchorY = (point.y - viewport.offsetY) / viewport.zoom;
  return {
    zoom,
    offsetX: point.x - anchorX * zoom,
    offsetY: point.y - anchorY * zoom,
  };
};

const uniqueNodes = (nodes: readonly NetworkNode[]): NetworkNode[] => {
  const byId = new Map<string, NetworkNode>();
  for (const node of nodes) {
    if (!byId.has(node.id)) byId.set(node.id, node);
  }
  return [...byId.values()];
};

const validEdges = (
  nodes: readonly NetworkNode[],
  edges: readonly NetworkEdge[],
): NetworkEdge[] => {
  const ids = new Set(nodes.map((node) => node.id));
  return edges.filter((edge) => ids.has(edge.source) && ids.has(edge.target));
};

/**
 * Two fingers moving from `before` to `after`: the graph follows their
 * midpoint, and zooms about it by how far they spread. Any other number of
 * fingers leaves the viewport alone.
 */
export const pinchNetworkViewport = (
  viewport: NetworkViewport,
  before: readonly NetworkPoint[],
  after: readonly NetworkPoint[],
): NetworkViewport => {
  const from = twoFingers(before);
  const to = twoFingers(after);
  if (from === undefined || to === undefined) return viewport;
  const panned = panNetworkViewport(viewport, to.x - from.x, to.y - from.y);
  return from.spread === 0 ? panned : zoomNetworkViewport(panned, to, to.spread / from.spread);
};

/** Two points' midpoint and the distance between them. */
const twoFingers = (
  points: readonly NetworkPoint[],
): (NetworkPoint & { readonly spread: number }) | undefined => {
  const [a, b] = points;
  if (a === undefined || b === undefined || points.length > 2) return undefined;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, spread: Math.hypot(a.x - b.x, a.y - b.y) };
};

export const selectNetwork = (
  nodes: readonly NetworkNode[],
  edges: readonly NetworkEdge[],
  focusId?: string,
  hops = 1,
): NetworkData => {
  const selectedNodes = uniqueNodes(nodes);
  const selectedEdges = validEdges(selectedNodes, edges);
  if (focusId === undefined) return { nodes: selectedNodes, edges: selectedEdges };
  if (!selectedNodes.some((node) => node.id === focusId)) return { nodes: [], edges: [] };

  const adjacency = new Map<string, string[]>();
  for (const node of selectedNodes) adjacency.set(node.id, []);
  for (const edge of selectedEdges) {
    adjacency.get(edge.source)?.push(edge.target);
    if (edge.source !== edge.target) adjacency.get(edge.target)?.push(edge.source);
  }

  const visited = new Set([focusId]);
  let frontier = [focusId];
  const limit = Number.isNaN(hops)
    ? 0
    : Math.min(selectedNodes.length, Math.max(0, Math.floor(hops)));
  for (let depth = 0; depth < limit && frontier.length > 0; depth += 1) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const neighbour of adjacency.get(id) ?? []) {
        if (visited.has(neighbour)) continue;
        visited.add(neighbour);
        next.push(neighbour);
      }
    }
    frontier = next;
  }

  return {
    nodes: selectedNodes.filter((node) => visited.has(node.id)),
    edges: selectedEdges.filter((edge) => visited.has(edge.source) && visited.has(edge.target)),
  };
};

export const buildNetworkNeighbours = (
  data: NetworkData,
): ReadonlyMap<string, readonly NetworkNeighbour[]> => {
  const nodes = new Map(data.nodes.map((node) => [node.id, node]));
  const neighbours = new Map<string, NetworkNeighbour[]>(data.nodes.map((node) => [node.id, []]));
  for (const edge of data.edges) {
    const source = nodes.get(edge.source);
    const target = nodes.get(edge.target);
    if (source === undefined || target === undefined) continue;
    neighbours.get(edge.source)?.push({ node: target, edge });
    if (edge.source !== edge.target) {
      neighbours.get(edge.target)?.push({ node: source, edge });
    }
  }
  return neighbours;
};

export const createNetworkLayout = (
  nodes: readonly NetworkNode[],
  edges: readonly NetworkEdge[],
  width: number,
  height: number,
  centerId?: string,
): NetworkLayout => {
  const selectedNodes = uniqueNodes(nodes);
  const indexes = new Map(selectedNodes.map((node, index) => [node.id, index]));
  const radius = Math.max(20, Math.min(width, height) * 0.36);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const positions = selectedNodes.map((_node, index) => {
    if (selectedNodes.length === 1) return { x: width / 2, y: height / 2 };
    const distance = radius * Math.sqrt((index + 0.5) / selectedNodes.length);
    const angle = index * goldenAngle;
    return {
      x: width / 2 + Math.cos(angle) * distance,
      y: height / 2 + Math.sin(angle) * distance,
    };
  });

  const centerIndex = selectedNodes.findIndex((node) => node.id === centerId);
  if (centerIndex >= 0) {
    const center = positions[centerIndex];
    if (center !== undefined) {
      const dx = width / 2 - center.x;
      const dy = height / 2 - center.y;
      for (const position of positions) {
        position.x += dx;
        position.y += dy;
      }
    }
  }

  return {
    nodes: selectedNodes.map((node, index) => ({
      ...node,
      x: positions[index]?.x ?? width / 2,
      y: positions[index]?.y ?? height / 2,
      vx: 0,
      vy: 0,
      fixed: node.id === centerId,
    })),
    edges: validEdges(selectedNodes, edges).flatMap((edge) => {
      const source = indexes.get(edge.source);
      const target = indexes.get(edge.target);
      return source === undefined || target === undefined
        ? []
        : [{ source, target, kind: edge.kind }];
    }),
  };
};

const REPULSION = 1400;
const LINK_DISTANCE = 72;
const LINK_STRENGTH = 0.018;
const CENTER_STRENGTH = 0.003;
const VELOCITY_DECAY = 0.82;
const MAX_SPEED = 24;
const MARGIN = 24;

export const advanceNetworkLayout = (
  layout: NetworkLayout,
  width: number,
  height: number,
  alpha: number,
): NetworkLayout => {
  const nodes = layout.nodes.map((node) => ({ ...node }));
  const forces = new Float64Array(nodes.length * 2);

  for (let leftIndex = 0; leftIndex < nodes.length; leftIndex += 1) {
    const left = nodes[leftIndex];
    if (left === undefined) continue;
    for (let rightIndex = leftIndex + 1; rightIndex < nodes.length; rightIndex += 1) {
      const right = nodes[rightIndex];
      if (right === undefined) continue;
      let dx = right.x - left.x;
      let dy = right.y - left.y;
      let distanceSquared = dx * dx + dy * dy;
      if (distanceSquared < 0.0001) {
        dx = (leftIndex + rightIndex) % 2 === 0 ? 1 : -1;
        dy = (leftIndex * rightIndex) % 2 === 0 ? 1 : -1;
        distanceSquared = 2;
      }
      const distance = Math.sqrt(distanceSquared);
      const force = (REPULSION * alpha) / distanceSquared;
      const fx = (dx / distance) * force;
      const fy = (dy / distance) * force;
      const leftForce = leftIndex * 2;
      const rightForce = rightIndex * 2;
      forces[leftForce] = (forces[leftForce] ?? 0) - fx;
      forces[leftForce + 1] = (forces[leftForce + 1] ?? 0) - fy;
      forces[rightForce] = (forces[rightForce] ?? 0) + fx;
      forces[rightForce + 1] = (forces[rightForce + 1] ?? 0) + fy;
    }
  }

  for (const edge of layout.edges) {
    if (edge.source === edge.target) continue;
    const source = nodes[edge.source];
    const target = nodes[edge.target];
    if (source === undefined || target === undefined) continue;
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const force = (distance - LINK_DISTANCE) * LINK_STRENGTH * alpha;
    const fx = (dx / distance) * force;
    const fy = (dy / distance) * force;
    const sourceForce = edge.source * 2;
    const targetForce = edge.target * 2;
    forces[sourceForce] = (forces[sourceForce] ?? 0) + fx;
    forces[sourceForce + 1] = (forces[sourceForce + 1] ?? 0) + fy;
    forces[targetForce] = (forces[targetForce] ?? 0) - fx;
    forces[targetForce + 1] = (forces[targetForce + 1] ?? 0) - fy;
  }

  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index];
    if (node === undefined) continue;
    const forceX = forces[index * 2] ?? 0;
    const forceY = forces[index * 2 + 1] ?? 0;
    if (node.fixed) {
      node.vx = 0;
      node.vy = 0;
      continue;
    }

    let vx = (node.vx + forceX + (width / 2 - node.x) * CENTER_STRENGTH * alpha) * VELOCITY_DECAY;
    let vy = (node.vy + forceY + (height / 2 - node.y) * CENTER_STRENGTH * alpha) * VELOCITY_DECAY;
    if (node.x < MARGIN) vx += (MARGIN - node.x) * 0.08 * alpha;
    if (node.x > width - MARGIN) vx -= (node.x - (width - MARGIN)) * 0.08 * alpha;
    if (node.y < MARGIN) vy += (MARGIN - node.y) * 0.08 * alpha;
    if (node.y > height - MARGIN) vy -= (node.y - (height - MARGIN)) * 0.08 * alpha;

    const speed = Math.hypot(vx, vy);
    if (speed > MAX_SPEED) {
      vx = (vx / speed) * MAX_SPEED;
      vy = (vy / speed) * MAX_SPEED;
    }
    node.vx = vx;
    node.vy = vy;
    node.x += vx;
    node.y += vy;
  }

  return { ...layout, nodes };
};

export const moveNetworkNode = (
  layout: NetworkLayout,
  id: string,
  x: number,
  y: number,
  fixed: boolean,
): NetworkLayout => ({
  ...layout,
  nodes: layout.nodes.map((node) =>
    node.id === id ? { ...node, x, y, vx: 0, vy: 0, fixed } : node,
  ),
});

export const settleNetworkLayout = (
  layout: NetworkLayout,
  width: number,
  height: number,
  iterations = 120,
): NetworkLayout => {
  let settled = layout;
  let alpha = 1;
  for (let iteration = 0; iteration < iterations; iteration += 1) {
    alpha *= 0.94;
    settled = advanceNetworkLayout(settled, width, height, alpha);
  }
  return settled;
};
