import React from 'react';
import { ArrowLeft, LogOut, Mail, User, Camera } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import BottomNav from '@/components/home/BottomNav';
import { useAuth } from '@/components/AuthProvider';
import { toast } from 'sonner';

function getInitials(name) {
  if (!name) return 'U';
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export default function Account() {
  const { user, userDoc, isAuthenticated, hasFirebase, signOut } = useAuth();
  const navigate = useNavigate();

  const displayName = user?.displayName || userDoc?.displayName || 'User';
  const email = user?.email || userDoc?.email || '';
  const photoURL = user?.photoURL || null;
  const isGoogleLinked = user?.providerData?.some((p) => p.providerId === 'google.com');
  async function handleSignOut() {
    await signOut();
    navigate('/login');
    toast.success('Signed out');
  }

  if (!hasFirebase || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
        <div className="mx-auto max-w-md px-5 pb-28 pt-6">
          <div className="mb-8 flex items-center gap-4">
            <Link to={createPageUrl('Home')}>
              <Button variant="ghost" size="icon" className="rounded-xl">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Account</h1>
          </div>

          <div className="text-center py-12">
            <div className="w-20 h-20 bg-blue-50 dark:bg-blue-500/10 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <User className="w-10 h-10 text-blue-600 dark:text-blue-400" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Sign in for more</h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 max-w-[240px] mx-auto">
              Sign in to sync your fridge across devices and share with family
            </p>
            <Link to="/login">
              <Button className="rounded-xl bg-blue-600 hover:bg-blue-700 h-12 px-8">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="mx-auto max-w-md px-5 pb-28 pt-6">
        <div className="mb-8 flex items-center gap-4">
          <Link to={createPageUrl('Home')}>
            <Button variant="ghost" size="icon" className="rounded-xl">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Account</h1>
        </div>

        {/* Profile card */}
        <div className="mb-6 rounded-2xl border border-slate-200/60 bg-white p-8 text-center shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <div className="relative mx-auto mb-5 h-28 w-28">
            <Avatar className="h-28 w-28">
              {photoURL ? (
                <img src={photoURL} alt={displayName} className="h-28 w-28 rounded-full object-cover" />
              ) : (
                <AvatarFallback className="bg-blue-600 text-4xl font-bold text-white">
                  {getInitials(displayName)}
                </AvatarFallback>
              )}
            </Avatar>
          </div>
          <h2 className="mb-1 text-2xl font-bold text-slate-900 dark:text-slate-100">{displayName}</h2>
          <p className="text-[1.05rem] text-slate-500 dark:text-slate-400">{email}</p>
          {isGoogleLinked && (
            <Badge className="mt-3 rounded-lg px-3 py-1 text-xs bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400 border-0">
              <svg className="w-3.5 h-3.5 mr-1.5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              Google connected
            </Badge>
          )}
        </div>

        {/* Account details */}
        <div className="mb-6 overflow-hidden rounded-2xl border border-slate-200/60 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-4 px-5 py-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-500/10 text-blue-500">
              <User className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm text-slate-400">Full Name</div>
              <div className="text-[1.05rem] font-semibold text-slate-800 dark:text-slate-100">{displayName}</div>
            </div>
          </div>
          <Separator />
          <div className="flex items-center gap-4 px-5 py-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-500/10 text-blue-500">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm text-slate-400">Email</div>
              <div className="text-[1.05rem] font-semibold text-slate-800 dark:text-slate-100">{email}</div>
            </div>
          </div>
        </div>

        <Button
          variant="outline"
          className="h-14 w-full rounded-2xl border-red-200 text-base font-semibold text-red-500 hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10"
          onClick={handleSignOut}
        >
          <LogOut className="mr-3 h-5 w-5" />
          Sign Out
        </Button>
      </div>
      <BottomNav />
    </div>
  );
}
