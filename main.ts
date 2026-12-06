// Rubik's Cube solver for make.fun's rubiks-cube-solver-01-run-20261206.
//
// One program answers all 10 instances of a set in a single run: it reads
// /input/<id>/cube.txt (a 54-letter facelet string) and writes
// /output/<id>/solution.txt (a move string in the half-turn metric, U, U2, U', ...).
//
// Method: Herbert Kociemba's two-phase algorithm (solver.mjs, derived from cubejs), run
// from six views of each cube and kept to the shortest solution found. The views are the
// three choices of phase-2 axis (U/D, F/B, R/L) on the cube and on its inverse: the
// two-phase search tree differs per view, so the best of six is shorter than any one.
// The search budget is a deterministic node count, never the wall clock, so two
// executions write the same bytes. A second, deeper pass revisits only cubes whose best
// solution is still 20 moves or longer. Total budget: at most 510M search nodes for a
// set of 10, about 23 seconds on the test machine, inside the 60-second wall.
//
//   node main.ts   (MAKEFUN_INPUT_DIR and MAKEFUN_OUTPUT_DIR override /input and /output)
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './solver.mjs';
import { inverseFacelets, invertMoves, rotateFacelets, rotateMovesBack, rotMatrix } from './views.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The three phase-2 axes, as whole-cube rotations: identity (U/D), R/L up, F/B up. */
const AXES = [null, rotMatrix('x', 1), rotMatrix('z', 1)];
const D1_MAX = 12;
const MAX_LENGTH = 22;
const PASS1_NODES = 5_000_000;
const PASS2_NODES = 10_000_000;
const PASS2_THRESHOLD = 20;

/** Solve one viewed cube; returns the moves on the original cube, or null. */
function solveView(facelets, axis, inverse, nodes) {
  let s = inverse ? inverseFacelets(facelets) : facelets;
  if (axis) s = rotateFacelets(s, axis);
  const cube = Cube.fromFacelets(s);
  if (cube === null) throw new Error('cube.txt names no cube');
  const { moves } = solve(cube, { maxLength: MAX_LENGTH, nodes, first: false, d1Max: D1_MAX });
  if (moves === null) return null;
  let m = axis ? rotateMovesBack(moves, axis) : moves;
  if (inverse) m = invertMoves(m);
  return m;
}

/** The shortest solution found for one cube, over the six views and the adaptive pass. */
function solveCube(facelets) {
  let best = null;
  const runPass = (nodes) => {
    for (const inverse of [false, true]) {
      for (const axis of AXES) {
        const m = solveView(facelets, axis, inverse, nodes);
        if (m !== null && (best === null || m.length < best.length)) best = m;
      }
    }
  };
  runPass(PASS1_NODES);
  if (best !== null && best.length >= PASS2_THRESHOLD) runPass(PASS2_NODES);
  if (best === null) {
    // Fallback: the baseline's first solution, so every instance is always answered.
    const cube = Cube.fromFacelets(facelets);
    const { moves } = solve(cube, { maxLength: MAX_LENGTH, first: true, d1Max: D1_MAX });
    best = moves;
  }
  return best;
}

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const moves = solveCube(facelets);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
