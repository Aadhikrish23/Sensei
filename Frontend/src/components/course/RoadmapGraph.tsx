import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Background, Controls, MarkerType, Position, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { CourseModule } from "../../api/course.api";
import { colors } from "../../theme/colors";
import { nextStep, stepOf } from "./groupStats";

const WIDTH = 210;
const HEIGHT = 68;
const GAP_X = 70;
const GAP_Y = 28;

// Each group sits one column right of the furthest group it builds on. With
// no "learn first" links at all, the groups follow each other in order.
const layout = (modules: CourseModule[]) => {
  const ids = new Set(modules.map((m) => m.id));
  const linked = modules.some((m) => m.after.some((id) => ids.has(id)));
  const after = new Map(
    modules.map((m, i) => [
      m.id,
      linked ? m.after.filter((id) => ids.has(id)) : i > 0 ? [modules[i - 1].id] : [],
    ]),
  );
  const depth = new Map<string, number>();
  const depthOf = (id: string, seen = new Set<string>()): number => {
    if (depth.has(id)) return depth.get(id)!;
    if (seen.has(id)) return 0;
    seen.add(id);
    const d = Math.max(-1, ...(after.get(id) ?? []).map((p) => depthOf(p, seen))) + 1;
    depth.set(id, d);
    return d;
  };
  const rows = new Map<number, number>();
  const place = new Map<string, { x: number; y: number }>();
  for (const m of modules) {
    const column = depthOf(m.id);
    const row = rows.get(column) ?? 0;
    rows.set(column, row + 1);
    place.set(m.id, { x: column * (WIDTH + GAP_X), y: row * (HEIGHT + GAP_Y) });
  }
  return { after, place };
};

const STYLE = {
  Done: { background: colors.accent.DEFAULT, color: colors["on-accent"], border: `1px solid ${colors.accent.DEFAULT}` },
  "In progress": { background: colors.raised, color: colors.fg, border: `2px solid ${colors.accent.DEFAULT}` },
  "Not started": { background: colors.surface, color: colors.fg, border: `1px solid ${colors.control}` },
} as const;

// The course's groups as boxes joined by "learn this first" arrows. The
// arrows advise an order; every group can still be opened.
export default function RoadmapGraph({ modules }: { modules: CourseModule[] }) {
  const navigate = useNavigate();
  const { nodes, edges } = useMemo(() => {
    const { after, place } = layout(modules);
    const done = new Set(modules.filter((m) => stepOf(m).status === "Done").map((m) => m.id));
    const nodes: Node[] = modules.map((m) => {
      const stats = stepOf(m);
      const waiting = stats.status === "Not started" && (after.get(m.id) ?? []).some((id) => !done.has(id));
      return {
        id: m.id,
        position: place.get(m.id)!,
        data: {
          label: `${m.title} · ${stats.workDone} of ${stats.work.length}`,
          step: nextStep(stats),
        },
        draggable: false,
        connectable: false,
        // Arrows run left to right, from what comes first.
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        ariaLabel: `${m.title}, ${stats.status.toLowerCase()}, ${stats.workDone} of ${stats.work.length} ${stats.noun} done${waiting ? ", earlier groups not finished" : ""}`,
        style: {
          ...STYLE[stats.status],
          ...(waiting ? { border: `1px dashed ${colors.control}`, color: colors.muted, background: colors.page } : {}),
          width: WIDTH,
          minHeight: HEIGHT,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 10,
          fontSize: 14,
          fontWeight: 600,
          padding: 10,
          cursor: "pointer",
        },
      };
    });
    const edges: Edge[] = modules.flatMap((m) =>
      (after.get(m.id) ?? []).map((from) => ({
        id: `${from}-${m.id}`,
        source: from,
        target: m.id,
        type: "smoothstep",
        style: { stroke: colors.control, strokeWidth: 1.5 },
        markerEnd: { type: MarkerType.ArrowClosed, color: colors.control },
      })),
    );
    return { nodes, edges };
  }, [modules]);

  const columns = Math.max(...nodes.map((n) => n.position.x), 0) / (WIDTH + GAP_X) + 1;
  const height = Math.min(620, Math.max(360, Math.max(...nodes.map((n) => n.position.y), 0) + HEIGHT + 140));

  return (
    <div
      className="overflow-hidden rounded-xl border bg-surface"
      style={{ height }}
      role="group"
      aria-label={`Roadmap graph, ${modules.length} groups in ${columns} steps`}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        fitView
        // Readable first: a wide course is panned rather than shrunk to fit.
        fitViewOptions={{ padding: 0.1, minZoom: 0.75, nodes: nodes.slice(0, 6).map((n) => ({ id: n.id })) }}
        minZoom={0.3}
        maxZoom={1.5}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable
        proOptions={{ hideAttribution: false }}
        colorMode="dark"
        onNodeClick={(_event, node) => navigate(`groups/${node.id}?step=${(node.data as { step: string }).step}`)}
      >
        <Background color={colors.line} gap={24} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
