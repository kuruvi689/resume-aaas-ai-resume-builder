import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { ResumeData, Resume, AIAnalysis } from '../types';
import { analyzeResume } from '../services/groqService';
import { ApexTemplate } from '../components/templates/ApexTemplate';
import { HorizonTemplate } from '../components/templates/HorizonTemplate';
import { VaultTemplate } from '../components/templates/VaultTemplate';
import { PrismTemplate } from '../components/templates/PrismTemplate';
import { CanvasTemplate } from '../components/templates/CanvasTemplate';
import { motion, AnimatePresence } from 'motion/react';
import {
  Save,
  Eye,
  Edit3,
  Sparkles,
  Download,
  ChevronLeft,
  Plus,
  Trash2,
  Layout,
  AlertCircle,
  CheckCircle2,
  FileText,
  Upload,
  Loader2,
  Lock,
  Unlock
} from 'lucide-react';
import { exportToPDF, exportToDOCX } from '../services/exportService';
import { importResumeFromDocx } from '../services/importService';

const INITIAL_DATA: ResumeData = {
  name: '',
  title: '',
  phone: '',
  email: '',
  address: '',
  linkedin: '',
  github: '',
  about: '',
  education: [],
  experience: [],
  technical_skills: '',
  soft_skills: '',
  languages: '',
  projects: [],
  certifications: [],
  activities: '',
  declaration: 'I hereby declare that all the information provided above is true to the best of my knowledge and belief.'
};

const TEMPLATES = [
  { id: 'apex', name: 'Apex', component: ApexTemplate, description: 'Consulting & Big 4' },
  { id: 'horizon', name: 'Horizon', component: HorizonTemplate, description: 'Tech & Product' },
  { id: 'vault', name: 'Vault', component: VaultTemplate, description: 'Finance & Banking' },
  { id: 'prism', name: 'Prism', component: PrismTemplate, description: 'IT & Entry Level' },
  { id: 'canvas', name: 'Canvas', component: CanvasTemplate, description: 'Creative & Marketing' }
];

export default function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user] = useAuthState(auth);
  const [resume, setResume] = useState<Resume | null>(null);
  const [activeTab, setActiveTab] = useState<'edit' | 'preview' | 'ai'>('edit');
  const [isSaving, setIsSaving] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);

  const validateEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [justUnlocked, setJustUnlocked] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;

    const fetchResume = async () => {
      if (!id || id === 'new') {
        const newResume: Resume = {
          id: crypto.randomUUID(),
          userId: user.uid,
          data: INITIAL_DATA,
          templateId: 'apex',
          createdAt: serverTimestamp() as any,
          updatedAt: serverTimestamp() as any
        };
        setResume(newResume);
        return;
      }

      try {
        const docRef = doc(db, 'resumes', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as Resume;
          if (data.userId !== user.uid) {
            navigate('/dashboard');
            return;
          }
          setResume(data);
          if (data.analysis) setAnalysis(data.analysis);
        } else {
          navigate('/dashboard');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `resumes/${id}`);
      }
    };

    fetchResume();
  }, [id, user, navigate]);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !resume) return;

    setIsImporting(true);
    setError(null);
    try {
      const parsedData = await importResumeFromDocx(file);
      setResume({
        ...resume,
        data: parsedData,
        updatedAt: serverTimestamp() as any
      });
    } catch (err) {
      console.error("Error importing resume:", err);
      setError("Failed to parse resume. Please ensure it's a valid .docx file and try again.");
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDataChange = (newData: Partial<ResumeData>) => {
    if (!resume) return;
    if (newData.email !== undefined) {
      if (newData.email && !validateEmail(newData.email)) {
        setEmailError('Please enter a valid email address');
      } else {
        setEmailError(null);
      }
    }
    setResume({
      ...resume,
      data: { ...resume.data, ...newData },
      updatedAt: new Date()
    });
    // Reset justUnlocked state when user makes changes after unlocking
    setJustUnlocked(false);
  };

  const saveResume = async () => {
    if (!user || !resume) return;
    setIsSaving(true);
    setError(null);
    try {
      const docRef = doc(db, 'resumes', resume.id);
      await setDoc(docRef, {
        ...resume,
        updatedAt: serverTimestamp()
      }, { merge: true });
      if (id === 'new') {
        navigate(`/editor/${resume.id}`, { replace: true });
      }
    } catch (err) {
      setError('Failed to save resume. Please try again.');
      handleFirestoreError(err, OperationType.WRITE, `resumes/${resume.id}`);
    } finally {
      setIsSaving(false);
    }
  };

  const runAIAnalysis = async () => {
    if (!resume) return;
    setIsAnalyzing(true);
    setError(null);
    try {
      const result = await analyzeResume(resume.data);
      setAnalysis(result);
      setResume(prev => prev ? { ...prev, analysis: result } : null);

      // Save analysis to DB
      const docRef = doc(db, 'resumes', resume.id);
      await updateDoc(docRef, { analysis: result, updatedAt: serverTimestamp() });
    } catch (err) {
      setError('AI Analysis failed. Please check your API key or try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleExportDirect = async (format: 'pdf' | 'docx') => {
    if (!resume || !user) return;

    try {
      if (format === 'pdf') {
        await exportToPDF('resume-preview', `${resume.data.name || 'Resume'}.pdf`);
      } else {
        await exportToDOCX(resume.data, `${resume.data.name || 'Resume'}.docx`);
      }
      // Lock the resume after successful export
      await updateDoc(doc(db, 'resumes', resume.id), {
        isExported: true,
        updatedAt: serverTimestamp()
      });
      setResume(prev => prev ? { ...prev, isExported: true } : null);
    } catch (err) {
      setError(`Failed to export as ${format.toUpperCase()}.`);
    }
  };

   const handleExport = async (format: 'pdf' | 'docx') => {
     if (!resume || !user) return;

     // Gate: Check if resume is already exported
     if (resume.isExported) {
       setError('Your resume is locked. Click "Unlock to Edit" first, then export again.');
       return;
     }

     if (analysis && analysis.plagScore > 60) {
       setError('Download blocked: Plagiarism score is too high (>60%). Please revise your content.');
       return;
     }

     setIsSaving(true);
     setError(null);

     try {
       const userRef = doc(db, 'users', user.uid);
       const userDoc = await getDoc(userRef);
       const userData = userDoc.data();

       const retailCredits = userData?.credits || 0;
       const instCredits = userData?.institutionalCredits || 0;
       const totalCredits = retailCredits + instCredits;
       const isAdmin = userData?.role === 'admin';

       const hasRetailCredit = retailCredits > 0;
       const hasInstitutionalCredit = instCredits > 0;

       if (!hasRetailCredit && !hasInstitutionalCredit && !isAdmin) {
         setIsSaving(false);
         await handleBuyCredit(format);
         return;
       }

       // Deduct: use institutionalCredits first, then retail credits
       if (hasInstitutionalCredit) {
         // Deduct one institutional credit
         await updateDoc(userRef, { institutionalCredits: instCredits - 1 });
         // Call API to record credit usage in institution records
         await fetch(`/api/institution/use-credit`, {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ studentUid: user.uid })
         });
       } else if (hasRetailCredit) {
         // Deduct one retail credit
         await updateDoc(userRef, { credits: retailCredits - 1 });
       }

       await handleExportDirect(format);
     } catch (err) {
       setError(`Failed to export as ${format.toUpperCase()}.`);
     } finally {
       setIsSaving(false);
     }
   };

  const unlockResume = async () => {
    if (!resume) return;
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'resumes', resume.id), {
        isExported: false,
        updatedAt: serverTimestamp()
      });
      setResume(prev => prev ? { ...prev, isExported: false } : null);
      setError(null);
      setJustUnlocked(true);
    } catch (err) {
      setError('Failed to unlock resume.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleBuyCredit = async (format: 'pdf' | 'docx') => {
    if (!user) return;
    setIsSaving(true);
    setError(null);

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
        name: 'ResumeBuilder Credit',
        description: '1 Credit = 1 Resume Download',
        order_id: order.id,
        handler: async function (response: any) {
          try {
            const userRef = doc(db, 'users', user.uid);
            const freshDoc = await getDoc(userRef);
            const freshData = freshDoc.data();
            await updateDoc(userRef, {
              credits: (freshData?.credits || 0) + 1,
              isPremium: true
            });
            // Immediately export with the new credit
            await handleExportDirect(format);
          } catch (err) {
            setError('Credit added but export failed. Click Export again.');
          }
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
      setIsSaving(false);
    }
  };

  if (!resume) return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white">Loading...</div>;

  const SelectedTemplate = TEMPLATES.find(t => t.id === resume.templateId)?.component || ApexTemplate;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      {/* Top Bar */}
      <header className="h-16 border-b border-white/10 bg-black/50 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <ChevronLeft size={20} />
          </button>
          <h1 className="text-lg font-bold truncate max-w-[200px]">{resume.data.name || 'Untitled Resume'}</h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-white/5 rounded-lg p-1 mr-4">
            <button
              onClick={() => setActiveTab('edit')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'edit' ? 'bg-orange-500 text-white' : 'hover:bg-white/5 text-gray-400'}`}
            >
              <Edit3 size={16} /> Edit
            </button>
            <button
              onClick={() => setActiveTab('preview')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'preview' ? 'bg-orange-500 text-white' : 'hover:bg-white/5 text-gray-400'}`}
            >
              <Eye size={16} /> Preview
            </button>
            <button
              onClick={() => setActiveTab('ai')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'ai' ? 'bg-orange-500 text-white' : 'hover:bg-white/5 text-gray-400'}`}
            >
              <Sparkles size={16} /> AI Analysis
            </button>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="file"
              accept=".docx"
              className="hidden"
              ref={fileInputRef}
              onChange={handleImport}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm font-medium flex items-center gap-2 transition-all disabled:opacity-50"
            >
              {isImporting ? <Loader2 className="animate-spin" size={18} /> : <Upload size={18} />}
              {isImporting ? 'Importing...' : 'Import DOCX'}
            </button>
            <button
              onClick={saveResume}
              disabled={isSaving}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-medium flex items-center gap-2 transition-all disabled:opacity-50"
            >
              <Save size={18} className={isSaving ? 'animate-spin' : ''} />
              {isSaving ? 'Saving...' : 'Save'}
            </button>
          </div>

          <div className="relative group">
            <button
              disabled={justUnlocked || isSaving}
              className={`px-4 py-2 bg-orange-500 hover:bg-orange-600 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${justUnlocked ? 'opacity-50 cursor-not-allowed' : ''}`}
              title={justUnlocked ? 'Edit your resume. Pay ₹99 when ready to download.' : undefined}
            >
              <Download size={18} /> Export
            </button>
            <div className="absolute right-0 top-full mt-2 w-48 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
              <button onClick={() => handleExport('pdf')} className="w-full text-left px-4 py-3 hover:bg-white/5 flex items-center gap-3 border-b border-white/5">
                <FileText size={16} className="text-red-400" /> PDF Document
              </button>
              <button onClick={() => handleExport('docx')} className="w-full text-left px-4 py-3 hover:bg-white/5 flex items-center gap-3">
                <FileText size={16} className="text-blue-400" /> Word Document
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Left Panel: Form */}
        <div className={`flex-1 overflow-y-auto p-8 custom-scrollbar ${activeTab !== 'edit' ? 'hidden lg:block' : ''}`}>
          <div className="max-w-3xl mx-auto space-y-12">
            {error && (
              <div className="bg-red-500/10 border border-red-500/50 p-4 rounded-xl flex items-start gap-3 text-red-200">
                <AlertCircle className="shrink-0" size={20} />
                <p className="text-sm">{error}</p>
              </div>
            )}

            {/* Lock Overlay - when resume is exported */}
            {resume?.isExported && (
              <div className="p-6 bg-amber-500/10 border border-amber-500/30 rounded-xl flex flex-col items-center justify-center text-center">
                <Lock className="w-12 h-12 text-amber-500 mb-4" size={48} />
                <h3 className="text-lg font-bold text-amber-400 mb-2">Resume is Locked</h3>
                <p className="text-sm text-gray-400 mb-4 max-w-md">
                  Editing is free. You'll need 1 credit (₹99) to download your next version.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={unlockResume}
                    disabled={isSaving}
                    className="px-5 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-medium flex items-center gap-2 transition-all disabled:opacity-50 border border-white/10"
                  >
                    Unlock to Edit (Free)
                  </button>
                  <button
                    onClick={() => handleBuyCredit('pdf')}
                    disabled={isSaving}
                    className="px-5 py-2 bg-orange-500 hover:bg-orange-600 rounded-lg text-sm font-medium flex items-center gap-2 transition-all disabled:opacity-50"
                  >
                    Buy Credit Now
                  </button>
                </div>
              </div>
            )}

            {/* Template Picker */}
            <section>
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <Layout className="text-orange-500" /> Template Style
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {TEMPLATES.map(t => (
                  <button
                    key={t.id}
                    onClick={() => setResume({ ...resume, templateId: t.id })}
                    className={`p-4 rounded-xl border-2 transition-all text-left ${resume.templateId === t.id ? 'border-orange-500 bg-orange-500/10' : 'border-white/10 hover:border-white/30 bg-white/5'}`}
                  >
                    <p className="font-bold text-sm">{t.name}</p>
                    <p className="text-xs text-gray-400 mt-1">{t.description}</p>
                  </button>
                ))}
              </div>
            </section>

            {/* Personal Info */}
            <section className="space-y-6">
              <h2 className="text-xl font-bold border-b border-white/10 pb-2">Personal Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">Full Name *</label>
                  <input
                    type="text"
                    value={resume.data.name}
                    onChange={e => handleDataChange({ name: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all"
                    placeholder="John Doe"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">Professional Title</label>
                  <input
                    type="text"
                    value={resume.data.title}
                    onChange={e => handleDataChange({ title: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all"
                    placeholder="Software Engineer"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">Email</label>
                  <input
                    type="email"
                    value={resume.data.email}
                    onChange={e => handleDataChange({ email: e.target.value })}
                    className={`w-full bg-white/5 border rounded-lg px-4 py-2 outline-none transition-all ${emailError ? 'border-red-500 focus:border-red-500' : 'border-white/10 focus:border-orange-500'}`}
                    placeholder="john@example.com"
                  />
                  {emailError && <p className="text-xs text-red-500 mt-1">{emailError}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">Phone</label>
                  <input
                    type="text"
                    value={resume.data.phone}
                    onChange={e => handleDataChange({ phone: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all"
                  />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <label className="text-sm font-medium text-gray-400">Address / Location</label>
                  <input
                    type="text"
                    value={resume.data.address}
                    onChange={e => handleDataChange({ address: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">LinkedIn URL</label>
                  <input
                    type="text"
                    value={resume.data.linkedin}
                    onChange={e => handleDataChange({ linkedin: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">GitHub / Portfolio</label>
                  <input
                    type="text"
                    value={resume.data.github}
                    onChange={e => handleDataChange({ github: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all"
                  />
                </div>
              </div>
            </section>

            {/* About */}
            <section className="space-y-4">
              <h2 className="text-xl font-bold border-b border-white/10 pb-2">Professional Summary</h2>
              <textarea
                value={resume.data.about}
                onChange={e => handleDataChange({ about: e.target.value })}
                rows={4}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:border-orange-500 outline-none transition-all resize-none"
                placeholder="Write a 2-3 sentence summary of your career and goals..."
              />
            </section>

            {/* Experience */}
            <section className="space-y-6">
              <div className="flex justify-between items-center border-b border-white/10 pb-2">
                <h2 className="text-xl font-bold">Experience</h2>
                <button
                  onClick={() => handleDataChange({
                    experience: [...resume.data.experience, { title: '', company: '', duration: '', bullets: '' }]
                  })}
                  className="p-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 rounded-lg transition-all"
                >
                  <Plus size={20} />
                </button>
              </div>
              <div className="space-y-8">
                {resume.data.experience.map((exp, idx) => (
                  <div key={idx} className="bg-white/5 p-6 rounded-xl border border-white/5 space-y-4 relative group">
                    <button
                      onClick={() => {
                        const newExp = [...resume.data.experience];
                        newExp.splice(idx, 1);
                        handleDataChange({ experience: newExp });
                      }}
                      className="absolute top-4 right-4 p-2 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 size={18} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        placeholder="Job Title"
                        value={exp.title}
                        onChange={e => {
                          const newExp = [...resume.data.experience];
                          newExp[idx].title = e.target.value;
                          handleDataChange({ experience: newExp });
                        }}
                        className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                      />
                      <input
                        placeholder="Company"
                        value={exp.company}
                        onChange={e => {
                          const newExp = [...resume.data.experience];
                          newExp[idx].company = e.target.value;
                          handleDataChange({ experience: newExp });
                        }}
                        className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                      />
                      <input
                        placeholder="Duration (e.g. Jan 2020 - Present)"
                        value={exp.duration}
                        onChange={e => {
                          const newExp = [...resume.data.experience];
                          newExp[idx].duration = e.target.value;
                          handleDataChange({ experience: newExp });
                        }}
                        className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                      />
                    </div>
                    <textarea
                      placeholder="Responsibilities (one per line)"
                      value={exp.bullets}
                      onChange={e => {
                        const newExp = [...resume.data.experience];
                        newExp[idx].bullets = e.target.value;
                        handleDataChange({ experience: newExp });
                      }}
                      rows={4}
                      className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500 resize-none"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Education */}
            <section className="space-y-6">
              <div className="flex justify-between items-center border-b border-white/10 pb-2">
                <h2 className="text-xl font-bold">Education</h2>
                <button
                  onClick={() => handleDataChange({
                    education: [...resume.data.education, { degree: '', institution: '', year: '', grade: '' }]
                  })}
                  className="p-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 rounded-lg transition-all"
                >
                  <Plus size={20} />
                </button>
              </div>
              <div className="space-y-6">
                {resume.data.education.map((edu, idx) => (
                  <div key={idx} className="bg-white/5 p-6 rounded-xl border border-white/5 space-y-4 relative group">
                    <button
                      onClick={() => {
                        const newEdu = [...resume.data.education];
                        newEdu.splice(idx, 1);
                        handleDataChange({ education: newEdu });
                      }}
                      className="absolute top-4 right-4 p-2 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 size={18} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        placeholder="Degree"
                        value={edu.degree}
                        onChange={e => {
                          const newEdu = [...resume.data.education];
                          newEdu[idx].degree = e.target.value;
                          handleDataChange({ education: newEdu });
                        }}
                        className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                      />
                      <input
                        placeholder="Institution"
                        value={edu.institution}
                        onChange={e => {
                          const newEdu = [...resume.data.education];
                          newEdu[idx].institution = e.target.value;
                          handleDataChange({ education: newEdu });
                        }}
                        className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                      />
                      <input
                        placeholder="Year"
                        value={edu.year}
                        onChange={e => {
                          const newEdu = [...resume.data.education];
                          newEdu[idx].year = e.target.value;
                          handleDataChange({ education: newEdu });
                        }}
                        className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                      />
                      <input
                        placeholder="Grade / CGPA"
                        value={edu.grade}
                        onChange={e => {
                          const newEdu = [...resume.data.education];
                          newEdu[idx].grade = e.target.value;
                          handleDataChange({ education: newEdu });
                        }}
                        className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Skills */}
            <section className="space-y-6">
              <h2 className="text-xl font-bold border-b border-white/10 pb-2">Skills & Languages</h2>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">Technical Skills (comma separated)</label>
                  <textarea
                    value={resume.data.technical_skills}
                    onChange={e => handleDataChange({ technical_skills: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all resize-none"
                    placeholder="Python, React, SQL, etc."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">Soft Skills (comma separated)</label>
                  <textarea
                    value={resume.data.soft_skills}
                    onChange={e => handleDataChange({ soft_skills: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all resize-none"
                    placeholder="Leadership, Communication, etc."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">Languages (comma separated)</label>
                  <input
                    type="text"
                    value={resume.data.languages}
                    onChange={e => handleDataChange({ languages: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-orange-500 outline-none transition-all"
                    placeholder="English, Tamil, etc."
                  />
                </div>
              </div>
            </section>

            {/* Projects */}
            <section className="space-y-6">
              <div className="flex justify-between items-center border-b border-white/10 pb-2">
                <h2 className="text-xl font-bold">Projects</h2>
                <button
                  onClick={() => handleDataChange({
                    projects: [...resume.data.projects, { name: '', tech: '', description: '' }]
                  })}
                  className="p-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 rounded-lg transition-all"
                >
                  <Plus size={20} />
                </button>
              </div>
              <div className="space-y-6">
                {resume.data.projects.map((proj, idx) => (
                  <div key={idx} className="bg-white/5 p-6 rounded-xl border border-white/5 space-y-4 relative group">
                    <button
                      onClick={() => {
                        const newProj = [...resume.data.projects];
                        newProj.splice(idx, 1);
                        handleDataChange({ projects: newProj });
                      }}
                      className="absolute top-4 right-4 p-2 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 size={18} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        placeholder="Project Name"
                        value={proj.name}
                        onChange={e => {
                          const newProj = [...resume.data.projects];
                          newProj[idx].name = e.target.value;
                          handleDataChange({ projects: newProj });
                        }}
                        className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                      />
                      <input
                        placeholder="Tech Stack"
                        value={proj.tech}
                        onChange={e => {
                          const newProj = [...resume.data.projects];
                          newProj[idx].tech = e.target.value;
                          handleDataChange({ projects: newProj });
                        }}
                        className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                      />
                    </div>
                    <textarea
                      placeholder="Description"
                      value={proj.description}
                      onChange={e => {
                        const newProj = [...resume.data.projects];
                        newProj[idx].description = e.target.value;
                        handleDataChange({ projects: newProj });
                      }}
                      rows={2}
                      className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500 resize-none"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Certifications */}
            <section className="space-y-6">
              <div className="flex justify-between items-center border-b border-white/10 pb-2">
                <h2 className="text-xl font-bold">Certifications</h2>
                <button
                  onClick={() => handleDataChange({
                    certifications: [...resume.data.certifications, { name: '', issuer: '', description: '' }]
                  })}
                  className="p-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 rounded-lg transition-all"
                >
                  <Plus size={20} />
                </button>
              </div>
              <div className="space-y-6">
                {resume.data.certifications.map((cert, idx) => (
                  <div key={idx} className="bg-white/5 p-6 rounded-xl border border-white/5 space-y-4 relative group">
                    <button
                      onClick={() => {
                        const newCert = [...resume.data.certifications];
                        newCert.splice(idx, 1);
                        handleDataChange({ certifications: newCert });
                      }}
                      className="absolute top-4 right-4 p-2 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 size={18} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        placeholder="Certification Name"
                        value={cert.name}
                        onChange={e => {
                          const newCert = [...resume.data.certifications];
                          newCert[idx].name = e.target.value;
                          handleDataChange({ certifications: newCert });
                        }}
                        className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                      />
                      <input
                        placeholder="Issuer"
                        value={cert.issuer}
                        onChange={e => {
                          const newCert = [...resume.data.certifications];
                          newCert[idx].issuer = e.target.value;
                          handleDataChange({ certifications: newCert });
                        }}
                        className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500"
                      />
                    </div>
                    <textarea
                      placeholder="Description (optional)"
                      value={cert.description}
                      onChange={e => {
                        const newCert = [...resume.data.certifications];
                        newCert[idx].description = e.target.value;
                        handleDataChange({ certifications: newCert });
                      }}
                      rows={3}
                      className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2 outline-none focus:border-orange-500 resize-none"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Activities */}
            <section className="space-y-4">
              <h2 className="text-xl font-bold border-b border-white/10 pb-2">Activities</h2>
              <textarea
                value={resume.data.activities}
                onChange={e => handleDataChange({ activities: e.target.value })}
                rows={4}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:border-orange-500 outline-none transition-all resize-none"
                placeholder="List your extracurricular activities, clubs, volunteering, etc."
              />
            </section>

            {/* Declaration */}
            <section className="space-y-4">
              <h2 className="text-xl font-bold border-b border-white/10 pb-2">Declaration</h2>
              <textarea
                value={resume.data.declaration}
                onChange={e => handleDataChange({ declaration: e.target.value })}
                rows={2}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:border-orange-500 outline-none transition-all resize-none"
              />
            </section>
          </div>
        </div>

        {/* Right Panel: Preview */}
        <div className={`flex-1 overflow-y-auto bg-white/5 p-8 ${activeTab !== 'preview' ? 'hidden lg:block' : ''}`}>
          <div id="resume-preview" className="bg-white text-black p-8 shadow-2xl mx-auto" style={{ maxWidth: '210mm', minHeight: '297mm' }}>
            <SelectedTemplate data={resume.data} />
          </div>
        </div>
      </main>
    </div>
  );
}