import scorecard from "../public/data/scorecard.json";
import { Applicant } from "./types";

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

export function scoreApplicant(app: Applicant) {
  let z = scorecard.intercept;
  for (const [k, w] of Object.entries(scorecard.weights)) {
    z += (Number((app as any)[k]) || 0) * Number(w);
  }
  for (const [field, mapping] of Object.entries(scorecard.categorical as Record<string, Record<string, number>>)) {
    z += mapping[String((app as any)[field])] ?? 0;
  }
  const pd = Math.min(Math.max(sigmoid(z), 0.005), 0.98);
  const expectedLoss = pd * app.loan_amnt * 0.55;
  const riskBand = pd < 0.18 ? "A Low Risk" : pd < 0.35 ? "B Moderate Risk" : pd < 0.55 ? "C Elevated Risk" : "D High Risk";
  const decision = pd < 0.18 ? "Approve" : pd < 0.35 ? "Approve with pricing review" : pd < 0.55 ? "Manual review" : "Decline / require strong mitigants";
  const drivers = [
    { name: "FICO", value: app.fico_range_low < 650 ? "negative" : app.fico_range_low > 720 ? "positive" : "neutral" },
    { name: "DTI", value: app.dti > 28 ? "negative" : app.dti < 16 ? "positive" : "neutral" },
    { name: "Revolving utilization", value: app.revol_util > 70 ? "negative" : app.revol_util < 35 ? "positive" : "neutral" },
    { name: "Loan size vs income", value: app.loan_amnt / Math.max(app.annual_inc, 1) > .45 ? "negative" : "neutral" },
    { name: "Recent inquiries", value: app.inq_last_6mths >= 3 ? "negative" : "neutral" }
  ];
  return { pd, expectedLoss, riskBand, decision, drivers };
}
