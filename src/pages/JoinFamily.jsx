import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { familyOps } from '@/api/store';
import { Users, Loader2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function JoinFamily() {
  const { code } = useParams();
  const { user, isAuthenticated, refreshUserDoc } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading'); // 'loading' | 'found' | 'error'
  const [family, setFamily] = useState(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!code) {
      setStatus('error');
      return;
    }

    async function lookup() {
      try {
        const found = await familyOps.findByCode(code.toUpperCase());
        if (found) {
          setFamily(found);
          setStatus('found');
        } else {
          setStatus('error');
        }
      } catch {
        setStatus('error');
      }
    }

    if (isAuthenticated) {
      lookup();
    }
  }, [code, isAuthenticated]);

  async function handleJoin() {
    if (!family) return;
    setJoining(true);
    try {
      await familyOps.join(family.id);
      await refreshUserDoc();
      toast.success(`Joined ${family.name}!`);
      navigate('/family');
    } catch (err) {
      toast.error('Failed to join family');
    } finally {
      setJoining(false);
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center px-5">
        <div className="text-center">
          <div className="w-16 h-16 bg-violet-50 dark:bg-violet-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-violet-600 dark:text-violet-400" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Sign in to join</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">You need to sign in before joining a family</p>
          <Button onClick={() => navigate('/login')} className="rounded-xl bg-blue-600 hover:bg-blue-700">
            Go to Sign In
          </Button>
        </div>
      </div>
    );
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center px-5">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-50 dark:bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <XCircle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Invalid invite</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">This invite code is invalid or expired</p>
          <Button onClick={() => navigate('/')} variant="outline" className="rounded-xl">
            Go Home
          </Button>
        </div>
      </div>
    );
  }

  const memberCount = family.members ? Object.keys(family.members).length : 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-sm border border-slate-200/60 dark:border-slate-700 text-center">
          <div className="w-16 h-16 bg-violet-50 dark:bg-violet-500/10 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <Users className="w-8 h-8 text-violet-600 dark:text-violet-400" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
            Join {family.name}?
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
            {memberCount} member{memberCount !== 1 ? 's' : ''} in this family
          </p>

          <Button
            onClick={handleJoin}
            disabled={joining}
            className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 font-medium text-[0.95rem] mb-3"
          >
            {joining ? 'Joining...' : 'Join Family'}
          </Button>
          <Button
            onClick={() => navigate('/')}
            variant="ghost"
            className="w-full h-12 rounded-xl text-slate-500"
          >
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
