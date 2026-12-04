import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { CheckCircle2, Sparkles, Loader2, Shield, ArrowRight } from 'lucide-react';

export default function PricingPage() {
  const { isAuthenticated, user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [billingEnabled, setBillingEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api
      .getPlans()
      .then((res) => {
        setPlans(res?.data?.plans || []);
        setBillingEnabled(Boolean(res?.data?.billingEnabled));
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSelectPlan = async (slug) => {
    setNotice('');
    if (!billingEnabled) {
      setNotice(
        'Paid upgrades are currently disabled while payment gateway activation is pending. Enjoy full access on Starter Free.'
      );
      return;
    }
    try {
      await api.startCheckout(slug);
    } catch (err) {
      setNotice(err.message);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10 radial-bg">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-electric-950/80 border border-electric-500/30 text-electric-400 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Transparent Weekly Quotas & Plans</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Flexible Plans for Every Career Stage
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Start free with 10 weekly resume builds, 10 ATS analyses, and 10 AI cover letters. All quotas reset automatically every 7 days.
        </p>
      </div>

      {notice && (
        <div className="max-w-2xl mx-auto p-3.5 rounded-xl bg-blue-950/60 border border-electric-500/30 text-electric-200 text-xs text-center">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-electric-500" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const isCurrent = user?.planSlug === plan.slug || (!user && plan.slug === 'free');
            return (
              <div
                key={plan.slug}
                className={`glass-panel p-6 sm:p-7 rounded-3xl flex flex-col justify-between space-y-6 ${
                  plan.slug === 'pro' ? 'border-electric-500/50 shadow-blue-glow' : ''
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-extrabold text-white">{plan.name}</h2>
                    {plan.badge && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-electric-950 text-electric-400 border border-electric-500/30">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-white">${plan.priceMonthly}</span>
                    <span className="text-xs text-slate-400">/ month</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{plan.description}</p>

                  <ul className="space-y-2.5 text-xs text-slate-200 pt-2">
                    {(plan.features || []).map((f, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-electric-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => handleSelectPlan(plan.slug)}
                    disabled={isCurrent}
                    className={`w-full py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                      isCurrent
                        ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/30'
                        : 'text-white btn-3d'
                    }`}
                  >
                    <span>{isCurrent ? 'Current Active Plan' : billingEnabled ? `Upgrade to ${plan.name}` : 'Billing Coming Soon'}</span>
                  </button>
                ) : (
                  <Link
                    to="/register"
                    className="w-full py-3 rounded-xl text-xs font-bold text-white btn-3d flex items-center justify-center gap-1.5"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="glass-card p-5 rounded-2xl max-w-3xl mx-auto flex items-center gap-3 text-xs text-slate-400">
        <Shield className="w-5 h-5 text-electric-400 shrink-0" />
        <span>
          Your resumes, cover letters, and application records remain safely preserved in your workspace regardless of plan tier.
        </span>
      </div>
    </div>
  );
}
