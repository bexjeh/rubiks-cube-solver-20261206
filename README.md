# Rubik's Cube solver

[![make.fun bounty](https://img.shields.io/badge/make.fun-rubiks--cube--solver--01--run--20261206-blue)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)

A solver for [make.fun's Rubik's Cube solver bounty](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
(`rubiks-cube-solver-01-run-20261206`): one program answers all 10 scrambled 3x3x3 cubes
of a set in a single run, with the shortest move string it can find in the half-turn
metric.

## Method

Herbert Kociemba's two-phase algorithm (`solver.mjs`, derived from cubejs 1.3.2 —
see `NOTICE`), run from **six views** of each cube and kept to the shortest solution:

- the three choices of phase-2 axis (U/D, F/B, R/L), implemented as whole-cube
  relabellings in `views.mjs`;
- each of those on the cube and on its inverse (a solution of the inverse, inverted,
  solves the original with the same length, but the search tree is different).

Two things make the search count. First, the phase-1 depth is capped at 12: good
two-phase solutions never need a deeper phase 1, and the cap focuses the budget where
short solutions live. Second, the budget is a **deterministic node count**, never the
wall clock, so two executions write the same bytes. A second, deeper pass revisits
only cubes whose best solution is still 20 moves or longer. If no view finds a
solution, the program falls back to the first two-phase solution, so every instance
is always answered.

## Results (practice set, kit's `grade-local`)

| | house baseline (two-phase 1.0.0) | this solver |
|---|---|---|
| Solutions (moves) | 22, 22, 22, 22, 20, 22, 22, 22, 22, 21 | 19, 20, 19, 19, 19, 19, 20, 19, 20, 16 |
| Practice-set score | ~585,000 | **705,768** |
| Wall time (10 cubes) | ~2 s | ~19 s (limit 60 s) |

The score is `1000 × mean` of per-instance points, where a solved instance earns
`200 + 800 × (par/moves)²` and `par` is the scramble length minus two. The house
baseline's first-solution-at-22-moves strategy is the floor to beat; this solver
beats it by ~121,000 points on the practice set.

## Usage

```sh
node main.ts
```

Reads `/input/<id>/cube.txt` and writes `/output/<id>/solution.txt` for each
instance `i001`–`i010`. The directories can be overridden:

```sh
MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node 22, standard library only — nothing is installed, and the program reads
nothing outside its own files, `/input`, `/output` and `/tmp`.

## Layout

- `main.ts` — entry point: reads the set, solves each cube, writes the answers.
- `solver.mjs` — the two-phase search (coordinates, move and pruning tables).
- `cube.mjs` — the cubie model: face turns, facelet strings, move parsing.
- `views.mjs` — whole-cube relabellings (axis changes, inverse) and move mapping.
- `package.json` — `{"type": "module"}` so Node parses `main.ts` as ESM.
- `LICENSE` — MIT; `NOTICE` — cubejs attribution.

## License

MIT — see `LICENSE`. The two-phase code derives from cubejs 1.3.2 (MIT);
its copyright and licence are reproduced in `NOTICE`.
