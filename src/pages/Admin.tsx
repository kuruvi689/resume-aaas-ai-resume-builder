import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, updateDoc, deleteDoc, orderBy } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { UserProfile, Resume } from '../types';
import { InstitutionProfile, CoordinatorProfile } from '../types/institutional';
import { motion } from 'motion/react';
import { Users, FileText, Shield, Trash2, CheckCircle, XCircle, Search, LayoutDashboard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Admin() {
const [users, setUsers] = useState<UserProfile[]>([]);
const [resumes, setResumes] = useState<Resume[]>([]);
const [institutions, setInstitutions] = useState<InstitutionProfile[]>([]);
const [coordinators, setCoordinators] = useState<CoordinatorProfile[]>([]);
const [loading, setLoading] = useState(true);
const [activeTab, setActiveTab] = useState<'users' | 'resumes' | 'institutions' | 'coordinators'>('users');
const [searchTerm, setSearchTerm] = useState('');
const [isAdmin, setIsAdmin] = useState(false);
const navigate = useNavigate();

  useEffect(() => {
    const checkAdmin = async () => {
      if (!auth.currentUser) {
        navigate('/');
        return;
      }

      const userDoc = await getDocs(query(collection(db, 'users'), orderBy('uid')));
      const currentUserProfile = userDoc.docs.find(d => d.id === auth.currentUser?.uid)?.data() as UserProfile;
      
      if (currentUserProfile?.role === 'admin' || auth.currentUser.email === 'ssivanesh544@gmail.com') {
        setIsAdmin(true);
        fetchData();
      } else {
        navigate('/dashboard');
      }
    };

    checkAdmin();
  }, [navigate]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const usersSnap = await getDocs(collection(db, 'users'));
      const resumesSnap = await getDocs(collection(db, 'resumes'));
      const institutionsSnap = await getDocs(collection(db, 'institutions'));
      const coordinatorsSnap = await getDocs(collection(db, 'coordinators'));

      setUsers(usersSnap.docs.map(doc => doc.data() as UserProfile));
      setResumes(resumesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Resume)));
      setInstitutions(institutionsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as InstitutionProfile)));
      setCoordinators(coordinatorsSnap.docs.map(doc => ({ uid: doc.id, ...doc.data() } as CoordinatorProfile)));
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const togglePremium = async (userId: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, 'users', userId), {
        isPremium: !currentStatus
      });
      setUsers(users.map(u => u.uid === userId ? { ...u, isPremium: !currentStatus } : u));
    } catch (error) {
      console.error('Error updating premium status:', error);
    }
  };

  const deleteUser = async (userId: string) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;
    try {
      await deleteDoc(doc(db, 'users', userId));
      setUsers(users.filter(u => u.uid !== userId));
    } catch (error) {
      console.error('Error deleting user:', error);
    }
  };

  const deleteResume = async (resumeId: string) => {
    if (!window.confirm('Are you sure you want to delete this resume?')) return;
    try {
      await deleteDoc(doc(db, 'resumes', resumeId));
      setResumes(resumes.filter(r => r.id !== resumeId));
    } catch (error) {
      console.error('Error deleting resume:', error);
    }
  };

  const filteredUsers = users.filter(u => 
    u.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredResumes = resumes.filter(r => 
    r.data.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.data.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Shield className="text-blue-500" /> Admin Panel
            </h1>
            <p className="text-gray-400 mt-1">Manage users, resumes, and system settings</p>
          </div>
          <button 
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <LayoutDashboard size={18} /> Back to Dashboard
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gray-900/50 border border-gray-800 p-6 rounded-xl">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-500/10 rounded-lg">
                <Users className="text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-gray-400">Total Users</p>
                <p className="text-2xl font-bold">{users.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-gray-900/50 border border-gray-800 p-6 rounded-xl">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-500/10 rounded-lg">
                <FileText className="text-purple-500" />
              </div>
              <div>
                <p className="text-sm text-gray-400">Total Resumes</p>
                <p className="text-2xl font-bold">{resumes.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-gray-900/50 border border-gray-800 p-6 rounded-xl">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-500/10 rounded-lg">
                <Shield className="text-green-500" />
              </div>
              <div>
                <p className="text-sm text-gray-400">Premium Users</p>
                <p className="text-2xl font-bold">{users.filter(u => u.isPremium).length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs & Search */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
<div className="flex bg-gray-900 rounded-lg p-1">
             <button
               onClick={() => setActiveTab('users')}
               className={`px-6 py-2 rounded-md transition-all ${activeTab === 'users' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
             >
               Users
             </button>
             <button
               onClick={() => setActiveTab('resumes')}
               className={`px-6 py-2 rounded-md transition-all ${activeTab === 'resumes' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
             >
               Resumes
             </button>
             <button
               onClick={() => setActiveTab('institutions')}
               className={`px-6 py-2 rounded-md transition-all ${activeTab === 'institutions' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
             >
               Institutions
             </button>
             <button
               onClick={() => setActiveTab('coordinators')}
               className={`px-6 py-2 rounded-md transition-all ${activeTab === 'coordinators' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
             >
               Coordinators
             </button>
           </div>
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input
              type="text"
              placeholder={`Search ${activeTab}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-900 border border-gray-800 rounded-lg py-2 pl-10 pr-4 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Content Table */}
        <div className="bg-gray-900/50 border border-gray-800 rounded-xl overflow-hidden">
{loading ? (
             <div className="p-12 text-center text-gray-400">Loading data...</div>
           ) : activeTab === 'institutions' ? (
             <table className="w-full text-left">
               <thead>
                 <tr className="bg-gray-900 border-b border-gray-800">
                   <th className="px-6 py-4 text-sm font-semibold text-gray-400">Institution</th>
                   <th className="px-6 py-4 text-sm font-semibold text-gray-400">Tier</th>
                   <th className="px-6 py-4 text-sm font-semibold text-gray-400">Credits Remaining</th>
                   <th className="px-6 py-4 text-sm font-semibold text-gray-400">Status</th>
                   <th className="px-6 py-4 text-sm font-semibold text-gray-400">Coordinator</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-gray-800">
                 {institutions.map((inst) => (
                   <tr key={inst.id} className="hover:bg-gray-800/30 transition-colors">
                     <td className="px-6 py-4">
                       <div>
                         <p className="font-medium">{inst.name}</p>
                         <p className="text-xs text-gray-500">{inst.adminEmail}</p>
                       </div>
                     </td>
                     <td className="px-6 py-4">
                       <span className="px-2 py-1 rounded text-xs font-bold uppercase bg-orange-500/20 text-orange-400">
                         {inst.tier}
                       </span>
                     </td>
                     <td className="px-6 py-4 text-gray-400">{inst.creditsRemaining} / {inst.creditsPurchased}</td>
                     <td className="px-6 py-4">
                       <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                         inst.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'
                       }`}>
                         {inst.status}
                       </span>
                     </td>
                     <td className="px-6 py-4 text-gray-400 text-sm">{inst.coordinatorEmail}</td>
                   </tr>
                 ))}
               </tbody>
             </table>
           ) : activeTab === 'coordinators' ? (
             <div className="space-y-6">
               <div className="bg-gray-900/50 border border-gray-800 rounded-xl overflow-hidden">
                 <div className="px-6 py-4 border-b border-gray-800">
                   <h2 className="text-lg font-semibold">Coordinators ({coordinators.length})</h2>
                 </div>
                 <table className="w-full text-left">
                   <thead>
                     <tr className="bg-gray-900 border-b border-gray-800">
                       <th className="px-6 py-3 text-sm font-semibold text-gray-400">Coordinator</th>
                       <th className="px-6 py-3 text-sm font-semibold text-gray-400">Institutions Referred</th>
                       <th className="px-6 py-3 text-sm font-semibold text-gray-400">Commission Owed</th>
                       <th className="px-6 py-3 text-sm font-semibold text-gray-400">Commission Paid</th>
                       <th className="px-6 py-3 text-sm font-semibold text-gray-400">Actions</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-gray-800">
                     {coordinators.map((coord) => (
                       <tr key={coord.uid} className="hover:bg-gray-800/30 transition-colors">
                         <td className="px-6 py-4">
                           <div className="flex items-center gap-3">
                             <img src={coord.photoURL || '/default-avatar.png'} alt="" className="w-8 h-8 rounded-full" />
                             <div>
                               <p className="font-medium">{coord.displayName}</p>
                               <p className="text-xs text-gray-500">{coord.email}</p>
                             </div>
                           </div>
                         </td>
                         <td className="px-6 py-4">{coord.institutionsReferred.length}</td>
                         <td className="px-6 py-4 text-green-400">₹{(coord.commissionOwed || 0).toLocaleString()}</td>
                         <td className="px-6 py-4 text-blue-400">₹{(coord.commissionPaid || 0).toLocaleString()}</td>
                         <td className="px-6 py-4 flex space-x-2">
                           <button
                             onClick={() => {
                               // Mark payout as paid - we'd need to know the amount, but for simplicity
                               // we'll just mark the full owed amount as paid
                               fetch(`/api/admin/payout`, {
                                 method: 'POST',
                                 headers: {
                                   'Content-Type': 'application/json',
                                   'Authorization': `Bearer ${localStorage.getItem('firebaseIdToken') || ''}`
                                 },
                                 body: JSON.stringify({
                                   coordinatorId: coord.uid,
                                   amount: coord.commissionOwed || 0
                                 })
                               }).then(() => {
                                 // Update local state
                                 setCoordinators(prev => prev.map(c => 
                                   c.uid === coord.uid 
                                     ? {...c, commissionPaid: (c.commissionOwed || 0), commissionOwed: 0} 
                                     : c
                                 ));
                               });
                             }}
                             className="flex items-center gap-1 px-2 py-1 rounded text-xs font-bold uppercase transition-colors bg-green-500/20 text-green-400 hover:bg-green-500/30"
                           >
                             <CheckCircle size={12} />
                             Mark Paid
                           </button>
                         </td>
                       </tr>
                     ))}
                     {coordinators.length === 0 && (
                       <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">No coordinators yet</td></tr>
                     )}
                   </tbody>
                 </table>
               </div>
             </div>
           ) : activeTab === 'users' ? (
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-900 border-b border-gray-800">
                  <th className="px-6 py-4 text-sm font-semibold text-gray-400">User</th>
                  <th className="px-6 py-4 text-sm font-semibold text-gray-400">Role</th>
                  <th className="px-6 py-4 text-sm font-semibold text-gray-400">Status</th>
                  <th className="px-6 py-4 text-sm font-semibold text-gray-400">Resumes</th>
                  <th className="px-6 py-4 text-sm font-semibold text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {filteredUsers.map((user) => (
                  <tr key={user.uid} className="hover:bg-gray-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <img src={user.photoURL} alt="" className="w-8 h-8 rounded-full" />
                        <div>
                          <p className="font-medium">{user.displayName}</p>
                          <p className="text-xs text-gray-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${user.role === 'admin' ? 'bg-purple-500/20 text-purple-400' : 'bg-gray-800 text-gray-400'}`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button 
                        onClick={() => togglePremium(user.uid, user.isPremium)}
                        className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-bold uppercase transition-colors ${user.isPremium ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                      >
                        {user.isPremium ? <CheckCircle size={12} /> : <XCircle size={12} />}
                        {user.isPremium ? 'Premium' : 'Free'}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-gray-400">{user.resumesCreated}</td>
                    <td className="px-6 py-4">
                      <button 
                        onClick={() => deleteUser(user.uid)}
                        className="p-2 text-gray-500 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-900 border-b border-gray-800">
                  <th className="px-6 py-4 text-sm font-semibold text-gray-400">Resume</th>
                  <th className="px-6 py-4 text-sm font-semibold text-gray-400">User ID</th>
                  <th className="px-6 py-4 text-sm font-semibold text-gray-400">Template</th>
                  <th className="px-6 py-4 text-sm font-semibold text-gray-400">ATS Score</th>
                  <th className="px-6 py-4 text-sm font-semibold text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {filteredResumes.map((resume) => (
                  <tr key={resume.id} className="hover:bg-gray-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium">{resume.data.name}</p>
                        <p className="text-xs text-gray-500">{resume.data.title}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-500 font-mono">{resume.userId}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-gray-800 rounded text-xs text-gray-400 uppercase">
                        {resume.templateId}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-12 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-blue-500" 
                            style={{ width: `${resume.analysis?.atsScore || 0}%` }}
                          />
                        </div>
                        <span className="text-sm font-bold">{resume.analysis?.atsScore || 0}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button 
                        onClick={() => deleteResume(resume.id)}
                        className="p-2 text-gray-500 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
