"""Shared figure style: thin marks, recessive axes, fixed categorical order."""
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

SERIES = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"]
GRAY = "#9a9a9a"
TEXT = "#191919"
TEXT2 = "#666666"


def setup():
    plt.rcParams.update({
        "figure.dpi": 150, "savefig.dpi": 200, "font.size": 10,
        "axes.edgecolor": "#cccccc", "axes.labelcolor": TEXT2, "axes.titlesize": 11,
        "axes.titleweight": "bold", "axes.titlecolor": TEXT, "axes.titlelocation": "left",
        "axes.spines.top": False, "axes.spines.right": False,
        "xtick.color": TEXT2, "ytick.color": TEXT2, "axes.grid": True,
        "grid.color": "#ececec", "grid.linewidth": 0.8, "lines.linewidth": 2.0,
        "legend.frameon": False, "savefig.bbox": "tight", "font.family": "DejaVu Sans",
    })
    return plt
