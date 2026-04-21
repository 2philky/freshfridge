import React, { useState } from 'react';
import { store, familyOps } from '@/api/store';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, UserPlus, Trash2, Crown, Users, Copy, Share2,
  Pencil, Check, X, LogOut, Plus, Link2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import BottomNav from '@/components/home/BottomNav';
import { toast } from 'sonner';
import { useLanguage } from '@/components/LanguageProvider';
import { useAuth } from '@/components/AuthProvider';

function getInitials(name) {
  return (name || '?')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

const colors = [
  'bg-blue-500', 'bg-green-500', 'bg-purple-500',
  'bg-orange-500', 'bg-pink-500', 'bg-cyan-500',
];

// --- No-family state: create or join ---
function NoFamilyView({ onCreate, onJoin }) {
  const { t } = useLanguage();
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [familyName, setFamilyName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    if (!familyName.trim()) return;
    setLoading(true);
    try {
      await onCreate(familyName.trim());
      setCreateOpen(false);
      setFamilyName('');
    } catch {
      toast.error('Failed to create family');
    }
    setLoading(false);
  }

  async function handleJoin() {
    if (!inviteCode.trim()) return;
    setLoading(true);
    try {
      await onJoin(inviteCode.trim());
      setJoinOpen(false);
      setInviteCode('');
    } catch (err) {
      toast.error(err.message || 'Failed to join family');
    }
    setLoading(false);
  }

  return (
    <div className="pt-8 pb-8">
      <div className="text-center mb-8">
        <div className="w-20 h-20 bg-violet-50 dark:bg-violet-500/10 rounded-3xl flex items-center justify-center mx-auto mb-4">
          <Users className="w-10 h-10 text-violet-600 dark:text-violet-400" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
          Start a Family
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm max-w-[260px] mx-auto">
          Create a family to share your fridge with others, or join one with an invite code
        </p>
      </div>

      <div className="space-y-3">
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <button className="w-full bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200/60 dark:border-slate-700 text-left hover:shadow-md active:scale-[0.98] transition-all">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                  <Plus className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">Create Family</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Start a new family and invite others
                  </p>
                </div>
              </div>
            </button>
          </DialogTrigger>
          <DialogContent className="rounded-2xl">
            <DialogHeader>
              <DialogTitle>Create Family</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <Input
                placeholder="Family name (e.g. The Smiths)"
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                className="h-12 rounded-xl"
                autoFocus
              />
              <Button
                onClick={handleCreate}
                disabled={!familyName.trim() || loading}
                className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700"
              >
                {loading ? 'Creating...' : 'Create Family'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
          <DialogTrigger asChild>
            <button className="w-full bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200/60 dark:border-slate-700 text-left hover:shadow-md active:scale-[0.98] transition-all">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-green-50 dark:bg-green-500/10 flex items-center justify-center flex-shrink-0">
                  <Link2 className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">Join Family</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Enter an invite code to join
                  </p>
                </div>
              </div>
            </button>
          </DialogTrigger>
          <DialogContent className="rounded-2xl">
            <DialogHeader>
              <DialogTitle>Join Family</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <Input
                placeholder="Invite code (e.g. ABC123)"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                className="h-12 rounded-xl text-center tracking-widest font-mono text-lg"
                maxLength={6}
                autoFocus
              />
              <Button
                onClick={handleJoin}
                disabled={inviteCode.length < 6 || loading}
                className="w-full h-12 rounded-xl bg-green-600 hover:bg-green-700"
              >
                {loading ? 'Joining...' : 'Join Family'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

// --- Family view with members ---
function FamilyView({ family, currentUserId, onRefresh }) {
  const { t } = useLanguage();
  const { refreshUserDoc } = useAuth();
  const [editingName, setEditingName] = useState(false);
  const [nameValue, setNameValue] = useState(family.name);
  const [leaveOpen, setLeaveOpen] = useState(false);

  const members = family.members
    ? Object.entries(family.members).map(([uid, m]) => ({ uid, ...m }))
    : [];
  const currentMember = members.find((m) => m.uid === currentUserId);
  const isAdmin = currentMember?.role === 'admin';

  async function saveName() {
    if (!nameValue.trim() || nameValue.trim() === family.name) {
      setEditingName(false);
      return;
    }
    try {
      await familyOps.updateName(nameValue.trim());
      toast.success('Family name updated');
      onRefresh();
    } catch {
      toast.error('Failed to update name');
    }
    setEditingName(false);
  }

  async function handleShare() {
    const shareData = {
      title: `Join ${family.name} on FreshFridge`,
      text: `Join my family "${family.name}" on FreshFridge! Use code: ${family.inviteCode}`,
      url: `${window.location.origin}/join/${family.inviteCode}`,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        if (err.name !== 'AbortError') copyCode();
      }
    } else {
      copyCode();
    }
  }

  function copyCode() {
    navigator.clipboard.writeText(family.inviteCode);
    toast.success('Invite code copied!');
  }

  async function handleLeave() {
    try {
      await familyOps.leave();
      await refreshUserDoc();
      toast.success('Left family');
      setLeaveOpen(false);
    } catch {
      toast.error('Failed to leave');
    }
  }

  async function handleRemoveMember(uid) {
    try {
      await familyOps.removeMember(uid);
      toast.success('Member removed');
      onRefresh();
    } catch {
      toast.error('Failed to remove member');
    }
  }

  return (
    <div>
      {/* Family name - editable */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-200/60 dark:border-slate-700 mb-4">
        <div className="flex items-center justify-between">
          {editingName ? (
            <div className="flex items-center gap-2 flex-1">
              <Input
                value={nameValue}
                onChange={(e) => setNameValue(e.target.value)}
                className="h-10 rounded-xl font-semibold text-lg"
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && saveName()}
              />
              <Button size="icon" variant="ghost" className="rounded-xl text-green-600" onClick={saveName}>
                <Check className="w-4 h-4" />
              </Button>
              <Button size="icon" variant="ghost" className="rounded-xl text-slate-400" onClick={() => { setEditingName(false); setNameValue(family.name); }}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{family.name}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {members.length} member{members.length !== 1 ? 's' : ''}
                </p>
              </div>
              {isAdmin && (
                <Button size="icon" variant="ghost" className="rounded-xl text-slate-400" onClick={() => setEditingName(true)}>
                  <Pencil className="w-4 h-4" />
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Invite code & share */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-200/60 dark:border-slate-700 mb-4">
        <p className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">
          Invite Code
        </p>
        <div className="flex items-center gap-3">
          <div className="flex-1 bg-slate-50 dark:bg-slate-700/50 rounded-xl px-4 py-3 text-center">
            <span className="text-2xl font-bold tracking-[0.3em] text-slate-900 dark:text-white font-mono">
              {family.inviteCode}
            </span>
          </div>
          <Button size="icon" variant="outline" className="h-12 w-12 rounded-xl" onClick={copyCode}>
            <Copy className="w-4 h-4" />
          </Button>
        </div>
        <Button onClick={handleShare} className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-700 mt-3">
          <Share2 className="w-4 h-4 mr-2" />
          Share Invite
        </Button>
      </div>

      {/* Members list */}
      <div className="mb-4">
        <p className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3 px-1">
          Members
        </p>
        <div className="space-y-2">
          {members.map((member, index) => (
            <div
              key={member.uid}
              className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-slate-200/60 dark:border-slate-700"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="h-11 w-11">
                    <AvatarFallback className={`${colors[index % colors.length]} text-white font-semibold text-sm`}>
                      {getInitials(member.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-slate-900 dark:text-white text-[0.95rem]">
                        {member.name}
                        {member.uid === currentUserId && (
                          <span className="text-slate-400 font-normal text-sm ml-1">(you)</span>
                        )}
                      </h3>
                      {member.role === 'admin' && (
                        <Badge className="rounded-lg px-2 py-0 text-[10px] bg-amber-100 text-amber-700 border-0">
                          Admin
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                {isAdmin && member.uid !== currentUserId && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl"
                    onClick={() => handleRemoveMember(member.uid)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Leave family */}
      <Dialog open={leaveOpen} onOpenChange={setLeaveOpen}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            className="w-full h-12 rounded-2xl border-red-200 dark:border-red-500/30 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 font-medium"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Leave Family
          </Button>
        </DialogTrigger>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Leave {family.name}?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-500 dark:text-slate-400 pt-2">
            You'll lose access to the shared fridge. {isAdmin && members.length > 1 ? 'Another member will become admin.' : ''}
            {members.length === 1 ? 'This will delete the family since you are the only member.' : ''}
          </p>
          <div className="flex gap-3 pt-4">
            <Button variant="outline" className="flex-1 h-11 rounded-xl" onClick={() => setLeaveOpen(false)}>
              Cancel
            </Button>
            <Button className="flex-1 h-11 rounded-xl bg-red-600 hover:bg-red-700" onClick={handleLeave}>
              Leave
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// --- Fallback for non-Firebase mode ---
function LocalFamilyView() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [newMember, setNewMember] = useState({ name: '', email: '' });

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['familyMembers'],
    queryFn: () => store.entities.FamilyMember.list(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => store.entities.FamilyMember.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['familyMembers']);
      setIsOpen(false);
      setNewMember({ name: '', email: '' });
      toast.success(t('add_member') + '!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => store.entities.FamilyMember.delete(id),
    onSuccess: () => queryClient.invalidateQueries(['familyMembers']),
  });

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div />
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button size="icon" className="rounded-xl bg-blue-600 hover:bg-blue-700">
              <UserPlus className="w-5 h-5" />
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-2xl">
            <DialogHeader>
              <DialogTitle>{t('add_member')}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <Input placeholder={t('member_name')} value={newMember.name} onChange={(e) => setNewMember({ ...newMember, name: e.target.value })} className="h-12 rounded-xl" />
              <Input placeholder={`${t('email_label')} (optional)`} type="email" value={newMember.email} onChange={(e) => setNewMember({ ...newMember, email: e.target.value })} className="h-12 rounded-xl" />
              <Button onClick={() => createMutation.mutate(newMember)} disabled={!newMember.name || createMutation.isPending} className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700">
                {createMutation.isPending ? t('adding') : t('add_member')}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl p-4 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gray-200 rounded-full" />
                <div className="h-5 bg-gray-200 rounded w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : members.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <UserPlus className="w-8 h-8 text-blue-500" />
          </div>
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">{t('no_family')}</h3>
          <p className="text-gray-500 dark:text-gray-400 text-sm">{t('add_members')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {members.map((member, index) => (
            <div key={member.id} className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback className={`${colors[index % colors.length]} text-white font-semibold`}>
                      {getInitials(member.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-gray-900 dark:text-gray-100">{member.name}</h3>
                      {member.role === 'admin' && <Crown className="w-4 h-4 text-amber-500" />}
                    </div>
                    {member.email && <p className="text-sm text-gray-500 dark:text-gray-400">{member.email}</p>}
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="text-gray-400 hover:text-red-500 hover:bg-red-50" onClick={() => deleteMutation.mutate(member.id)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-500/10 rounded-2xl">
        <p className="text-sm text-blue-700 dark:text-blue-300 text-center">
          Sign in with Google or email for real-time family sharing, invite codes, and shared fridge access
        </p>
      </div>
    </>
  );
}

// --- Main page ---
export default function Family() {
  const { t } = useLanguage();
  const { user, userDoc, isAuthenticated, hasFirebase, refreshUserDoc } = useAuth();
  const queryClient = useQueryClient();

  const hasFamilyId = userDoc?.familyId;

  const { data: family, isLoading, refetch } = useQuery({
    queryKey: ['family', hasFamilyId],
    queryFn: () => familyOps.get(),
    enabled: isAuthenticated && !!hasFamilyId,
  });

  async function handleCreate(name) {
    const created = await familyOps.create(name);
    // Migrate local items to the new family
    await familyOps.migrateLocalItems();
    await refreshUserDoc();
    queryClient.invalidateQueries(['family']);
    queryClient.invalidateQueries(['fridgeItems']);
    toast.success(`Created "${name}"!`);
  }

  async function handleJoin(code) {
    const found = await familyOps.findByCode(code);
    if (!found) throw new Error('Invalid invite code');
    await familyOps.join(found.id);
    await refreshUserDoc();
    queryClient.invalidateQueries(['family']);
    queryClient.invalidateQueries(['fridgeItems']);
    toast.success(`Joined ${found.name}!`);
  }

  function handleRefresh() {
    refetch();
    queryClient.invalidateQueries(['familyMembers']);
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="max-w-md mx-auto px-5 pt-6 pb-28">
        <div className="flex items-center gap-4 mb-6">
          <Link to={createPageUrl('Home')}>
            <Button variant="ghost" size="icon" className="rounded-xl">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">{t('family')}</h1>
        </div>

        {!hasFirebase || !isAuthenticated ? (
          <LocalFamilyView />
        ) : isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white dark:bg-slate-800 rounded-2xl p-5 animate-pulse shadow-sm">
                <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-1/2 mb-2" />
                <div className="h-4 bg-slate-100 dark:bg-slate-700/50 rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : family ? (
          <FamilyView
            family={family}
            currentUserId={user.uid}
            onRefresh={handleRefresh}
          />
        ) : (
          <NoFamilyView onCreate={handleCreate} onJoin={handleJoin} />
        )}
      </div>
      <BottomNav />
    </div>
  );
}
