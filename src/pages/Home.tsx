import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, signInWithGoogle, logout } from '../firebase';
import { motion } from 'motion/react';
import { 
  Sparkles, 
  FileText, 
  Zap, 
  ShieldCheck, 
  Download, 
  Layout, 
  ChevronRight,
  CheckCircle2,
  Star
} from 'lucide-react';

export default function Home() {
  const [user] = useAuthState(auth);
  const navigate = useNavigate();

  const handleGetStarted = async () => {
    if (user) {
      navigate('/dashboard');
    } else {
      try {
        await signInWithGoogle();
        // Verify Google provider and email verification
        const currentUser = auth.currentUser;
        if (currentUser) {
          const isGoogleProvider = currentUser.providerData &&
            currentUser.providerData.length > 0 &&
            currentUser.providerData[0].providerId === 'google.com';
          const isEmailVerified = currentUser.emailVerified === true;

          if (!isGoogleProvider || !isEmailVerified) {
            await logout();
            alert("Authentication failed: Please sign in with a verified Google account.");
            return;
          }
        }
        navigate('/dashboard');
      } catch (error) {
        console.error("Login failed:", error);
      }
    }
  };

  const handleUpgrade = async () => {
    if (!user) {
      try {
        await signInWithGoogle();
      } catch (error) {
        console.error("Login failed:", error);
        return;
      }
    }

    try {
      const response = await fetch('/api/create-razorpay-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: auth.currentUser?.uid, email: auth.currentUser?.email }),
      });
      const order = await response.json();

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: 'ResumeBuilder Premium',
        description: 'Unlimited resumes and AI analysis',
        order_id: order.id,
        handler: function () {
          navigate('/dashboard');
        },
        prefill: {
          email: auth.currentUser?.email || '',
        },
        theme: {
          color: '#f97316',
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err) {
      console.error('Error creating Razorpay order:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white overflow-hidden">
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-6">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] bg-gradient-to-b from-orange-500/20 via-transparent to-transparent blur-[120px] -z-10 opacity-50"></div>
        
        <div className="max-w-7xl mx-auto text-center space-y-8">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-full text-sm font-medium text-orange-400"
          >
            <Sparkles size={16} />
            <span>AI-Powered Resume Builder AaaS</span>
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-6xl md:text-8xl font-black tracking-tight leading-none"
          >
            Build Resumes that <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-red-600">Get You Hired.</span>
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-gray-400 max-w-2xl mx-auto"
          >
            Leverage Groq AI to optimize your resume for ATS, detect plagiarism, and generate professional content in seconds.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8"
          >
            <button 
              onClick={handleGetStarted}
              className="px-8 py-4 bg-white text-black font-black rounded-2xl text-lg hover:bg-gray-200 transition-all flex items-center gap-3 shadow-2xl shadow-white/10"
            >
              Get Started Free <ChevronRight size={20} />
            </button>
            <button className="px-8 py-4 bg-white/5 border border-white/10 rounded-2xl font-bold text-lg hover:bg-white/10 transition-all">
              View Templates
            </button>
          </motion.div>

          {/* Social Proof */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="pt-16 flex flex-wrap justify-center gap-8 opacity-40 grayscale hover:grayscale-0 transition-all duration-500"
          >
            <span className="text-xl font-bold tracking-widest">GOOGLE</span>
            <span className="text-xl font-bold tracking-widest">MICROSOFT</span>
            <span className="text-xl font-bold tracking-widest">AMAZON</span>
            <span className="text-xl font-bold tracking-widest">DELOITTE</span>
            <span className="text-xl font-bold tracking-widest">INFOSYS</span>
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-32 px-6 bg-white/5 relative">
        <div className="max-w-7xl mx-auto space-y-20">
          <div className="text-center space-y-4">
            <h2 className="text-4xl font-black tracking-tight">Engineered for Success</h2>
            <p className="text-gray-400 text-lg">Everything you need to land your dream job, powered by cutting-edge AI.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: <Zap className="text-orange-500" size={32} />,
                title: "Groq AI Optimization",
                desc: "Real-time ATS scoring and content enhancement using the world's fastest AI engine."
              },
              {
                icon: <Layout className="text-blue-500" size={32} />,
                title: "5 Pro Templates",
                desc: "Industry-specific designs for Consulting, Tech, Finance, IT, and Creative roles."
              },
              {
                icon: <ShieldCheck className="text-green-500" size={32} />,
                title: "Plagiarism Detection",
                desc: "Ensure your resume is 100% unique and professional with built-in plagiarism checks."
              },
              {
                icon: <Download className="text-purple-500" size={32} />,
                title: "Multi-Format Export",
                desc: "Download your resume in PDF or professional Word (.docx) formats instantly."
              },
              {
                icon: <FileText className="text-red-500" size={32} />,
                title: "DOCX Import",
                desc: "Already have a resume? Upload your DOCX and let our AI extract and optimize it."
              },
              {
                icon: <Star className="text-yellow-500" size={32} />,
                title: "ATS-Friendly",
                desc: "Our templates are rigorously tested to pass through modern Applicant Tracking Systems."
              }
            ].map((feature, idx) => (
              <motion.div 
                key={idx}
                whileHover={{ y: -10 }}
                className="p-8 bg-black/40 border border-white/10 rounded-3xl space-y-4 hover:border-orange-500/50 transition-all"
              >
                <div className="p-4 bg-white/5 rounded-2xl w-fit">{feature.icon}</div>
                <h3 className="text-xl font-bold">{feature.title}</h3>
                <p className="text-gray-400 leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-32 px-6">
        <div className="max-w-5xl mx-auto space-y-16">
          <div className="text-center space-y-4">
            <h2 className="text-4xl font-black tracking-tight">Choose Your Plan</h2>
            <p className="text-gray-400">Start for free and upgrade as you grow.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Free Plan */}
            <div className="p-10 bg-white/5 border border-white/10 rounded-3xl space-y-8 relative overflow-hidden group">
              <div className="space-y-2">
                <h3 className="text-2xl font-bold">Free Tier</h3>
                <p className="text-4xl font-black">₹0 <span className="text-lg text-gray-500 font-medium">/ month</span></p>
              </div>
              <ul className="space-y-4">
                {["1 Active Resume", "All 5 Professional Templates", "Basic AI Analysis", "PDF Export"].map((item, i) => (
                  <li key={i} className="flex items-center gap-3 text-gray-300">
                    <CheckCircle2 className="text-orange-500" size={18} /> {item}
                  </li>
                ))}
              </ul>
              <button 
                onClick={handleGetStarted}
                className="w-full py-4 bg-white/10 hover:bg-white/20 rounded-2xl font-bold transition-all"
              >
                Get Started
              </button>
            </div>

            {/* Pro Plan */}
            <div className="p-10 bg-gradient-to-br from-orange-500 to-red-600 rounded-3xl space-y-8 relative overflow-hidden shadow-2xl shadow-orange-500/20">
              <div className="absolute top-4 right-4 px-3 py-1 bg-white/20 rounded-full text-xs font-bold tracking-widest uppercase">Popular</div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold">Premium Pro</h3>
                <p className="text-4xl font-black">₹99 <span className="text-lg text-white/60 font-medium">/ resume</span></p>
              </div>
              <ul className="space-y-4">
                {[
                  "1 Credit = 1 Resume Download", 
                  "Advanced AI Intelligence", 
                  "Plagiarism Detection", 
                  "DOCX & PDF Export",
                  "Priority Support",
                  "Custom Branding"
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3 text-white">
                    <CheckCircle2 className="text-white" size={18} /> {item}
                  </li>
                ))}
              </ul>
              <button 
                onClick={handleUpgrade}
                className="w-full py-4 bg-white text-orange-600 font-black rounded-2xl shadow-xl hover:bg-gray-100 transition-all"
              >
                Buy a Credit
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 px-6 border-t border-white/10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-500 rounded-lg"><FileText size={24} /></div>
            <span className="text-2xl font-black tracking-tighter">ResumeAaaS</span>
          </div>
          <p className="text-gray-500 text-sm">© 2026 ResumeAaaS. Built with Groq AI & Firebase.</p>
          <div className="flex gap-6 text-gray-400">
            <a href="/privacy" className="hover:text-white transition-colors">Privacy</a>
            <a href="/terms" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
