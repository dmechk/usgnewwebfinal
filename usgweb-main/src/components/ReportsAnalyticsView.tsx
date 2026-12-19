import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  RefreshCw,
  Users,
  Briefcase,
  UserCheck,
  Bell,
  ShieldCheck,
  Layers,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { reportsApi } from '../services/api';

interface ReportsAnalyticsViewProps {
  userRole: string;
}

export const ReportsAnalyticsView: React.FC<ReportsAnalyticsViewProps> = ({ userRole }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<any>(null);
  const [galleryNews, setGalleryNews] = useState<any>(null);
  const [recruitment, setRecruitment] = useState<any>(null);
  const [careers, setCareers] = useState<any>(null);
  const [loans, setLoans] = useState<any>(null);

  const loadReports = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ovRes, gnRes, recRes, carRes, lnRes] = await Promise.allSettled([
        reportsApi.getOverview(),
        reportsApi.getGalleryNews(),
        reportsApi.getRecruitment(),
        reportsApi.getCareers(),
        reportsApi.getLoans(),
      ]);

      if (ovRes.status === 'fulfilled') setOverview(ovRes.value.data);
      if (gnRes.status === 'fulfilled') setGalleryNews(gnRes.value.data);
      if (recRes.status === 'fulfilled') setRecruitment(recRes.value.data);
      if (carRes.status === 'fulfilled') setCareers(carRes.value.data);
      if (lnRes.status === 'fulfilled') setLoans(lnRes.value.data);
    } catch (err: any) {
      setError(err?.message || 'Unable to load analytics reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [userRole]);

  const metrics = overview?.metrics || {};
  const pipeline = recruitment?.pipelineBreakdown || {};
  const pipelineTotal = Object.values(pipeline).reduce((a: number, b: any) => a + Number(b || 0), 0) || 1;
  const usersByRole = overview?.usersByRole || {};

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Institutional Reports &amp; Analytics</h2>
            <p className="text-xs text-slate-500">
              Live MongoDB operational metrics across staff, recruitment, media, and credit services.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadReports}
          disabled={loading}
          className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          <span>Refresh Data</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Staff Accounts</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">{metrics.totalUsers ?? 0}</p>
          <p className="text-[11px] text-emerald-700 mt-1">{metrics.activeUsers ?? metrics.totalUsers ?? 0} active</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Job Candidates</span>
            <Briefcase className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">{recruitment?.totalApplicants ?? metrics.totalApplicants ?? 0}</p>
          <p className="text-[11px] text-slate-500 mt-1">{careers?.activeCareers ?? 0} active vacancies</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Loan &amp; KYC Requests</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">{loans?.totalRequests ?? metrics.totalLoanApplications ?? 0}</p>
          <p className="text-[11px] text-slate-500 mt-1">{loans?.totalProducts ?? metrics.totalProducts ?? 0} products active</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Media &amp; Audit Events</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">{metrics.totalAuditLogs ?? 0}</p>
          <p className="text-[11px] text-slate-500 mt-1">
            {(galleryNews?.news?.published ?? 0) + (galleryNews?.gallery?.published ?? 0)} published items
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Recruitment Pipeline Breakdown</h3>
            <Briefcase className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="space-y-3">
            {Object.entries(pipeline).map(([stage, count]) => {
              const val = Number(count || 0);
              const pct = Math.round((val / pipelineTotal) * 100);
              return (
                <div key={stage} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{stage}</span>
                    <span className="font-mono text-slate-600">
                      {val} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#047857] rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {Object.keys(pipeline).length === 0 && (
              <p className="text-xs text-slate-500">No applicant records available yet.</p>
            )}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Staff Distribution &amp; Media Summary</h3>
            <Layers className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {Object.entries(usersByRole).map(([roleKey, count]) => (
              <div key={roleKey} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-slate-700">{roleKey}</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                  {String(count)}
                </span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-3 text-center">
            <div className="p-2.5 rounded-xl bg-emerald-50/70">
              <Bell className="w-4 h-4 text-emerald-700 mx-auto mb-1" />
              <p className="text-sm font-extrabold text-slate-900">{galleryNews?.news?.total ?? 0}</p>
              <p className="text-[11px] text-slate-500">News</p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50/70">
              <Users className="w-4 h-4 text-emerald-700 mx-auto mb-1" />
              <p className="text-sm font-extrabold text-slate-900">{metrics.totalInquiries ?? 0}</p>
              <p className="text-[11px] text-slate-500">Inquiries</p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50/70">
              <Layers className="w-4 h-4 text-emerald-700 mx-auto mb-1" />
              <p className="text-sm font-extrabold text-slate-900">{careers?.totalCareers ?? 0}</p>
              <p className="text-[11px] text-slate-500">Vacancies</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
