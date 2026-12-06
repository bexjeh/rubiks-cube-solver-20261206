// Whole-cube views: relabel a cube state so the two-phase solver sees it from another
// axis, or inverted. A relabelling is a rigid rotation (or the inverse) of the cube: the
// facelet string is defined relative to the centres, so a view permutes both the facelet
// positions and the colour letters, keeping the centres valid. A solution found for a view
// maps back to a solution of the original cube (faces renamed, powers kept for rotations,
// and the move sequence inverted for the inverse view). Pure: reads nothing but its
// arguments. Deterministic.

import { Cube } from './cube.mjs';

const FACES = 'URFDLB';
// Outward normal of each face, and the row (top to bottom) and column (left to right)
// directions of its 3x3 picture, as in the kit's net (generator/subject/cube.mjs):
// on U the bottom row is F, on D the top row is F; R's columns run F to B, L's B to F,
// B's R to L; every face's rows run U to D.
const NORM = { U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1] };
const ROWDIR = { U: [0, 0, 1], D: [0, 0, -1], R: [0, -1, 0], L: [0, -1, 0], F: [0, -1, 0], B: [0, -1, 0] };
const COLDIR = { U: [1, 0, 0], D: [1, 0, 0], R: [0, 0, -1], L: [0, 0, 1], F: [1, 0, 0], B: [-1, 0, 0] };

const applyMat = (M, v) => [
  M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
  M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
  M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
];
const transpose = (M) => [[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]];
const faceOfNormal = (n) => {
  for (const f of FACES) if (NORM[f][0] === n[0] && NORM[f][1] === n[1] && NORM[f][2] === n[2]) return f;
  throw new Error('no face has normal ' + n);
};
const posOf = (face, r, c) => {
  const n = NORM[face], rd = ROWDIR[face], cd = COLDIR[face];
  return [n[0] + rd[0] * (r - 2) + cd[0] * (c - 2), n[1] + rd[1] * (r - 2) + cd[1] * (c - 2), n[2] + rd[2] * (r - 2) + cd[2] * (c - 2)];
};
const rcOf = (face, p) => {
  const n = NORM[face], rd = ROWDIR[face], cd = COLDIR[face];
  const d = [p[0] - n[0], p[1] - n[1], p[2] - n[2]];
  return [d[0] * rd[0] + d[1] * rd[1] + d[2] * rd[2] + 2, d[0] * cd[0] + d[1] * cd[1] + d[2] * cd[2] + 2];
};

/** A rotation matrix: k quarter turns about axis 'x' | 'y' | 'z', right-hand rule. */
export function rotMatrix(axis, k) {
  const c = [1, 0, -1, 0][((k % 4) + 4) % 4];
  const s = [0, 1, 0, -1][((k % 4) + 4) % 4];
  const R = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const [a, b] = axis === 'x' ? [1, 2] : axis === 'y' ? [2, 0] : [0, 1];
  R[a][a] = c; R[a][b] = -s; R[b][a] = s; R[b][b] = c;
  return R;
}

/** The facelet string of the cube seen after the rigid rotation M. */
export function rotateFacelets(s, M) {
  const out = new Array(54);
  for (let fi = 0; fi < 6; fi++) {
    for (let r = 1; r <= 3; r++) {
      for (let c = 1; c <= 3; c++) {
        const face = FACES[fi];
        const p2 = applyMat(M, posOf(face, r, c));
        const f2 = faceOfNormal(applyMat(M, NORM[face]));
        const [r2, c2] = rcOf(f2, p2);
        const oldLetter = s[9 * fi + (r - 1) * 3 + (c - 1)];
        // The colour named by oldLetter (that face's centre) is now called by the face it rotated to.
        out[9 * FACES.indexOf(f2) + (r2 - 1) * 3 + (c2 - 1)] = faceOfNormal(applyMat(M, NORM[oldLetter]));
      }
    }
  }
  return out.join('');
}

/** Map a move list found on the rotated cube back to moves on the original cube. */
export function rotateMovesBack(moves, M) {
  const Minv = transpose(M);
  return moves.map((m) => {
    const f2 = faceOfNormal(applyMat(Minv, NORM[FACES[(m / 3) | 0]]));
    return FACES.indexOf(f2) * 3 + (m % 3);
  });
}

/** The inverse cube state, as a facelet string. */
export function inverseFacelets(s) {
  const cube = Cube.fromFacelets(s);
  if (cube === null) throw new Error('not a cube facelet string');
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    inv.cp[cube.cp[i]] = i;
    inv.co[cube.cp[i]] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[cube.ep[i]] = i;
    inv.eo[cube.ep[i]] = cube.eo[i];
  }
  return inv.toFacelets();
}

/** Invert a move list: reverse the order, invert each move (quarter turns swap direction). */
export function invertMoves(moves) {
  return moves.slice().reverse().map((m) => ((m / 3) | 0) * 3 + (m % 3 === 0 ? 2 : m % 3 === 2 ? 0 : 1));
}
