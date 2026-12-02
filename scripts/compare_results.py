"""Vergleicht einen eigenen Lauf mit den Referenzergebnissen in diesem Repository.

    python run_experiments.py --output mein_lauf
    python scripts/compare_results.py results/summary.csv mein_lauf/results/summary.csv

Zeilen werden über Korpus, Repräsentation, Verfahren, Label und alle Parameterspalten
zugeordnet. Für jede Metrik wird die größte absolute Abweichung ausgegeben; Zeilen,
die stärker als die Toleranz abweichen, werden aufgelistet.
"""

import argparse
import sys

import pandas as pd

METRICS = ["n_clusters", "noise_ratio", "silhouette_clustered", "silhouette_all",
           "ari_all", "ami_all", "v_measure_all", "ami_clustered", "coverage"]


def key_columns(frame: pd.DataFrame) -> list[str]:
    params = sorted(c for c in frame.columns if c.startswith("param_") and c != "param_eps")
    return ["corpus", "representation", "method", "label"] + params


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("reference", help="summary.csv der Referenz")
    parser.add_argument("mine", help="summary.csv des eigenen Laufs")
    parser.add_argument("--tolerance", type=float, default=0.01, help="erlaubte Abweichung")
    args = parser.parse_args()

    ref, mine = pd.read_csv(args.reference), pd.read_csv(args.mine)
    keys = [c for c in key_columns(ref) if c in mine.columns]
    for frame in (ref, mine):
        frame[keys] = frame[keys].astype(str)
    merged = ref.merge(mine, on=keys, suffixes=("_ref", "_mine"))
    print(f"Zeilen Referenz: {len(ref)}, eigener Lauf: {len(mine)}, zugeordnet: {len(merged)}")
    if merged.empty:
        print("Keine passenden Zeilen. Wurden dieselben Korpora und Repräsentationen gerechnet?")
        return 1

    worst = 0.0
    for m in METRICS:
        if f"{m}_ref" not in merged:
            continue
        diff = (merged[f"{m}_ref"] - merged[f"{m}_mine"]).abs()
        worst = max(worst, float(diff.max(skipna=True) or 0))
        print(f"{m:22s} max. Abweichung {diff.max(skipna=True):.4f}")
        bad = merged[diff > args.tolerance]
        for _, row in bad.head(10).iterrows():
            print(f"    {row['corpus']}/{row['representation']}/{row['method']}/{row['label']}: "
                  f"{row[f'{m}_ref']:.4f} gegen {row[f'{m}_mine']:.4f}")
    print("OK: Alle Metriken stimmen innerhalb der Toleranz überein." if worst <= args.tolerance
          else f"Einige Werte weichen um mehr als {args.tolerance} ab, siehe Liste oben.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
