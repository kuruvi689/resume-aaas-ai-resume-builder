import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, onSnapshot, deleteDoc, doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Resume, UserProfile } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  FileText,
  Zap, 
  Trash2, 
  Edit3, 
  Sparkles, 
  Layout, 
  Clock,
  AlertCircle,
  Crown,
  Upload,
  Loader2,
  Shield,
  User,
  Settings,
  X
} from 'lucide-react';
import { importResumeFromDocx } from '../services/importService';

export default function Dashboard() {
  const [user] = useAuthState(auth);
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showProfileSettings, setShowProfileSettings] = useState(false);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [profileEmail, setProfileEmail] = useState('');
  const [profileName, setProfileName] = useState('');
  const [profileEmailError, setProfileEmailError] = useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const validateEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  useEffect(() => {
    if (profile) {
      setProfileName(profile.displayName);
      setProfileEmail(profile.email);
    }
  }, [profile]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;

    if (profileEmail && !validateEmail(profileEmail)) {
      setProfileEmailError('Please enter a valid email address');
      return;
    }

    setIsUpdatingProfile(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: profileName,
        email: profileEmail
      });
      setProfile({ ...profile, displayName: profileName, email: profileEmail });
      setShowProfileSettings(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }

    // Fetch Profile with real-time updates
    const unsubProfile = onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (snap.exists()) {
        const data = snap.data() as UserProfile
        const isAdminEmail = user.email === 'ssivanesh544@gmail.com'
        if (isAdminEmail && data.role !== 'admin') {
          updateDoc(doc(db, 'users', user.uid), { role: 'admin' })
          setProfile({ ...data, role: 'admin' })
        } else {
          setProfile(data)
        }
      }
    });

    // Fetch Resumes
    const q = query(collection(db, 'resumes'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const resumeList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Resume));
      setResumes(resumeList.sort((a, b) => b.updatedAt?.seconds - a.updatedAt?.seconds));
      setIsLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'resumes');
      setIsLoading(false);
    });

    return () => {
      unsubProfile();
      unsubscribe();
    };
  }, [user, navigate]);

  const createNewResume = () => {
    if (!profile?.isPremium && resumes.length >= 1) {
      setError('Free tier limit reached (1 resume). Upgrade to Premium for unlimited resumes!');
      return;
    }
    navigate('/editor/new');
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!profile?.isPremium && resumes.length >= 1) {
      setError('Free tier limit reached (1 resume). Upgrade to Premium for unlimited resumes!');
      return;
    }

    setIsUploading(true);
    setError(null);
    try {
      const parsedData = await importResumeFromDocx(file);
      const newResumeRef = doc(collection(db, 'resumes'));
      const newResume: Resume = {
        id: newResumeRef.id,
        userId: user.uid,
        templateId: 'apex',
        data: parsedData,
        analysis: {
          atsScore: 0,
          plagScore: 0,
          suggestions: [],
          keywordRecommendations: [],
          sectionAnalysis: {}
        },
        createdAt: serverTimestamp() as any,
        updatedAt: serverTimestamp() as any
      };
      await setDoc(newResumeRef, newResume);
      navigate(`/editor/${newResumeRef.id}`);
    } catch (err) {
      console.error("Error uploading resume:", err);
      setError("Failed to parse resume. Please ensure it's a valid .docx file and try again.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const deleteResume = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this resume?')) return;
    
    try {
      await deleteDoc(doc(db, 'resumes', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `resumes/${id}`);
    }
  };

  const handleUpgrade = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const response = await fetch('/api/create-razorpay-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.uid, email: user.email }),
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
          // The webhook will handle the backend upgrade
          window.location.reload();
        },
        prefill: {
          email: user.email || '',
        },
        theme: {
          color: '#f97316',
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err) {
      console.error('Error creating Razorpay order:', err);
      setError('Failed to initiate payment. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white">Loading...</div>;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-8">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-4xl font-black tracking-tight mb-2">Welcome back, {profile?.displayName}</h1>
            <p className="text-gray-400">Manage your professional resumes and AI insights.</p>
          </div>
          <div className="flex items-center gap-4">
            {profile?.role === 'admin' && (
              <button
                onClick={() => navigate('/admin')}
                className="px-6 py-4 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-2xl font-bold text-lg hover:bg-blue-500/20 transition-all flex items-center justify-center gap-3"
              >
                <Shield size={24} /> Admin
              </button>
            )}
            <input
              type="file"
              accept=".docx"
              className="hidden"
              ref={fileInputRef}
              onChange={handleUpload}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="px-6 py-4 bg-white/5 border border-white/10 rounded-2xl font-bold text-lg hover:bg-white/10 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {isUploading ? <Loader2 className="animate-spin" size={24} /> : <Upload size={24} />}
              {isUploading ? 'Parsing...' : 'Upload DOCX'}
            </button>
            <button
              onClick={() => setShowProfileSettings(true)}
              className="p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all text-gray-400 hover:text-white"
              title="Profile Settings"
            >
              <Settings size={24} />
            </button>
            <button
              onClick={createNewResume}
              className="px-8 py-4 bg-gradient-to-r from-orange-500 to-red-600 rounded-2xl font-bold text-lg shadow-xl hover:shadow-orange-500/20 transition-all flex items-center justify-center gap-3 active:scale-95"
            >
              <Plus size={24} /> New Resume
            </button>
          </div>
        </header>

        {/* Credit Card */}
        <div className="bg-white/5 rounded-2xl p-6 border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-orange-500/20 text-orange-400 rounded-xl">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase font-bold tracking-widest">Credits Remaining</p>
              <p className="text-3xl font-black">{profile?.credits ?? 0}</p>
            </div>
          </div>

          {(profile?.credits ?? 0) === 0 && (
            <button
              onClick={handleUpgrade}
              className="px-6 py-3 bg-gradient-to-r from-orange-500 to-red-600 rounded-xl font-bold text-lg shadow-md hover:shadow-orange-500/20 transition-all flex items-center justify-center gap-3"
            >
              Buy Credit ₹99
            </button>
          )}
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-orange-500/10 border border-orange-500/50 p-4 rounded-xl flex items-center justify-between text-orange-200"
          >
            <div className="flex items-center gap-3">
              <AlertCircle size={20} />
              <p className="text-sm font-medium">{error}</p>
            </div>
            <button 
              onClick={handleUpgrade}
              className="text-xs font-bold uppercase tracking-widest hover:underline"
            >
              Upgrade Now
            </button>
          </motion.div>
        )}

        {/* Profile Settings Modal */}
        <AnimatePresence>
          {showProfileSettings && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-[#121212] border border-white/10 rounded-3xl p-8 w-full max-w-md shadow-2xl"
              >
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-2xl font-bold flex items-center gap-3">
                    <User className="text-orange-500" /> Profile Settings
                  </h2>
                  <button 
                    onClick={() => setShowProfileSettings(false)}
                    className="p-2 hover:bg-white/5 rounded-lg transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleUpdateProfile} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-400">Display Name</label>
                    <input 
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none transition-all"
                      placeholder="Your Name"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-400">Profile Email</label>
                    <input 
                      type="email"
                      value={profileEmail}
                      onChange={(e) => {
                        setProfileEmail(e.target.value);
                        if (profileEmailError) setProfileEmailError(null);
                      }}
                      className={`w-full bg-white/5 border rounded-xl px-4 py-3 outline-none transition-all ${profileEmailError ? 'border-red-500 focus:border-red-500' : 'border-white/10 focus:border-orange-500'}`}
                      placeholder="your@email.com"
                    />
                    {profileEmailError && <p className="text-xs text-red-500 mt-1">{profileEmailError}</p>}
                    <p className="text-[10px] text-gray-500 mt-1 uppercase tracking-widest font-bold">This email is used for resume contact info by default.</p>
                  </div>

                  <div className="pt-4">
                    <button
                      type="submit"
                      disabled={isUpdatingProfile}
                      className="w-full py-4 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-bold rounded-2xl shadow-xl shadow-orange-500/20 transition-all flex items-center justify-center gap-2"
                    >
                      {isUpdatingProfile ? <Loader2 className="animate-spin" size={20} /> : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white/5 p-6 rounded-2xl border border-white/10 flex items-center gap-4">
            <div className="p-3 bg-blue-500/20 text-blue-400 rounded-xl"><FileText size={24} /></div>
            <div>
              <p className="text-xs text-gray-400 uppercase font-bold tracking-widest">Resumes</p>
              <p className="text-2xl font-black">{resumes.length} / {profile?.isPremium ? '∞' : '1'}</p>
            </div>
          </div>
          <div className="bg-white/5 p-6 rounded-2xl border border-white/10 flex items-center gap-4">
            <div className="p-3 bg-orange-500/20 text-orange-400 rounded-xl"><Sparkles size={24} /></div>
            <div>
              <p className="text-xs text-gray-400 uppercase font-bold tracking-widest">Avg. ATS Score</p>
              <p className="text-2xl font-black">
                {resumes.length > 0 
                  ? Math.round(resumes.reduce((acc, r) => acc + (r.analysis?.atsScore || 0), 0) / resumes.length) 
                  : 0}%
              </p>
            </div>
          </div>
          <div className="bg-white/5 p-6 rounded-2xl border border-white/10 flex items-center gap-4">
            <div className="p-3 bg-purple-500/20 text-purple-400 rounded-xl"><Crown size={24} /></div>
            <div className="flex-1">
              <p className="text-xs text-gray-400 uppercase font-bold tracking-widest">Plan</p>
              <p className="text-2xl font-black">{profile?.isPremium ? 'Premium' : 'Free Tier'}</p>
              {profile?.credits !== undefined && profile.credits > 0 ? (
                <p className="text-sm text-green-400 font-medium">{profile.credits} Credits remaining</p>
              ) : profile?.credits === 0 ? (
                <p className="text-sm text-red-400 font-medium">0 Credits</p>
              ) : null}
            </div>
            {!profile?.isPremium && (
              <button
                onClick={handleUpgrade}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-xl text-xs font-bold transition-colors"
              >
                Upgrade
              </button>
            )}
          </div>
        </div>

        {/* Resume Grid */}
        <section>
          <h2 className="text-2xl font-bold mb-8 flex items-center gap-3">
            <Layout className="text-orange-500" /> Your Resumes
          </h2>

          {resumes.length === 0 ? (
            <div className="bg-white/5 border-2 border-dashed border-white/10 rounded-3xl p-20 text-center">
              <div className="p-6 bg-white/5 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6">
                <FileText size={40} className="text-gray-500" />
              </div>
              <h3 className="text-xl font-bold mb-2">No resumes yet</h3>
              <p className="text-gray-400 mb-8 max-w-sm mx-auto">Create your first professional resume using our AI-powered templates.</p>
              <button 
                onClick={createNewResume}
                className="px-6 py-3 bg-white text-black font-bold rounded-xl hover:bg-gray-200 transition-all"
              >
                Get Started
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence>
                {resumes.map((resume) => (
                  <motion.div
                    key={resume.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    onClick={() => navigate(`/editor/${resume.id}`)}
                    className="group bg-white/5 border border-white/10 rounded-3xl p-6 hover:bg-white/10 transition-all cursor-pointer relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-all">
                      <button 
                        onClick={(e) => deleteResume(resume.id, e)}
                        className="p-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500 hover:text-white transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>

                    <div className="flex items-start gap-4 mb-6">
                      <div className="p-4 bg-orange-500/20 text-orange-400 rounded-2xl group-hover:scale-110 transition-transform">
                        <FileText size={32} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-xl font-bold truncate pr-8">{resume.data.name || 'Untitled Resume'}</h3>
                        <p className="text-sm text-gray-400 truncate">{resume.data.title || 'No Title'}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-6 border-t border-white/10">
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Clock size={14} />
                        <span>{resume.updatedAt?.toDate()?.toLocaleDateString() || 'Just now'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-widest text-gray-400">ATS</span>
                        <span className={`text-lg font-black ${resume.analysis?.atsScore && resume.analysis.atsScore > 80 ? 'text-green-400' : 'text-orange-400'}`}>
                          {resume.analysis?.atsScore || 0}%
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 flex gap-2">
                      <button className="flex-1 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all">
                        <Edit3 size={16} /> Edit
                      </button>
                      <button className="flex-1 py-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all">
                        <Sparkles size={16} /> AI Insights
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
