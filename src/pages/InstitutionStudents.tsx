import React, { useState, useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../firebase';
import { StudentWithUsage } from '../types/institutional';
import { Users, AlertCircle, Loader2, Trash2 } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';

export default function InstitutionStudents() {
  const [user] = useAuthState(auth);
  const [institutionId, setInstitutionId] = useState('');
  const [students, setStudents] = useState<StudentWithUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingStudentId, setDeletingStudentId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const loadInstitution = async () => {
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        const userData = userDoc.data();
        if (userData?.institutionId) {
          setInstitutionId(userData.institutionId);
          fetchStudents(userData.institutionId);
        }
      } catch (err) {
        console.error('Error loading institution:', err);
        setError('Failed to load institution data');
      } finally {
        setLoading(false);
      }
    };

    loadInstitution();
  }, [user]);

  const fetchStudents = async (id: string) => {
    try {
      const res = await fetch(`/api/institution/${id}/students`);
      const result = await res.json();
      if (result.success) setStudents(result.data.students);
    } catch (err: any) {
      setError('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    if (!institutionId) return;

    setDeletingStudentId(studentId);
    try {
      await fetch(`/api/institution/${institutionId}/students/${studentId}`, {
        method: 'DELETE'
      });
      
      // Remove from students list
      setStudents(prev => prev.filter(s => s.uid !== studentId));
    } catch (err: any) {
      setError('Failed to delete student');
      console.error('Delete student error:', err);
    } finally {
      setDeletingStudentId(null);
    }
  };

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
          <h1 className="text-3xl font-bold">Students</h1>
          <div className="text-sm text-gray-400">
            Total: {students.length} students
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <div className="bg-gray-900/50 border border-gray-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center">
            <h2 className="text-lg font-semibold">Student List</h2>
          </div>
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-900 border-b border-gray-800">
                <th className="px-6 py-3 text-sm font-semibold text-gray-400">Email</th>
                <th className="px-6 py-3 text-sm font-semibold text-gray-400">Credits Granted</th>
                <th className="px-6 py-3 text-sm font-semibold text-gray-400">Credits Used</th>
                <th className="px-6 py-3 text-sm font-semibold text-gray-400">Joined Date</th>
                <th className="px-6 py-3 text-sm font-semibold text-gray-400">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {students.map((s) => (
                <tr key={s.uid} className="hover:bg-gray-800/30">
                  <td className="px-6 py-4 text-sm">{s.email}</td>
                  <td className="px-6 py-4 text-sm">{s.creditsGranted}</td>
                  <td className="px-6 py-4 text-sm">{s.creditsUsed}</td>
                  <td className="px-6 py-4 text-sm">
                    {s.joinedAt ? new Date(s.joinedAt).toLocaleDateString() : 'Unknown'}
                  </td>
                  <td className="px-6 py-4 flex space-x-2">
                    {deletingStudentId === s.uid ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <button
                        onClick={() => handleDeleteStudent(s.uid)}
                        disabled={loading}
                        className="text-red-400 hover:text-red-200"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    No students yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}