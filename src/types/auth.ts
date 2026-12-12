/** 公開夥伴個人資料（不含密碼雜湊） */
export interface PartnerProfile {
  partnerId: string;
  name: string;
  lineUrl: string | null;
  createdAt: string;
}

/** 夥伴註冊表單輸入 */
export interface RegisterPartnerInput {
  name: string;
  partnerId: string;
  password: string;
  confirmPassword: string;
  lineUrl: string;
}

/** 夥伴登入表單輸入 */
export interface LoginPartnerInput {
  partnerId: string;
  password: string;
}

/** 案例上顯示的實測夥伴摘要 */
export interface CaseReporter {
  partnerId: string;
  name: string;
  lineUrl: string | null;
}
