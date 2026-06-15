import { NextResponse } from "next/server";
import { scoreApplicant } from "../../../lib/scoring";

export async function POST(req: Request) {
  const body = await req.json();
  const scored = scoreApplicant(body);
  return NextResponse.json({ ...scored, scored_at: new Date().toISOString(), model: "Vercel lightweight scorecard calibrated from Python ML pipeline" });
}
