"use client";

import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, Brain, Building2, Gauge, Landmark, Layers3, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import portfolio from "../public/data/portfolio.json";
import metrics from "../public/data/metrics.json";
import monthly from "../public/data/monthly_trends.json";
import bands from "../public/data/risk_bands.json";
import segments from "../public/data/segments.json";
import anomalies from "../public/data/anomalies.json";
import { Applicant, Metrics, Portfolio } from "../lib/types";

const p = portfolio as Portfolio;
const m = metrics as Metrics;
const fmtMoney = (v: number) => `$${(v/1_000_000).toFixed(1)}M`;
const pct = (v: number) => `${(v*100).toFixed(1)}%`;

const defaultApplicant: Applicant = {
  loan_amnt: 18500, annual_inc: 76000, dti: 22, fico_range_low: 692, delinq_2yrs: 0, inq_last_6mths: 1, revol_util: 48, open_acc: 11, pub_rec: 0, mort_acc: 1, emp_length_num: 5, term_months: 36,
  home_ownership: "RENT", purpose: "debt_consolidation", verification_status: "Source Verified", grade: "C", addr_state: "CA"
};

function Kpi({ icon: Icon, label, value, sub }: any) {
  return <div className="kpi"><div className="flex items-center gap-3"><Icon className="h-5 w-5 text-blue-200"/><span className="text-sm text-slate-300">{label}</span></div><div className="mt-3 text-2xl font-bold">{value}</div><div className="mt-1 text-xs text-slate-400">{sub}</div></div>;
}

export default function Page() {
  const [applicant, setApplicant] = useState<Applicant>(defaultApplicant);
  const [score, setScore] = useState<any>(null);
  const [memo, setMemo] = useState<string>("");
  const [stress, setStress] = useState(0);

  const stressedBands = useMemo(() => (bands as any[]).map(b => ({ ...b, stressed_pd: Math.min(0.95, b.avg_pd * (1 + stress/100)) })), [stress]);
  const best = m[p.best_model];

  async function runScore() {
    const res = await fetch("/api/score", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(applicant) });
    setScore(await res.json());
  }
  async function generateMemo() {
    const res = await fetch("/api/memo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(applicant) });
    const data = await res.json();
    setMemo(data.memo);
  }
  const setField = (k: keyof Applicant, v: string) => setApplicant(a => ({ ...a, [k]: Number.isNaN(Number(v)) ? v : Number(v) }));

  return <main className="relative mx-auto max-w-7xl px-5 py-8">
    <section className="card overflow-hidden p-6 md:p-8">
      <div className="absolute inset-0 -z-10 bg-grid bg-[length:36px_36px] opacity-30" />
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="mb-3 flex flex-wrap gap-2"><span className="badge">Credit Risk AI</span><span className="badge">Vercel Deployment</span><span className="badge">No Streamlit</span><span className="badge">Real-time Scoring API</span></div>
          <h1 className="max-w-4xl text-4xl font-black tracking-tight md:text-6xl">Credit Risk Scoring and Loan Portfolio Analytics System</h1>
          <p className="mt-4 max-w-3xl text-slate-300">A fintech-ready dashboard for Fremont Bank, Northwest Bancshares, insurance, lending, and credit analyst roles. It combines model monitoring, KS/AUC reporting, portfolio concentration, delinquency trend analytics, AI credit memo generation, anomaly detection, and stress testing.</p>
        </div>
        <div className="rounded-3xl border border-blue-200/20 bg-blue-300/10 p-5 text-center">
          <Landmark className="mx-auto h-10 w-10 text-blue-200" />
          <div className="mt-3 text-sm text-slate-300">Best model</div>
          <div className="text-xl font-bold">{p.best_model.replaceAll("_", " ")}</div>
          <div className="text-sm text-slate-300">AUC {best.auc} | KS {best.ks}</div>
        </div>
      </div>
    </section>

    <section className="mt-6 grid gap-4 md:grid-cols-5">
      <Kpi icon={Building2} label="Portfolio exposure" value={fmtMoney(p.total_exposure)} sub={`${p.loan_count.toLocaleString()} loans analyzed`} />
      <Kpi icon={Gauge} label="Average PD" value={pct(p.avg_pd)} sub="Model-estimated default probability" />
      <Kpi icon={AlertTriangle} label="Observed default" value={pct(p.default_rate)} sub="Historical target rate" />
      <Kpi icon={ShieldCheck} label="High-risk exposure" value={fmtMoney(p.high_risk_exposure)} sub="Risk band D concentration" />
      <Kpi icon={Brain} label="AI modules" value="6" sub="ML, XAI, memo, anomaly, stress, API" />
    </section>

    <section className="mt-6 grid gap-6 lg:grid-cols-3">
      <div className="card p-5 lg:col-span-2"><h2 className="mb-1 flex items-center gap-2 text-xl font-bold"><TrendingUp/> Delinquency and portfolio trend</h2><p className="mb-4 text-sm text-slate-400">Monthly applications, exposure and default movement.</p><div className="h-80"><ResponsiveContainer><AreaChart data={monthly as any[]}><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopOpacity={0.65}/><stop offset="95%" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" opacity={0.15}/><XAxis dataKey="issue_month" tick={{fill:'#cbd5e1',fontSize:11}}/><YAxis tick={{fill:'#cbd5e1',fontSize:11}}/><Tooltip contentStyle={{background:'#07111f',border:'1px solid rgba(255,255,255,.12)',borderRadius:14}}/><Legend/><Area type="monotone" dataKey="exposure" name="Exposure" fill="url(#g)" stroke="#93c5fd"/><Line type="monotone" dataKey="default_rate" name="Default rate" stroke="#fca5a5"/></AreaChart></ResponsiveContainer></div></div>
      <div className="card p-5"><h2 className="mb-1 flex items-center gap-2 text-xl font-bold"><Layers3/> Risk bands</h2><p className="mb-4 text-sm text-slate-400">Exposure concentration by score band.</p><div className="h-80"><ResponsiveContainer><PieChart><Pie data={bands as any[]} dataKey="exposure" nameKey="risk_band" innerRadius={60} outerRadius={105} paddingAngle={4}>{(bands as any[]).map((_,i)=><Cell key={i}/>)}</Pie><Tooltip contentStyle={{background:'#07111f',border:'1px solid rgba(255,255,255,.12)',borderRadius:14}}/><Legend/></PieChart></ResponsiveContainer></div></div>
    </section>

    <section className="mt-6 grid gap-6 lg:grid-cols-2">
      <div className="card p-5"><h2 className="mb-1 text-xl font-bold">Model performance report</h2><p className="mb-4 text-sm text-slate-400">KS separates good vs bad borrowers; AUC evaluates ranking quality.</p><div className="h-72"><ResponsiveContainer><BarChart data={Object.entries(m).map(([model,v])=>({model:model.replaceAll('_',' '), AUC:v.auc, KS:v.ks}))}><CartesianGrid strokeDasharray="3 3" opacity={0.15}/><XAxis dataKey="model" tick={{fill:'#cbd5e1',fontSize:11}}/><YAxis tick={{fill:'#cbd5e1',fontSize:11}}/><Tooltip contentStyle={{background:'#07111f',border:'1px solid rgba(255,255,255,.12)',borderRadius:14}}/><Legend/><Bar dataKey="AUC"/><Bar dataKey="KS"/></BarChart></ResponsiveContainer></div></div>
      <div className="card p-5"><h2 className="mb-1 text-xl font-bold">Segment risk concentration</h2><p className="mb-4 text-sm text-slate-400">Top purpose-grade combinations by exposure.</p><div className="h-72"><ResponsiveContainer><BarChart data={(segments as any[]).slice(0,10)} layout="vertical"><CartesianGrid strokeDasharray="3 3" opacity={0.15}/><XAxis type="number" tick={{fill:'#cbd5e1',fontSize:11}}/><YAxis type="category" dataKey="purpose" tick={{fill:'#cbd5e1',fontSize:11}} width={135}/><Tooltip contentStyle={{background:'#07111f',border:'1px solid rgba(255,255,255,.12)',borderRadius:14}}/><Bar dataKey="avg_pd" name="Average PD"/></BarChart></ResponsiveContainer></div></div>
    </section>

    <section className="mt-6 grid gap-6 lg:grid-cols-5">
      <div className="card p-5 lg:col-span-3"><h2 className="mb-1 flex items-center gap-2 text-xl font-bold"><Sparkles/> Real-time applicant scoring</h2><p className="mb-4 text-sm text-slate-400">This calls a Vercel API route and returns PD, expected loss, decision, risk drivers, and an AI-style underwriting memo.</p><div className="grid gap-3 md:grid-cols-3">
        {Object.entries(applicant).map(([k,v]) => typeof v === 'number' ? <label key={k} className="text-xs text-slate-300">{k}<input className="input mt-1" value={v} onChange={e=>setField(k as keyof Applicant, e.target.value)} /></label> : null)}
        <label className="text-xs text-slate-300">purpose<select className="input mt-1" value={applicant.purpose} onChange={e=>setField('purpose', e.target.value)}>{['debt_consolidation','credit_card','home_improvement','small_business','major_purchase','medical','car'].map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="text-xs text-slate-300">home_ownership<select className="input mt-1" value={applicant.home_ownership} onChange={e=>setField('home_ownership', e.target.value)}>{['RENT','MORTGAGE','OWN','OTHER'].map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="text-xs text-slate-300">grade<select className="input mt-1" value={applicant.grade} onChange={e=>setField('grade', e.target.value)}>{'ABCDEFG'.split('').map(x=><option key={x}>{x}</option>)}</select></label>
      </div><div className="mt-4 flex flex-wrap gap-3"><button onClick={runScore} className="btn">Score applicant</button><button onClick={generateMemo} className="rounded-xl border border-white/15 px-4 py-2 font-semibold text-white hover:bg-white/10">Generate AI credit memo</button></div></div>
      <div className="card p-5 lg:col-span-2"><h2 className="text-xl font-bold">Decision output</h2>{score ? <div className="mt-4 space-y-3"><div className="kpi"><div className="text-sm text-slate-300">Probability of default</div><div className="text-3xl font-black">{pct(score.pd)}</div></div><div className="kpi"><div className="text-sm text-slate-300">Expected loss</div><div className="text-2xl font-bold">${Math.round(score.expectedLoss).toLocaleString()}</div></div><div className="kpi"><div className="text-sm text-slate-300">Recommendation</div><div className="text-xl font-bold">{score.decision}</div><div className="text-sm text-slate-400">{score.riskBand}</div></div></div> : <p className="mt-4 text-sm text-slate-400">Enter borrower details and run the score.</p>}</div>
    </section>

    {memo && <section className="card mt-6 p-5"><h2 className="mb-3 text-xl font-bold">AI-generated credit memo</h2><pre className="whitespace-pre-wrap rounded-2xl border border-white/10 bg-black/30 p-4 text-sm text-slate-200">{memo}</pre></section>}

    <section className="mt-6 grid gap-6 lg:grid-cols-2">
      <div className="card p-5"><h2 className="mb-1 text-xl font-bold">Macroeconomic stress test</h2><p className="mb-4 text-sm text-slate-400">Simulate PD uplift during weaker borrower performance, recession, rate pressure, or unemployment shock.</p><input type="range" min="0" max="75" value={stress} onChange={e=>setStress(Number(e.target.value))} className="w-full"/><div className="mt-2 text-sm text-slate-300">PD shock: +{stress}%</div><div className="mt-4 h-64"><ResponsiveContainer><BarChart data={stressedBands}><CartesianGrid strokeDasharray="3 3" opacity={0.15}/><XAxis dataKey="risk_band" tick={{fill:'#cbd5e1',fontSize:11}}/><YAxis tick={{fill:'#cbd5e1',fontSize:11}}/><Tooltip contentStyle={{background:'#07111f',border:'1px solid rgba(255,255,255,.12)',borderRadius:14}}/><Legend/><Bar dataKey="avg_pd" name="Base PD"/><Bar dataKey="stressed_pd" name="Stressed PD"/></BarChart></ResponsiveContainer></div></div>
      <div className="card p-5"><h2 className="mb-1 text-xl font-bold">AI anomaly watchlist</h2><p className="mb-4 text-sm text-slate-400">Isolation Forest flags unusual applications for underwriter review.</p><div className="max-h-80 overflow-auto rounded-2xl border border-white/10"><table className="w-full text-left text-xs"><thead className="sticky top-0 bg-slate-950"><tr>{['Loan','Income','DTI','FICO','Purpose','Grade','PD'].map(h=><th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{(anomalies as any[]).slice(0,12).map((r,i)=><tr key={i} className="border-t border-white/10"><td className="p-3">${Number(r.loan_amnt).toLocaleString()}</td><td className="p-3">${Number(r.annual_inc).toLocaleString()}</td><td className="p-3">{r.dti}</td><td className="p-3">{r.fico_range_low}</td><td className="p-3">{r.purpose}</td><td className="p-3">{r.grade}</td><td className="p-3">{pct(r.pd_score)}</td></tr>)}</tbody></table></div></div>
    </section>
  </main>;
}
