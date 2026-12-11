"""Draws the result figures from results/csv/*.csv into results/*.png.

Usage: python3 src/plot/plot_results.py
Requires: matplotlib (pip install -r requirements.txt)
"""
import csv
from collections import defaultdict
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
CSV_DIR = ROOT / "results" / "csv"
OUT_DIR = ROOT / "results"

LABELS = {"euler": "Euler", "semiImplicit": "Semi-implicit Euler", "rk4": "RK4"}
COLORS = {"euler": "#d1495b", "semiImplicit": "#edae49", "rk4": "#00798c"}
MARKERS = {"euler": "o", "semiImplicit": "s", "rk4": "^"}
MACHINE_FLOOR = 1e-16  # errors at round-off level are drawn at this floor on log axes


def read_csv(name):
    with open(CSV_DIR / f"{name}.csv", newline="") as f:
        return list(csv.DictReader(f))


def by_method(rows, x_key, y_key, floor=None):
    series = defaultdict(lambda: ([], []))
    for r in rows:
        y = float(r[y_key])
        if floor is not None:
            y = max(y, floor)
        series[r["method"]][0].append(float(r[x_key]))
        series[r["method"]][1].append(y)
    return series


def style(ax, title, xlabel, ylabel):
    ax.set_title(title)
    ax.set_xlabel(xlabel)
    ax.set_ylabel(ylabel)
    ax.grid(True, which="both", alpha=0.3)
    ax.legend()


def save(fig, name):
    fig.tight_layout()
    fig.savefig(OUT_DIR / name, dpi=150)
    plt.close(fig)
    print("saved", name)


def plot_analytic():
    s = by_method(read_csv("exp1_analytic_range"), "dt", "abs_error_m", MACHINE_FLOOR)
    fig, ax = plt.subplots(figsize=(6.4, 4.4))
    for m, (x, y) in s.items():
        # Euler and semi-implicit Euler have equal error size here (opposite sign), so draw Euler dashed on top
        ls = "--" if m == "euler" else "-"
        ax.loglog(x, y, marker=MARKERS[m], color=COLORS[m], label=LABELS[m], ls=ls, zorder=3 if m == "euler" else 2)
    style(ax, "No drag: landing error vs. analytic range", "time step dt [s]", "|x_land - R_exact| [m]")
    save(fig, "analytic_range_error.png")


def plot_order(summary_slopes=None):
    rows = read_csv("exp2_order_of_accuracy")
    s = by_method(rows, "dt", "position_error_m", MACHINE_FLOOR)
    fig, ax = plt.subplots(figsize=(6.4, 4.4))
    for m, (x, y) in s.items():
        label = LABELS[m]
        if summary_slopes:
            label += f" (slope {summary_slopes[m]:.2f})"
        ax.loglog(x, y, marker=MARKERS[m], color=COLORS[m], label=label)
    # reference slopes 1 and 4 anchored at the largest dt
    x0 = max(s["euler"][0])
    for order, m in ((1, "euler"), (4, "rk4")):
        y0 = s[m][1][s[m][0].index(x0)]
        xs = [x0, x0 / 16]
        ax.loglog(xs, [y0, y0 / 16 ** order], "k--", lw=0.8)
        ax.annotate(f"slope {order}", (xs[1], y0 / 16 ** order), fontsize=8)
    style(ax, "Drag + wind: position error at t = 2 s", "time step dt [s]", "position error [m]")
    save(fig, "order_of_accuracy.png")


def plot_judgment():
    s = by_method(read_csv("exp3_hit_judgment_mismatch"), "dt", "mismatch_rate")
    fig, ax = plt.subplots(figsize=(6.4, 4.4))
    for m, (x, y) in s.items():
        ax.semilogx(x, [100 * v for v in y], marker=MARKERS[m], color=COLORS[m], label=LABELS[m])
    style(ax, "Hit/miss verdict different from reference (1,000 shots)", "time step dt [s]", "mismatch rate [%]")
    save(fig, "hit_judgment_mismatch.png")


def plot_solver():
    rows = read_csv("exp4_computer_player")
    groups = defaultdict(list)
    for r in rows:
        groups[f"{LABELS[r['method']]}\ndt={r['dt']} s"].append(int(r["hit"]))
    names = list(groups)
    rates = [100 * sum(v) / len(v) for v in groups.values()]
    fig, ax = plt.subplots(figsize=(6.4, 4.4))
    bars = ax.bar(names, rates, color=["#00798c", "#d1495b", "#d1495b"][: len(names)])
    ax.bar_label(bars, fmt="%.0f%%")
    ax.set_ylim(0, 110)
    ax.set_title("Computer player: real hit rate on 100 random stages")
    ax.set_ylabel("hit rate judged by reference [%]")
    ax.grid(True, axis="y", alpha=0.3)
    save(fig, "computer_player_hit_rate.png")


def plot_snr():
    rows = read_csv("exp5_snr_vs_time")
    s = by_method(rows, "ms_per_run", "snr_db")
    fig, ax = plt.subplots(figsize=(6.4, 4.4))
    for m, (x, y) in s.items():
        ax.semilogx(x, y, marker=MARKERS[m], color=COLORS[m], label=LABELS[m])
    ax.axhline(40, color="gray", ls=":", lw=1)
    ax.annotate("40 dB", (min(min(v[0]) for v in s.values()), 42), fontsize=8, color="gray")
    style(ax, "Performance: accuracy vs. computation time", "computation time per 2 s flight [ms]", "trajectory SNR [dB]")
    save(fig, "snr_vs_time.png")


def plot_float32():
    rows = read_csv("exp6_float32_vs_float64")
    fig, ax = plt.subplots(figsize=(6.4, 4.4))
    for m in ("euler", "rk4"):
        for prec, ls in (("float64", "-"), ("float32", "--")):
            pts = [(float(r["dt"]), max(float(r["position_error_m"]), MACHINE_FLOOR))
                   for r in rows if r["method"] == m and r["precision"] == prec]
            x, y = zip(*pts)
            ax.loglog(x, y, ls=ls, marker=MARKERS[m], color=COLORS[m], label=f"{LABELS[m]} {prec}")
    style(ax, "Round-off: float32 vs float64 (no drag, t = 2 s)", "time step dt [s]", "position error [m]")
    save(fig, "float32_vs_float64.png")


def main():
    import json

    slopes = None
    summary = OUT_DIR / "summary.json"
    if summary.exists():
        slopes = json.loads(summary.read_text())["exp2_order"]["slopes"]
    plot_analytic()
    plot_order(slopes)
    plot_judgment()
    plot_solver()
    plot_snr()
    plot_float32()


if __name__ == "__main__":
    main()
