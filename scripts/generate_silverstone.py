"""Generate the exhibit with the original planner: python scripts/generate_silverstone.py optimized_raceline.py."""

import argparse
import csv
import json
from pathlib import Path
from runpy import run_path
from tempfile import TemporaryDirectory

import numpy as np


DATA = Path(__file__).resolve().parents[1] / "data"
SPACING = 1.0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("planner", type=Path, help="Path to Joshua's original planner source")
    planner = run_path(str(parser.parse_args().planner))

    cone_csv = DATA / "silverstone-cones.csv"
    cones = {"left": [], "right": []}
    with cone_csv.open() as source:
        for row in csv.DictReader(source):
            cones[row["type"]].append([float(row["x"]), float(row["y"])])

    left, right = (np.asarray(cones[side]) for side in ("left", "right"))
    midline = np.column_stack(planner["compute_midline_near_neighbor"](*left.T, *right.T))
    # Match the input to the solver in generate_raceline_csv.
    _, unique = np.unique(midline.round(6), axis=0, return_index=True)
    spline, _, _ = planner["fit_periodic_b_spline"](*midline[np.sort(unique)].T, s=3)
    baseline = planner["sample_spline_constant_distance_with_t_and_derivs"](spline, spacing=SPACING)

    with TemporaryDirectory() as directory:
        output = Path(directory) / "optimized.csv"
        planner["generate_raceline_csv"](str(cone_csv), str(output), spacing=SPACING, plot=False)
        with output.open() as source:
            optimized = np.asarray([[float(row["x"]), float(row["y"])] for row in csv.DictReader(source)])

    centerline = np.column_stack((baseline["x"], baseline["y"]))
    if any(len(line) < 3 or not np.isfinite(line).all() for line in (centerline, optimized)):
        raise RuntimeError("The planner did not produce two valid paths")

    geometry = {
        **cones,
        "centerline": centerline.round(3).tolist(),
        "minimumCurvature": optimized.round(3).tolist(),
    }
    (DATA / "silverstone-lines.json").write_text(json.dumps(geometry, separators=(",", ":")) + "\n")
    print(f"Exported {len(centerline)} centerline points and {len(optimized)} optimized waypoints")


if __name__ == "__main__":
    main()
