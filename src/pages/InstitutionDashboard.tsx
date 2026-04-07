import React, { useState, useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { InstitutionStats, StudentWithUsage } from '../types/institutional';
import { CreditCard, Users, AlertCircle, Plus, X, Loader2, Calendar } from 'lucide-react';

export default function InstitutionDashboard() {
  const [user] = useAuthState(auth);
  const [institutionId, setInstitutionId] = useState('');
  const [stats, setStats] = useState<InstitutionStats | null>(null);
  const [students, setStudents] = useState<StudentWithUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [grantEmail, setGrantEmail] = useState('');
  const [grantLoading, setGrantLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;

    const loadInstitution = async () => {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const userData = userDoc.data();

      if (!userData?.institutionId) {
        setLoading(false);
        return;
      }

      setInstitutionId(userData.institutionId);
      fetchStats(userData.institutionId);
      fetchStudents(userData.institutionId);
    };

    loadInstitution();
  }, [user]);

  const fetchStats = async (id: string) => {
    const res = await fetch(`/api/institution/${id}/stats`);
    const result = await res.json();
    if (result.success) setStats(result.data);
  };

  const fetchStudents = async (id: string) => {
    const res = await fetch(`/api/institution/${id}/students`);
    const result = await res.json();
    if (result.success) setStudents(result.data.students);
    setLoading(false);
  };

  const handleGrantCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGrantLoading(true);
    setError('');

    try {
      const res = await fetch(`/api/institution/${institutionId}/grant-credit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentEmail: grantEmail, credits: 1 }),
      });

      const result = await res.json();
      if (!result.success) throw new Error(result.error);

      setShowModal(false);
      setGrantEmail('');
      fetchStats(institutionId);
      fetchStudents(institutionId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setGrantLoading(false);
    }
  };

  const daysUntilExpiry = stats?.expiresAt
    ? Math.ceil((stats.expiresAt.toMillis() - Date.now()) / (1000 * 60 * 60 * 24))
    : 0;

  if (!user) return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white">Loading...</div>;

  if (!institutionId && !loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center text-white p-6">
        <AlertCircle size={48} className="text-orange-500 mb-4" />
        <h2 className="text-xl font-bold mb-2">No Institution Access</h2>
        <p className="text-gray-400">Contact your administrator to be added to an institution.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Institution Dashboard</h1>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 px-4 py-2 rounded-lg transition-colors"
          >
            <Plus size={18} /> Grant Credit
          </button>
        </div>

        {daysUntilExpiry < 30 && stats && (
          <div className="bg-orange-500/10 border border-orange-500/30 text-orange-400 px-4 py-3 rounded-lg mb-6 flex items-center gap-2">
            <AlertCircle size={18} />
            <span>Credits expire in {daysUntilExpiry} days. <a href="/institution/register" className="underline">Purchase more</a></span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gray-900/50 border border-gray-800 p-6 rounded-xl">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-500/10 rounded-lg"><CreditCard className="text-blue-500" /></div>
              <div><p className="text-sm text-gray-400">Credits Purchased</p><p className="text-2xl font-bold">{stats?.creditsPurchased || 0}</p></div>
            </div>
          </div>
          <div className="bg-gray-900/50 border border-gray-800 p-6 rounded-xl">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-orange-500/10 rounded-lg"><Calendar className="text-orange-500" /></div>
              <div><p className="text-sm text-gray-400">Credits Used</p><p className="text-2xl font-bold">{stats?.creditsUsed || 0}</p></div>
            </div>
          </div>
          <div className="bg-gray-900/50 border border-gray-800 p-6 rounded-xl">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-500/10 rounded-lg"><Users className="text-green-500" /></div>
              <div><p className="text-sm text-gray-400">Credits Remaining</p><p className="text-2xl font-bold">{stats?.creditsRemaining || 0}</p></div>
            </div>
          </div>
        </div>

        <div className="bg-gray-900/50 border border-gray-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center">
            <h2 className="text-lg font-semibold">Students ({students.length})</h2>
          </div>
          <table className="w-full text-left">
            <thead><tr className="bg-gray-900 border-b border-gray-800">
              <th className="px-6 py-3 text-sm font-semibold text-gray-400">Email</th>
              <th className="px-6 py-3 text-sm font-semibold text-gray-400">Credits Granted</th>
              <th className="px-6 py-3 text-sm font-semibold text-gray-400">Resumes Exported</th>
            </tr></thead>
            <tbody className="divide-y divide-gray-800">
              {students.map((s) => (
                <tr key={s.uid} className="hover:bg-gray-800/30">
                  <td className="px-6 py-4 text-sm">{s.email}</td>
                  <td className="px-6 py-4 text-sm">{s.creditsGranted}</td>
                  <td className="px-6 py-4 text-sm">{s.resumesExported}</td>
                </tr>
              ))}
              {students.length === 0 && <tr><td colSpan={3} className="px-6 py-8 text-center text-gray-500">No students yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">Grant Credit</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white"><X size={20} /></button>
            </div>
            <form onSubmit={handleGrantCredit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Student Email</label>
                <input
                  type="email"
                  required
                  value={grantEmail}
                  onChange={(e) => setGrantEmail(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-orange-500"
                  placeholder="student@college.edu"
                />
              </div>
              {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-3 py-2 rounded text-sm">{error}</div>}
              <button
                type="submit"
                disabled={grantLoading}
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-gray-700 text-white font-bold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {grantLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Grant 1 Credit'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
