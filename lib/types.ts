export type Portfolio = {
  total_exposure: number;
  loan_count: number;
  avg_pd: number;
  default_rate: number;
  high_risk_exposure: number;
  best_model: string;
};
export type Metrics = Record<string, { auc: number; ks: number; confusion_matrix: { tn:number; fp:number; fn:number; tp:number } }>;
export type Applicant = {
  loan_amnt: number; annual_inc: number; dti: number; fico_range_low: number; delinq_2yrs: number; inq_last_6mths: number; revol_util: number; open_acc: number; pub_rec: number; mort_acc: number; emp_length_num: number; term_months: number;
  home_ownership: string; purpose: string; verification_status: string; grade: string; addr_state: string;
};
