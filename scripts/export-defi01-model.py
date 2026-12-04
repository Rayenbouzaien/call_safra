"""Exports défi 1's Perroquet (TF-IDF + logistic regression) for the Cloudflare Worker.

Trains the model exactly as src/challenges/defi-01/musee/backend/analyse/classifier.py does,
then writes worker/defi01/model.json: the vocabulary with its IDF weight and regression
coefficient, the intercept and the test accuracy. Rerun after changing the classifier or its data:

    python3 scripts/export-defi01-model.py
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src/challenges/defi-01/musee"))

from backend.analyse import classifier  # noqa: E402

classifier.warm()
vec, clf = classifier._model
names = vec.get_feature_names_out()
order = sorted(range(len(names)), key=lambda i: names[i])
model = {
    "format": "tfidf-logreg-1",
    "artifacts": classifier._ARTIFACTS,
    "intercept": float(clf.intercept_[0]),
    "accuracy": classifier.accuracy(),
    # One row per term: [term, idf, coefficient]. 7 significant digits keep p_fake identical to 1e-6.
    "terms": [[str(names[i]), float(f"{vec.idf_[i]:.7g}"), float(f"{clf.coef_[0][i]:.7g}")] for i in order],
}
out = ROOT / "worker/defi01/model.json"
out.write_text(json.dumps(model, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"{len(names)} terms, accuracy {model['accuracy']:.4f}, {out.stat().st_size / 1e6:.2f} MB -> {out}")
