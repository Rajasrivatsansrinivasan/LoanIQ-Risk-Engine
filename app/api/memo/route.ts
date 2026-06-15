import { NextResponse } from "next/server";
import { scoreApplicant } from "../../../lib/scoring";

export async function POST(req: Request) {
  const applicant = await req.json();
  const s = scoreApplicant(applicant);
  const negatives = s.drivers.filter(d => d.value === "negative").map(d => d.name);
  const positives = s.drivers.filter(d => d.value === "positive").map(d => d.name);
  const memo = `AI Credit Memo\n\nDecision: ${s.decision}\nProbability of Default: ${(s.pd*100).toFixed(2)}%\nExpected Loss: $${Math.round(s.expectedLoss).toLocaleString()}\nRisk Band: ${s.riskBand}\n\nSummary: The applicant is requesting $${Number(applicant.loan_amnt).toLocaleString()} with annual income of $${Number(applicant.annual_inc).toLocaleString()}, FICO ${applicant.fico_range_low}, DTI ${applicant.dti}%, and ${applicant.term_months}-month term. The model places this borrower in ${s.riskBand}.\n\nKey Strengths: ${positives.length ? positives.join(", ") : "No major positive outlier detected from the scorecard inputs."}\nKey Risks: ${negatives.length ? negatives.join(", ") : "No major negative outlier detected from the scorecard inputs."}\n\nRecommended Action: ${s.decision}. For elevated-risk cases, verify income, review recent credit inquiries, confirm purpose of funds, and consider lower exposure, stronger pricing, or collateral/guarantor mitigants.`;
  return NextResponse.json({ memo });
}
