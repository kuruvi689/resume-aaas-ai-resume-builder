import React, { useState, useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { CoordinatorCommission } from '../types/institutional';
import { Building2, IndianRupee, Wallet, Users, Loader2 } from 'lucide-react';

export default function CoordinatorDashboard() {
  const [user] = useAuthState(auth);
  const [commission, setCommission] = useState<CoordinatorCommission | null>(null);
  const [isCoordinator, setIsCoordinator] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const loadCoordinator = async () => {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const userData = userDoc.data();

      if (userData?.role !== 'coordinator') {
        setLoading(false);
        return;
      }

      setIsCoordinator(true);
      const coordinatorDocId = userData?.coordinatorDocId;
      if (!coordinatorDocId) { setLoading(false); return; }
      const res = await fetch(`/api/coordinator/${coordinatorDocId}/commissions`);
      const result = await res.json();
      if (result.success) setCommission(result.data);
      setLoading(false);
    };

    loadCoordinator();
  }, [user]);

  if (!user) return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white">Loading...</div>;

  if (loading) return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white"><Loader2 className="w-8 h-8 animate-spin" /></div>;

  if (!isCoordinator) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center text-white p-6">
        <Users size={48} className="text-orange-500 mb-4" />
        <h2 className="text-xl font-bold mb-2">Coordinator Access Only</h2>
        <p className="text-gray-400">Contact admin to become a coordinator.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Coordinator Dashboard</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gray-900/50 border border-gray-800 p-6 rounded-xl">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-500/10 rounded-lg"><IndianRupee className="text-green-500" /></div>
              <div>
                <p className="text-sm text-gray-400">Commission Owed</p>
                <p className="text-2xl font-bold">₹{(commission?.commissionOwed || 0).toLocaleString()}</p>
              </div>
            </div>
          </div>
          <div className="bg-gray-900/50 border border-gray-800 p-6 rounded-xl">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-500/10 rounded-lg"><Wallet className="text-blue-500" /></div>
              <div>
                <p className="text-sm text-gray-400">Commission Paid</p>
                <p className="text-2xl font-bold">₹{(commission?.commissionPaid || 0).toLocaleString()}</p>
              </div>
            </div>
          </div>
          <div className="bg-gray-900/50 border border-gray-800 p-6 rounded-xl">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-500/10 rounded-lg"><Building2 className="text-purple-500" /></div>
              <div>
                <p className="text-sm text-gray-400">Total Revenue Generated</p>
                <p className="text-2xl font-bold">₹{(commission?.totalRevenueGenerated || 0).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gray-900/50 border border-gray-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-800">
            <h2 className="text-lg font-semibold">Institutions Referred ({commission?.institutionsReferred.length || 0})</h2>
          </div>
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-900 border-b border-gray-800">
                <th className="px-6 py-3 text-sm font-semibold text-gray-400">Institution</th>
                <th className="px-6 py-3 text-sm font-semibold text-gray-400">Tier</th>
                <th className="px-6 py-3 text-sm font-semibold text-gray-400">Price</th>
                <th className="px-6 py-3 text-sm font-semibold text-gray-400">Commission (10%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {commission?.institutionsReferred.map((inst) => (
                <tr key={inst.institutionId} className="hover:bg-gray-800/30">
                  <td className="px-6 py-4 text-sm font-medium">{inst.name}</td>
                  <td className="px-6 py-4 text-sm capitalize">{inst.tier}</td>
                  <td className="px-6 py-4 text-sm">₹{inst.tierPrice.toLocaleString()}</td>
                  <td className="px-6 py-4 text-sm text-green-400">₹{Math.round(inst.tierPrice * 0.1).toLocaleString()}</td>
                </tr>
              ))}
              {(!commission?.institutionsReferred.length) && (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500">No institutions referred yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
