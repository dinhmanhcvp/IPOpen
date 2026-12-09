"""Xuất số chuẩn (golden) từ model/financial_model.py cho test của nền tảng DứaTex OS.
Chạy: python3 model/export_golden.py  -> platform/data/model_golden.json
Không thay đổi mô hình; chỉ gọi run() với các kịch bản trong thuyết minh."""
import io, contextlib, json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
with contextlib.redirect_stdout(io.StringIO()):
    import financial_model as fm

SCEN = {
    "base": {},
    "price_-5": {"price": 321100},
    "price_-10": {"price": 304200},
    "raw_self_200k": {"raw_self": 200000},
    "double_bad": {"price": 321100, "raw_self": 200000},
    "volume_80": {"util_mult": 0.8},
    "raw_buy_+5": {"raw_buy": 273000},
    "buy_only": {"raw_self": 260000},
}
out = {"source": "model/financial_model.py run()", "scenarios": {}}
for k, kw in SCEN.items():
    R, cf, cum, irr, npv, pb = fm.run(**kw)
    out["scenarios"][k] = {
        "kwargs": kw,
        "years": [{key: (round(v, 6) if isinstance(v, float) else v) for key, v in r.items()} for r in R],
        "cf": [round(c, 6) for c in cf], "cum": [round(c, 6) for c in cum],
        "irr": None if irr != irr else round(float(irr), 8), "npv": round(float(npv), 6),
        "payback": None if pb is None else round(float(pb), 6),
    }
dst = os.path.join(os.path.dirname(__file__), "..", "platform", "data", "model_golden.json")
os.makedirs(os.path.dirname(dst), exist_ok=True)
json.dump(out, open(dst, "w"), ensure_ascii=False, indent=1)
print("wrote", os.path.normpath(dst))
