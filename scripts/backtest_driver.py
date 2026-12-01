"""Backtest driver: evaluates random cases with the Python reference model.

Usage: python3 scripts/backtest_driver.py <cases.json>
Reads {model: [case, ...]} written by scripts/backtest.ts, evaluates every case with
docs/reference/pm_reference.py and prints {model: [result, ...]} as JSON on stdout.
A case that raises an exception yields {"error": "..."}. Non-finite floats become strings.
"""

from __future__ import annotations

import importlib.util
import json
import math
import sys
from pathlib import Path

sys.dont_write_bytecode = True  # keep docs/reference free of __pycache__

REF = Path(__file__).resolve().parent.parent / "docs" / "reference" / "pm_reference.py"


def load_reference():
    spec = importlib.util.spec_from_file_location("pm_reference", REF)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"cannot load {REF}")
    mod = importlib.util.module_from_spec(spec)
    sys.modules["pm_reference"] = mod
    spec.loader.exec_module(mod)
    return mod


pm = load_reference()


def clean(x):
    """Makes the result JSON-safe (dict keys as strings, NaN/inf as strings)."""
    if isinstance(x, float) and not math.isfinite(x):
        return str(x)
    if isinstance(x, dict):
        return {str(k): clean(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [clean(v) for v in x]
    return x


def fund_params(c: dict):
    return pm.FundParams(
        commitment=c["commitment"], life=c["life"], bow=c["bow"], growth=c["growth"], rc=list(c["rc"]),
        fee_ip=c["fee_ip"], fee_post=c["fee_post"], invest_period=c["invest_period"],
        hurdle=c["hurdle"], carry=c["carry"], catch_up=c["catch_up"],
    )


def run_fund(c: dict):
    rows, summary = pm.simulate_fund(fund_params(c))
    return {"rows": rows, "summary": summary}


def run_waterfall(c: dict):
    return pm.single_deal_waterfall(c["paid_in"], c["moic"], c["years"], c["hurdle"], c["carry"], c["catch_up"])


def run_lbo(c: dict):
    return pm.lbo(ebitda0=c["ebitda0"], m_in=c["m_in"], lev=c["lev"], g=c["g"], m_out=c["m_out"],
                  years=c["years"], paydown=c["paydown"])


def run_secondary(c: dict):
    return pm.secondary_discount(c["price_pct"], c["nav_growth"], c["years"])


def run_gate(c: dict):
    return pm.gate(c["requests_pct"], c["gate_pct"])


def run_pacing(c: dict):
    return {"nav": pm.pacing(c["commit"], c["years_committing"], c["horizon"], fund_params(c["fund"]))}


def run_kspme(c: dict):
    return {"pme": pm.ks_pme(c["flows_c"], c["flows_d"], c["nav_end"], c["index"])}


def run_stack(c: dict):
    return pm.capital_stack_loss(c["ev_drop"], tuple((n, s) for n, s in c["tranches"]))


RUNNERS = {
    "fund": run_fund,
    "waterfall": run_waterfall,
    "lbo": run_lbo,
    "secondary": run_secondary,
    "gate": run_gate,
    "pacing": run_pacing,
    "kspme": run_kspme,
    "stack": run_stack,
}


def main() -> None:
    cases = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    out = {}
    for model, items in cases.items():
        run = RUNNERS[model]
        results = []
        for c in items:
            try:
                results.append(clean(run(c)))
            except Exception as exc:  # noqa: BLE001 - report every failure to the TS side
                results.append({"error": f"{type(exc).__name__}: {exc}"})
        out[model] = results
    json.dump(out, sys.stdout)


if __name__ == "__main__":
    main()
