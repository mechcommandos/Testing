import { describe, expect, it } from 'vitest';
import { smoothNormals } from '../../src/core/smoothNormals';

/** Two quads (flat-shaded: own vertices per face) meeting on the edge x = 0, folded by `deg`. */
function fold(deg: number): { positions: number[]; normals: number[]; indices: number[] } {
  const a = (deg * Math.PI) / 180;
  const quad = (p: number[][], n: number[]) => ({ positions: p.flat(), normals: [n, n, n, n].flat() });
  const left = quad([[-1, 0, 0], [0, 0, 0], [0, 0, 1], [-1, 0, 1]], [0, 1, 0]);
  const right = quad([[0, 0, 0], [Math.cos(a), -Math.sin(a), 0], [Math.cos(a), -Math.sin(a), 1], [0, 0, 1]], [Math.sin(a), Math.cos(a), 0]);
  return { positions: [...left.positions, ...right.positions], normals: [...left.normals, ...right.normals], indices: [0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6] };
}

describe('soft shapes (D30): smoothed normals', () => {
  it('rounds a gentle fold: both sides share one normal on the edge, the outer corners keep theirs', () => {
    const m = fold(30);
    const n = smoothNormals(m.positions, m.normals, m.indices);
    // Vertex 1 (left quad) and vertex 4 (right quad) sit on the shared edge.
    for (let k = 0; k < 3; k++) expect(n[1 * 3 + k]!).toBeCloseTo(n[4 * 3 + k]!, 6);
    expect(n[1 * 3]!).toBeGreaterThan(0.1);
    expect(Array.from(n.slice(0, 3))).toEqual([0, 1, 0]);
    for (let v = 0; v < 8; v++) expect(Math.hypot(n[v * 3]!, n[v * 3 + 1]!, n[v * 3 + 2]!)).toBeCloseTo(1, 6);
  });

  it('keeps a sharp edge sharp (a crystal, a crate)', () => {
    const m = fold(80);
    const n = smoothNormals(m.positions, m.normals, m.indices);
    expect(Array.from(n)).toEqual(Array.from(new Float32Array(m.normals)));
  });

  it('works without indices and never returns an empty normal', () => {
    const positions = [0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const normals = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1];
    const n = smoothNormals(positions, normals, null);
    expect(Array.from(n.slice(9, 12))).toEqual([0, 0, 1]);
    expect(n[1]!).toBeCloseTo(1, 6);
  });
});
