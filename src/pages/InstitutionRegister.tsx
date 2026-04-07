import React, { useState } from 'react';
import { Building2, Users, GraduationCap, Crown, CheckCircle, Loader2 } from 'lucide-react';
import { TIERS } from '../constants/institutionalTiers';
import { InstitutionalTier } from '../types/institutional';

declare global {
  interface Window {
    Razorpay: any;
  }
}

const tierIcons: Record<InstitutionalTier, React.ReactNode> = {
  pilot: <GraduationCap className="w-6 h-6" />,
  standard: <Building2 className="w-6 h-6" />,
  full: <Users className="w-6 h-6" />,
  annual: <Crown className="w-6 h-6" />,
};

export default function InstitutionRegister() {
  const [formData, setFormData] = useState({
    name: '',
    adminEmail: '',
    coordinatorEmail: '',
    tier: 'standard' as InstitutionalTier,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/institution/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const result = await response.json();
      if (!result.success) throw new Error(result.error);

      const order = result.data;
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || '',
        amount: order.amount,
        currency: order.currency,
        name: 'ResumeAaaS Institutional',
        description: `${formData.tier} Tier - ${TIERS[formData.tier].credits} Credits`,
        order_id: order.id,
        handler: async (response: any) => {
          const verifyRes = await fetch('/api/institution/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpayPaymentId: response.razorpay_payment_id,
              razorpayOrderId: response.razorpay_order_id,
              razorpaySignature: response.razorpay_signature,
              institutionId: order.notes?.institutionId,
            }),
          });
          const verifyResult = await verifyRes.json();
          if (verifyResult.success) {
            window.location.href = '/institution/dashboard';
          } else {
            setError('Payment verification failed. Contact support.');
          }
        },
        prefill: { email: formData.adminEmail },
        theme: { color: '#f97316' },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err: any) {
      setError(err.message || 'Failed to create institution');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold mb-3">Institutional License</h1>
          <p className="text-gray-400">Get bulk credits for your college or training center</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Institution Name</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-orange-500"
                placeholder="e.g., PSG College of Arts"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Admin Email</label>
              <input
                type="email"
                required
                value={formData.adminEmail}
                onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-orange-500"
                placeholder="admin@college.edu"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Coordinator Email</label>
              <input
                type="email"
                required
                value={formData.coordinatorEmail}
                onChange={(e) => setFormData({ ...formData, coordinatorEmail: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-orange-500"
                placeholder="coordinator@college.edu"
              />
            </div>
          </div>

          <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-6">
            <label className="block text-sm font-medium text-gray-300 mb-4">Select Tier</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(Object.keys(TIERS) as InstitutionalTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setFormData({ ...formData, tier })}
                  className={`p-4 rounded-lg border-2 text-left transition-all ${
                    formData.tier === tier
                      ? 'border-orange-500 bg-orange-500/10'
                      : 'border-gray-700 hover:border-gray-600'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`${formData.tier === tier ? 'text-orange-500' : 'text-gray-400'}`}>
                      {tierIcons[tier]}
                    </div>
                    <span className="font-semibold capitalize">{tier}</span>
                    {formData.tier === tier && <CheckCircle className="w-4 h-4 text-orange-500 ml-auto" />}
                  </div>
                  <div className="text-2xl font-bold">₹{TIERS[tier].price.toLocaleString()}</div>
                  <div className="text-sm text-gray-400">
                    {TIERS[tier].credits} credits · ₹{TIERS[tier].pricePerCredit}/credit
                  </div>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-gray-700 text-white font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Proceed to Payment'}
          </button>

          <p className="text-center text-sm text-gray-500">
            Credits expire after 12 months · 10% commission to coordinator
          </p>
        </form>
      </div>
    </div>
  );
}
