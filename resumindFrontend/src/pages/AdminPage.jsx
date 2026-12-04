import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import {
  ShieldCheck,
  Users,
  Activity,
  Server,
  FileText,
  Loader2,
  AlertCircle,
  RefreshCw
} from 'lucide-react';

export default function AdminPage() {
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [providers, setProviders] = useState([]);
  const [auditEvents, setAuditEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.adminOverview(),
      api.adminListUsers(),
      api.adminListProviders(),
      api.adminAuditEvents()
    ])
      .then(([ov, us, pr, au]) => {
        setOverview(ov?.data);
        setUsers(us?.data?.users || []);
        setProviders(pr?.data?.providers || []);
        setAuditEvents(au?.data?.events || []);
      })
      .catch((err) => setError(err.message || 'Administrator privileges required.'))
      .finally(() => setLoading(false));
  }, []);

  const handleToggleProvider = async (providerId, currentEnabled) => {
    try {
      const res = await api.adminToggleProvider(providerId, !currentEnabled);
      if (res?.data?.provider) {
        setProviders((prev) => prev.map((p) => (p.providerId === providerId ? res.data.provider : p)));
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleUserStatus = async (userId, currentStatus) => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      const res = await api.adminUpdateUser(userId, { accountStatus: nextStatus });
      if (res?.data?.user) {
        setUsers((prev) => prev.map((u) => (u._id === userId ? res.data.user : u)));
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleHealthCheck = async () => {
    setCheckingHealth(true);
    try {
      const res = await api.adminCheckProviderHealth();
      const map = new Map((res?.data?.health || []).map((h) => [h.providerId, h]));
      setProviders((prev) =>
        prev.map((p) => {
          const check = map.get(p.providerId);
          return check ? { ...p, healthStatus: p.enabled ? check.status : 'disabled' } : p;
        })
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setCheckingHealth(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-electric-500" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 radial-bg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-blue-500/15">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-electric-400 uppercase tracking-wider mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>Platform Operations</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Administrator Console</h1>
        </div>
        <button
          type="button"
          onClick={handleHealthCheck}
          disabled={checkingHealth}
          className="px-4 py-2.5 rounded-xl text-xs font-bold text-white btn-3d inline-flex items-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${checkingHealth ? 'animate-spin' : ''}`} />
          <span>Run Provider Health Check</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {overview?.metrics && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {Object.entries(overview.metrics).map(([label, val]) => (
            <div key={label} className="glass-card p-4 rounded-xl">
              <span className="text-[11px] uppercase text-slate-400 block">{label}</span>
              <strong className="text-2xl font-black text-white">{val}</strong>
            </div>
          ))}
        </div>
      )}

      {/* Provider Health & Toggles */}
      <div className="glass-panel p-5 rounded-2xl space-y-4">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Server className="w-4 h-4 text-electric-400" />
          <span>Job Providers & Adapters</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {providers.map((p) => (
            <div
              key={p.providerId}
              className="p-3.5 rounded-xl bg-space-850 border border-blue-500/20 flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <strong className="text-xs font-bold text-white">{p.displayName}</strong>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full ${
                      p.healthStatus === 'healthy'
                        ? 'bg-emerald-950/60 text-emerald-400'
                        : p.healthStatus === 'disabled'
                        ? 'bg-slate-800 text-slate-400'
                        : 'bg-amber-950/60 text-amber-300'
                    }`}
                  >
                    {p.healthStatus}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">{p.commercialTermsNote}</p>
              </div>
              <button
                type="button"
                onClick={() => handleToggleProvider(p.providerId, p.enabled)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0 ${
                  p.enabled ? 'bg-emerald-600 text-white' : 'bg-space-900 text-slate-400 border border-slate-700'
                }`}
              >
                {p.enabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="glass-panel p-5 rounded-2xl space-y-4 overflow-x-auto">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Users className="w-4 h-4 text-electric-400" />
          <span>Registered Accounts ({users.length})</span>
        </h2>
        <div className="space-y-2">
          {users.map((u) => (
            <div
              key={u._id}
              className="p-3 rounded-xl bg-space-850 border border-blue-500/15 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <strong className="text-white">{u.name}</strong>{' '}
                <span className="text-slate-400">({u.email})</span>
                <span className="ml-2 text-[10px] uppercase px-2 py-0.5 rounded bg-space-900 text-electric-400">
                  {u.role} • {u.planSlug}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleToggleUserStatus(u._id, u.accountStatus || 'active')}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold ${
                  (u.accountStatus || 'active') === 'active'
                    ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/30'
                    : 'bg-rose-950/60 text-rose-400 border border-rose-500/30'
                }`}
              >
                {u.accountStatus || 'active'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Audit Logs */}
      <div className="glass-panel p-5 rounded-2xl space-y-3">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Activity className="w-4 h-4 text-electric-400" />
          <span>Recent Audit Events ({auditEvents.length})</span>
        </h2>
        {auditEvents.length === 0 ? (
          <p className="text-xs text-slate-400">No administrative or sensitive events logged yet.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {auditEvents.slice(0, 15).map((ev) => (
              <div key={ev._id} className="p-2.5 rounded-lg bg-space-900 flex justify-between gap-2">
                <span className="text-slate-200 font-mono">{ev.action}</span>
                <span className="text-slate-400">{new Date(ev.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
