# Credit Risk Scoring and Loan Portfolio Analytics System

A complete fintech/banking portfolio project built for roles such as **Credit Risk Analyst, Data Analyst, Risk Model Analyst, Financial Data Scientist, Banking Analytics Associate, Insurance Analytics Analyst, and FinTech Product Analyst**.

This project avoids Streamlit and deploys as a polished **Next.js dashboard on Vercel**. The machine learning pipeline runs offline in Python, exports dashboard-ready artifacts to `public/data`, and the deployed app provides real-time borrower scoring through lightweight Vercel API routes.

## Business Problem

Banks and lenders need to decide whether a loan applicant is likely to repay while also monitoring portfolio health after loans are booked. A good risk analytics system should answer:

- Which applicants have high probability of default?
- Which portfolio segments concentrate the most exposure?
- Are delinquency/default trends getting worse over time?
- Which model is performing better based on AUC, KS, and confusion matrix results?
- Which borrowers need manual review because their profile is unusual?
- What happens to portfolio risk under macroeconomic stress?

This project solves that using a full analytics pipeline: data ingestion, feature engineering, model training, evaluation, scoring, portfolio analytics, anomaly detection, stress testing, and an interactive web dashboard.

## What Makes This Project Strong

- **No Streamlit**: built with Next.js and deployable to Vercel.
- **Real-time scoring**: `/api/score` scores a borrower instantly from the dashboard.
- **AI credit memo generator**: `/api/memo` produces an underwriting-style credit memo.
- **Multiple ML models**: Logistic Regression, Random Forest, Gradient Boosting.
- **Risk metrics**: AUC, KS statistic, confusion matrices, default rate, expected loss.
- **Portfolio analytics**: exposure, average PD, high-risk concentration, segment risk.
- **Anomaly detection**: Isolation Forest watchlist for unusual applications.
- **Stress testing**: interactive PD shock scenario analysis.
- **Dataset flexibility**: supports Lending Club/Home Credit-style CSV input or synthetic demo data.
- **Recruiter-friendly README**: explains the business context, modeling choices, and metrics.

## Architecture

```text
Raw Loan Data / Lending Club CSV
        ↓
Python ML Pipeline
        ↓
Feature Engineering + Data Cleaning
        ↓
Logistic Regression | Random Forest | Gradient Boosting | Isolation Forest
        ↓
Model Evaluation: AUC, KS, Confusion Matrix
        ↓
JSON Artifacts exported to public/data
        ↓
Next.js + Vercel Dashboard
        ↓
Real-time Scoring API + AI Credit Memo API
```

## Tech Stack

| Layer | Tools |
|---|---|
| Frontend | Next.js, React, TypeScript, Tailwind CSS, Recharts |
| Deployment | Vercel |
| ML Pipeline | Python, pandas, scikit-learn, joblib |
| Models | Logistic Regression, Random Forest, Gradient Boosting, Isolation Forest |
| Metrics | AUC, KS, Confusion Matrix, Default Rate, Expected Loss |
| AI Features | Real-time scorecard API, AI credit memo generator, anomaly detection, stress testing |

## Folder Structure

```text
credit-risk-vercel-ai/
├── app/
│   ├── api/
│   │   ├── score/route.ts       # real-time borrower scoring API
│   │   └── memo/route.ts        # AI credit memo API
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                 # main dashboard
├── lib/
│   ├── scoring.ts               # lightweight Vercel scoring logic
│   └── types.ts
├── public/data/                 # ML outputs consumed by dashboard
├── python_pipeline/
│   ├── requirements.txt
│   └── train_model.py           # end-to-end training pipeline
├── model_artifacts/             # local .joblib model files after training
├── package.json
├── tailwind.config.ts
├── vercel.json
└── README.md
```

## Dashboard Features

### 1. Executive Portfolio Health
Shows total exposure, number of loans, average probability of default, observed default rate, high-risk exposure, and best model.

### 2. Delinquency and Portfolio Trend
Monthly application count, exposure, default rate, and average model PD.

### 3. Risk Band Concentration
Portfolio grouped into Low, Moderate, Elevated, and High Risk bands.

### 4. Model Performance
Compares Logistic Regression, Random Forest, and Gradient Boosting using:

- **AUC**: measures how well the model ranks good vs bad borrowers.
- **KS Statistic**: common banking metric showing separation between good and bad accounts.
- **Confusion Matrix**: shows true positives, false positives, true negatives, and false negatives.

### 5. Real-Time Applicant Scoring
User enters applicant details and receives:

- Probability of default
- Expected loss
- Risk band
- Approval / manual review / decline recommendation
- Key risk drivers

### 6. AI Credit Memo
Generates a concise underwriting memo explaining borrower risk, strengths, weaknesses, and recommended action.

### 7. Stress Testing
Simulates macroeconomic deterioration by applying a PD shock to risk bands.

### 8. Anomaly Detection
Isolation Forest flags unusual borrower profiles for additional manual review.

## Local Setup

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/Credit-Risk-Scoring-System.git
cd Credit-Risk-Scoring-System
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Run the dashboard locally

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## Re-run the ML Pipeline

The project already includes generated demo artifacts in `public/data`. To regenerate them:

### Windows PowerShell

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r python_pipeline\requirements.txt
python python_pipeline\train_model.py --synthetic-rows 15000
```

### Mac/Linux

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r python_pipeline/requirements.txt
python python_pipeline/train_model.py --synthetic-rows 15000
```

## Use Lending Club or Home Credit Dataset

Download a Lending Club or Home Credit credit-risk dataset from Kaggle and place the CSV in the `data/` folder.

Example:

```bash
python python_pipeline/train_model.py --input data/lending_club_loan_data.csv
```

The pipeline expects common credit fields such as loan amount, income, DTI, FICO, delinquencies, inquiries, revolving utilization, purpose, home ownership, verification status, grade, state, and loan status. If no CSV is provided, the system creates realistic synthetic credit data for portfolio demo purposes.

## Model Decisions

### Logistic Regression
Used because it is highly interpretable and common in regulated banking environments. It provides a transparent baseline for probability of default modeling.

### Random Forest
Used to capture non-linear borrower behavior and interactions between variables such as FICO, DTI, inquiries, and loan purpose.

### Gradient Boosting
Used as a stronger tree-based benchmark for ranking borrower risk.

### Isolation Forest
Used for anomaly detection. It identifies unusual borrower profiles that may require manual underwriting review.

## Metrics Chosen

### AUC
AUC measures model ranking quality. In lending, it answers: does the model rank riskier borrowers above safer borrowers?

### KS Statistic
KS is widely used in credit risk because it measures the maximum separation between the cumulative distribution of good and bad borrowers.

### Confusion Matrix
The confusion matrix helps the business understand operational tradeoffs: approving risky borrowers vs rejecting good borrowers.

### Expected Loss
Expected Loss is calculated as:

```text
Expected Loss = Probability of Default × Exposure at Default × Loss Given Default
```

This project uses a demo LGD assumption of 55%.

## Deployment to Vercel

Vercel supports Next.js deployments directly and can also run serverless functions/API routes. This project keeps the deployed runtime lightweight by exporting Python model outputs to JSON and using Next.js API routes for real-time scoring. Vercel also documents Python runtimes and FastAPI support, but heavy ML dependencies can increase serverless bundle size, so this repo intentionally uses Python for offline training and Next.js for production deployment.

### Deploy from GitHub

1. Push this project to GitHub.
2. Go to Vercel.
3. Click **Add New Project**.
4. Import your GitHub repo.
5. Use these settings:

```text
Framework Preset: Next.js
Build Command: npm run build
Output Directory: .next
Install Command: npm install
Root Directory: ./
```

6. Click **Deploy**.

## GitHub Push Commands

If your repo already exists:

```bash
git init
git add .
git commit -m "Build Vercel AI credit risk scoring dashboard"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/Credit-Risk-Scoring-System.git
git push -u origin main
```

If remote already exists:

```bash
git remote set-url origin https://github.com/YOUR_USERNAME/Credit-Risk-Scoring-System.git
git add .
git commit -m "Add Vercel AI credit risk scoring dashboard"
git push origin main
```

## Resume Bullet

Built an end-to-end Credit Risk Scoring and Loan Portfolio Analytics platform using Python, scikit-learn, Next.js, TypeScript, and Vercel; trained Logistic Regression, Random Forest, and Gradient Boosting models, evaluated performance using AUC, KS statistic, and confusion matrices, and developed an interactive dashboard with real-time borrower scoring, AI-generated credit memos, anomaly detection, risk concentration analysis, delinquency trends, and macroeconomic stress testing.

## Demo Talking Points for Interviews

- I designed the system around a real banking workflow: application risk scoring plus booked-loan portfolio monitoring.
- I used Logistic Regression for interpretability and tree-based models for non-linear benchmarking.
- I chose KS and AUC because they are standard credit risk ranking/separation metrics.
- I avoided deploying heavy Python ML inference on Vercel by exporting model artifacts to dashboard-ready JSON and using lightweight API scoring.
- I added AI-style features such as automated credit memo generation, anomaly detection, and stress testing to make the project more business-facing.
