"""Le Perroquet, part 1: a TF-IDF + logistic regression trained on FrenchFakeNewsDetector.

Scraping leftovers (share-button text, site names, comment counters) are stripped
before training: they made the raw model look 96.7 % accurate for the wrong reasons.
Trains in a few seconds at startup; no pickle to keep in sync with sklearn versions.
"""
import re
import threading
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

DATA = Path(__file__).resolve().parent.parent / "data"
_ARTIFACTS = [r"partage\s*facebook\s*twitter", r"\bfacebook\b", r"\btwitter\b", r"corse[\s-]*machin",
              r"non class[ée]", r"\blib[ée]\b", r"\d+", r"live sp[ée]cial"]

_lock = threading.Lock()
_model: tuple[TfidfVectorizer, LogisticRegression] | None = None
_accuracy: float | None = None


def _clean(s: str) -> str:
    s = str(s).lower()
    for a in _ARTIFACTS:
        s = re.sub(a, " ", s)
    return s


def _train() -> None:
    global _model, _accuracy
    train = pd.read_csv(DATA / "ffnd_train.csv", sep=";")
    vec = TfidfVectorizer(sublinear_tf=True, min_df=2, ngram_range=(1, 2), max_features=50000, preprocessor=_clean)
    X = vec.fit_transform(train.post.astype(str))
    clf = LogisticRegression(max_iter=2000, C=4).fit(X, train.fake)
    test_path = DATA / "ffnd_test.csv"
    if test_path.exists():
        test = pd.read_csv(test_path, sep=";")
        _accuracy = float((clf.predict(vec.transform(test.post.astype(str))) == test.fake).mean())
    _model = (vec, clf)


def warm() -> None:
    with _lock:
        if _model is None:
            _train()


def p_fake(text: str) -> float:
    warm()
    vec, clf = _model
    return float(clf.predict_proba(vec.transform([text]))[0, 1])


def top_words(text: str, n: int = 4) -> dict:
    """Words of this text that pushed the parrot most towards 'fake' and towards 'real'."""
    warm()
    vec, clf = _model
    row = vec.transform([text])
    names = vec.get_feature_names_out()
    contrib = row.multiply(clf.coef_[0]).tocsr()
    idx, vals = contrib.indices, contrib.data
    order = np.argsort(vals)
    return {"vers_faux": [names[idx[i]] for i in order[::-1][:n] if vals[i] > 0],
            "vers_vrai": [names[idx[i]] for i in order[:n] if vals[i] < 0]}


def accuracy() -> float | None:
    warm()
    return _accuracy
