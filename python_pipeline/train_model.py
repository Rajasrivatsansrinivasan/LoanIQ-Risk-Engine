"""
Credit Risk Scoring and Loan Portfolio Analytics pipeline.

Usage:
  python python_pipeline/train_model.py --input data/lending_club_sample.csv
  python python_pipeline/train_model.py --synthetic-rows 15000

Outputs are written to public/data so the Next.js Vercel app can serve them
without requiring Streamlit or a heavy Python serverless model runtime.
"""
from __future__ import annotations
import argparse, json, math, os, random
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import IsolationForest, RandomForestClassifier, GradientBoostingClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score, confusion_matrix, roc_curve
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from joblib import dump

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data"
MODELS = ROOT / "model_artifacts"
OUT.mkdir(parents=True, exist_ok=True)
MODELS.mkdir(parents=True, exist_ok=True)

NUMERIC = ["loan_amnt","annual_inc","dti","fico_range_low","delinq_2yrs","inq_last_6mths","revol_util","open_acc","pub_rec","mort_acc","emp_length_num","term_months"]
CATEGORICAL = ["home_ownership","purpose","verification_status","grade","addr_state"]


def synthesize(n: int = 15000, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    states = np.array(["CA","NY","TX","FL","OH","PA","IL","NJ","GA","NC","WA","AZ"])
    purposes = np.array(["debt_consolidation","credit_card","home_improvement","small_business","major_purchase","medical","car"])
    home = np.array(["RENT","MORTGAGE","OWN","OTHER"])
    ver = np.array(["Not Verified","Source Verified","Verified"])
    grades = np.array(list("ABCDEFG"))
    loan = rng.integers(1000, 40000, n).astype(float)
    annual = np.clip(rng.lognormal(11.0, .55, n), 18000, 260000)
    dti = np.clip(rng.normal(18, 8, n), 0, 45)
    fico = np.clip(rng.normal(690, 55, n), 520, 850)
    delinq = rng.poisson(.35, n)
    inq = rng.poisson(.8, n)
    revol = np.clip(rng.normal(48, 24, n), 0, 120)
    open_acc = np.clip(rng.normal(11, 5, n), 1, 38).round()
    pub_rec = rng.binomial(3, .08, n)
    mort = rng.poisson(1.4, n)
    emp = np.clip(rng.normal(5, 3.2, n), 0, 10).round()
    term = rng.choice([36,60], n, p=[.72,.28])
    purpose = rng.choice(purposes, n, p=[.46,.23,.09,.04,.07,.05,.06])
    grade_score = np.digitize(fico + rng.normal(0,25,n) - dti*2 - delinq*15 - inq*6, [560,610,650,690,730,770])
    grade = grades[::-1][np.clip(grade_score,0,6)]
    state = rng.choice(states, n)
    home_own = rng.choice(home, n, p=[.41,.45,.12,.02])
    verification = rng.choice(ver, n, p=[.31,.39,.30])
    logits = -4.4 + (loan/40000)*1.2 + (dti/45)*1.7 - ((fico-520)/330)*3.0 + delinq*.35 + inq*.24 + (revol/120)*1.1 + (term==60)*.55 + (purpose=="small_business")*.65 + (verification=="Verified")*.18 + np.isin(state,["FL","OH","GA"]).astype(float)*.22
    prob = 1/(1+np.exp(-logits))
    default = rng.binomial(1, prob)
    issue_month = pd.date_range("2023-01-01", periods=24, freq="MS")
    issued = rng.choice(issue_month, n)
    df = pd.DataFrame({"loan_amnt":loan,"annual_inc":annual,"dti":dti,"fico_range_low":fico.round(),"delinq_2yrs":delinq,"inq_last_6mths":inq,"revol_util":revol.round(1),"open_acc":open_acc,"pub_rec":pub_rec,"mort_acc":mort,"emp_length_num":emp,"term_months":term,"home_ownership":home_own,"purpose":purpose,"verification_status":verification,"grade":grade,"addr_state":state,"issue_month":pd.to_datetime(issued).astype(str),"default":default})
    df["loan_status"] = np.where(df.default.eq(1), "Charged Off", "Fully Paid")
    return df


def normalize_lending_club(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    rename = {"fico_range_low":"fico_range_low", "loan_status":"loan_status"}
    for col in ["term","revol_util","emp_length"]:
        if col in df.columns:
            df[col] = df[col].astype(str)
    if "term_months" not in df and "term" in df:
        df["term_months"] = df["term"].str.extract(r"(\d+)").astype(float)
    if "emp_length_num" not in df and "emp_length" in df:
        df["emp_length_num"] = df["emp_length"].str.extract(r"(\d+)").fillna(0).astype(float)
    if "revol_util" in df:
        df["revol_util"] = df["revol_util"].astype(str).str.replace("%", "", regex=False).replace("nan", np.nan).astype(float)
    if "issue_month" not in df:
        if "issue_d" in df:
            df["issue_month"] = pd.to_datetime(df["issue_d"], errors="coerce").dt.to_period("M").astype(str)
        else:
            df["issue_month"] = "2024-01"
    bad = {"Charged Off","Default","Late (31-120 days)","Does not meet the credit policy. Status:Charged Off"}
    if "default" not in df:
        df["default"] = df["loan_status"].isin(bad).astype(int)
    for col in CATEGORICAL:
        if col not in df: df[col] = "Unknown"
    for col in NUMERIC:
        if col not in df: df[col] = np.nan
    return df[NUMERIC + CATEGORICAL + ["issue_month","loan_status","default"]].dropna(subset=["default"])


def ks_stat(y_true, scores):
    fpr, tpr, _ = roc_curve(y_true, scores)
    return float(np.max(tpr - fpr))


def bucket(score):
    if score < 0.18: return "A Low Risk"
    if score < 0.35: return "B Moderate Risk"
    if score < 0.55: return "C Elevated Risk"
    return "D High Risk"


def train(df: pd.DataFrame):
    features = NUMERIC + CATEGORICAL
    train_df, test_df = train_test_split(df, test_size=.25, stratify=df["default"], random_state=7)
    preprocess = ColumnTransformer([
        ("num", Pipeline([("imputer", SimpleImputer(strategy="median")), ("scaler", StandardScaler())]), NUMERIC),
        ("cat", Pipeline([("imputer", SimpleImputer(strategy="most_frequent")), ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False))]), CATEGORICAL)
    ])
    models = {
        "logistic_regression": LogisticRegression(max_iter=1200, class_weight="balanced"),
        "random_forest": RandomForestClassifier(n_estimators=260, min_samples_leaf=20, class_weight="balanced_subsample", random_state=7, n_jobs=-1),
        "gradient_boosting": GradientBoostingClassifier(random_state=7)
    }
    results = {}
    fitted = {}
    for name, clf in models.items():
        pipe = Pipeline([("preprocess", preprocess), ("model", clf)])
        pipe.fit(train_df[features], train_df["default"])
        score = pipe.predict_proba(test_df[features])[:,1]
        pred = (score >= .5).astype(int)
        tn, fp, fn, tp = confusion_matrix(test_df["default"], pred).ravel()
        results[name] = {"auc": round(float(roc_auc_score(test_df["default"], score)), 4), "ks": round(ks_stat(test_df["default"], score), 4), "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)}}
        fitted[name] = pipe
        dump(pipe, MODELS / f"{name}.joblib")
    best = max(results, key=lambda k: results[k]["auc"])
    scores = fitted[best].predict_proba(df[features])[:,1]
    df = df.copy()
    df["pd_score"] = scores
    df["risk_band"] = [bucket(x) for x in scores]
    iso_features = df[NUMERIC].fillna(df[NUMERIC].median())
    iso = IsolationForest(contamination=.035, random_state=7).fit(iso_features)
    df["anomaly_score"] = -iso.decision_function(iso_features)
    dump(iso, MODELS / "isolation_forest.joblib")
    return df, results, best


def make_outputs(df, metrics, best):
    portfolio = {
        "total_exposure": float(df.loan_amnt.sum()),
        "loan_count": int(len(df)),
        "avg_pd": float(df.pd_score.mean()),
        "default_rate": float(df.default.mean()),
        "high_risk_exposure": float(df.loc[df.risk_band.str.startswith('D'), 'loan_amnt'].sum()),
        "best_model": best
    }
    monthly = df.groupby("issue_month", as_index=False).agg(applications=("default","size"), exposure=("loan_amnt","sum"), default_rate=("default","mean"), avg_pd=("pd_score","mean"))
    risk_band = df.groupby("risk_band", as_index=False).agg(loans=("default","size"), exposure=("loan_amnt","sum"), default_rate=("default","mean"), avg_pd=("pd_score","mean"))
    segments = df.groupby(["purpose","grade"], as_index=False).agg(loans=("default","size"), exposure=("loan_amnt","sum"), default_rate=("default","mean"), avg_pd=("pd_score","mean")).sort_values("exposure", ascending=False).head(40)
    heatmap = df.groupby(["addr_state","risk_band"], as_index=False).agg(exposure=("loan_amnt","sum"), avg_pd=("pd_score","mean"), loans=("default","size"))
    anomalies = df.sort_values("anomaly_score", ascending=False).head(50)[["loan_amnt","annual_inc","dti","fico_range_low","purpose","grade","addr_state","pd_score","risk_band","anomaly_score"]]
    records = df.sample(min(800, len(df)), random_state=11)[NUMERIC + CATEGORICAL + ["pd_score","risk_band","default"]]
    for name, obj in {"metrics":metrics, "portfolio":portfolio}.items():
        (OUT / f"{name}.json").write_text(json.dumps(obj, indent=2))
    monthly.to_json(OUT/"monthly_trends.json", orient="records", indent=2)
    risk_band.to_json(OUT/"risk_bands.json", orient="records", indent=2)
    segments.to_json(OUT/"segments.json", orient="records", indent=2)
    heatmap.to_json(OUT/"heatmap.json", orient="records", indent=2)
    anomalies.to_json(OUT/"anomalies.json", orient="records", indent=2)
    records.to_json(OUT/"sample_records.json", orient="records", indent=2)
    # Lightweight browser/serverless scoring coefficients: sensible calibrated scorecard approximation.
    scorecard = {
      "intercept": -4.25,
      "weights": {"loan_amnt": 0.000035, "annual_inc": -0.000006, "dti": 0.045, "fico_range_low": -0.0065, "delinq_2yrs": 0.32, "inq_last_6mths": 0.20, "revol_util": 0.015, "open_acc": 0.01, "pub_rec": 0.26, "mort_acc": -0.035, "emp_length_num": -0.025, "term_months": 0.013},
      "categorical": {"purpose": {"small_business": .42, "medical": .2, "debt_consolidation": .12, "credit_card": -.05}, "home_ownership": {"RENT": .14, "OWN": -.05, "MORTGAGE": -.1}, "verification_status": {"Verified": .12, "Not Verified": -.04}, "grade": {"A": -.85,"B":-.48,"C":-.12,"D":.22,"E":.55,"F":.88,"G":1.12}}
    }
    (OUT/"scorecard.json").write_text(json.dumps(scorecard, indent=2))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--input", default=None, help="Optional Lending Club/Home Credit CSV path")
    p.add_argument("--synthetic-rows", type=int, default=15000)
    args = p.parse_args()
    if args.input and Path(args.input).exists():
        raw = pd.read_csv(args.input, low_memory=False)
        df = normalize_lending_club(raw)
    else:
        df = synthesize(args.synthetic_rows)
    scored, metrics, best = train(df)
    make_outputs(scored, metrics, best)
    print(json.dumps({"rows": len(scored), "best_model": best, "metrics": metrics}, indent=2))

if __name__ == "__main__":
    main()
