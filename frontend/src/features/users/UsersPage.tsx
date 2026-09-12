import { useState, useEffect, useMemo, type FC } from 'react';
import {
  UserCheck,
  Plus,
  Search,
  X,
  Edit2,
  Power,
  ShieldCheck,
  GraduationCap,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DataTable, type ColumnDef } from '../../components/data/DataTable';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useUsers, useToggleUserStatus } from './useUsers';
import { UserFormModal } from './UserFormModal';
import { AppError } from '../../api/errors';
import type { UserDetails, UserRole } from '../../types';

type RoleFilterTab = 'ALL' | 'INSTRUCTOR' | 'STUDENT' | 'STAFF';

export const UsersPage: FC = () => {
  const { user: currentUser } = useAuth();
  const canManage = currentUser?.role === 'ADMIN' || currentUser?.role === 'REGISTRAR';

  // 1. Filter States
  const [activeTab, setActiveTab] = useState<RoleFilterTab>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [page, setPage] = useState(1);
  const limit = 10;

  // 2. Modals State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserDetails | null>(null);
  const [userToToggle, setUserToToggle] = useState<UserDetails | null>(null);
  const [isToggleOpen, setIsToggleOpen] = useState(false);

  // 3. Notification Banners
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const mappedRole = useMemo<string | undefined>(() => {
    if (activeTab === 'INSTRUCTOR') return 'INSTRUCTOR';
    if (activeTab === 'STUDENT') return 'STUDENT';
    if (activeTab === 'STAFF') return 'ADMIN,REGISTRAR';
    return undefined;
  }, [activeTab]);

  const queryParams = useMemo(() => {
    const params: any = {
      page,
      limit,
      search: debouncedSearch.trim() || undefined,
    };
    if (mappedRole) {
      params.role = mappedRole;
    }
    if (statusFilter === 'ACTIVE') params.isActive = true;
    if (statusFilter === 'INACTIVE') params.isActive = false;
    return params;
  }, [page, limit, debouncedSearch, mappedRole, statusFilter]);

  const {
    data: usersResult,
    isLoading,
    isError,
    error: fetchError,
    refetch,
  } = useUsers(queryParams);

  const toggleStatusMutation = useToggleUserStatus();

  const formattedFetchError = useMemo(() => {
    if (!fetchError) return null;
    if (
      fetchError instanceof AppError &&
      fetchError.fieldErrors &&
      Object.keys(fetchError.fieldErrors).length > 0
    ) {
      const details = Object.entries(fetchError.fieldErrors)
        .map(([field, msg]) => `${field}: ${msg}`)
        .join(', ');
      return `${fetchError.message} (${details})`;
    }
    return fetchError.message || 'Failed to load user accounts.';
  }, [fetchError]);

  const usersList = usersResult?.data || [];

  const handleCreateUser = () => {
    setEditingUser(null);
    setIsFormOpen(true);
  };

  const handleEditUser = (user: UserDetails) => {
    setEditingUser(user);
    setIsFormOpen(true);
  };

  const handlePromptToggle = (user: UserDetails) => {
    setUserToToggle(user);
    setIsToggleOpen(true);
  };

  const handleConfirmToggle = async () => {
    if (!userToToggle) return;
    try {
      await toggleStatusMutation.mutateAsync(userToToggle.id);
      setSuccessMessage(
        `User ${userToToggle.firstName} ${userToToggle.lastName} successfully ${
          userToToggle.isActive ? 'deactivated' : 'activated'
        }.`,
      );
      setIsToggleOpen(false);
      setUserToToggle(null);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update account status.');
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'ADMIN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-flame/15 text-flame border border-flame/30">
            <ShieldCheck className="w-3 h-3" />
            Administrator
          </span>
        );
      case 'REGISTRAR':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/15 text-purple-300 border border-purple-500/30">
            <Briefcase className="w-3 h-3" />
            Registrar / Staff
          </span>
        );
      case 'INSTRUCTOR':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30">
            <UserCheck className="w-3 h-3" />
            Instructor
          </span>
        );
      case 'STUDENT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            <GraduationCap className="w-3 h-3" />
            Student
          </span>
        );
      default:
        return null;
    }
  };

  const columns: ColumnDef<UserDetails>[] = [
    {
      header: 'Name',
      accessorKey: 'lastName',
      cell: (user) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-maroon-dark/80 border border-maroon/60 flex items-center justify-center text-champagne font-bold text-xs uppercase shrink-0">
            {user.firstName[0]}
            {user.lastName[0]}
          </div>
          <div>
            <div className="font-semibold text-champagne">
              {user.lastName}, {user.firstName}
            </div>
            <div className="text-xs text-champagne/60">{user.email}</div>
          </div>
        </div>
      ),
    },
    {
      header: 'Role',
      accessorKey: 'role',
      cell: (user) => getRoleBadge(user.role),
    },
    {
      header: 'Account Status',
      accessorKey: 'isActive',
      cell: (user) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
            user.isActive
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              user.isActive ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
            }`}
          />
          {user.isActive ? 'Active' : 'Deactivated'}
        </span>
      ),
    },
    {
      header: 'Linked Profile',
      cell: (user) => {
        if (user.role === 'STUDENT') {
          return user.student ? (
            <span className="text-xs text-champagne/80 font-mono">
              {user.student.studentNumber}
            </span>
          ) : (
            <span className="text-xs text-champagne/40 italic">Unlinked Student</span>
          );
        }
        if (user.role === 'INSTRUCTOR') {
          const count = user._count?.offerings ?? 0;
          return (
            <span className="text-xs text-champagne/70">
              {count} teaching {count === 1 ? 'section' : 'sections'}
            </span>
          );
        }
        return <span className="text-xs text-champagne/50">Staff Account</span>;
      },
    },
    {
      header: 'Actions',
      cell: (user) => {
        const isSelf = user.id === currentUser?.id;
        const isProtectedStaff =
          currentUser?.role !== 'ADMIN' && (user.role === 'ADMIN' || user.role === 'REGISTRAR');
        const canEdit = !isProtectedStaff;
        const canToggle = !isSelf && !isProtectedStaff;

        return (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleEditUser(user)}
              disabled={!canEdit}
              className="h-8 w-8 p-0 text-champagne/70 hover:text-champagne hover:bg-maroon/40 disabled:opacity-30 disabled:cursor-not-allowed"
              title={canEdit ? 'Edit User' : 'Only administrators can edit Admin or Registrar accounts'}
            >
              <Edit2 className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handlePromptToggle(user)}
              disabled={!canToggle}
              className={`h-8 w-8 p-0 disabled:opacity-30 disabled:cursor-not-allowed ${
                user.isActive
                  ? 'text-rose-400/80 hover:text-rose-300 hover:bg-rose-950/40'
                  : 'text-emerald-400/80 hover:text-emerald-300 hover:bg-emerald-950/40'
              }`}
              title={
                isSelf
                  ? 'Cannot deactivate yourself'
                  : isProtectedStaff
                  ? 'Only administrators can modify Admin or Registrar status'
                  : user.isActive
                  ? 'Deactivate Account'
                  : 'Activate Account'
              }
            >
              <Power className="w-4 h-4" />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-maroon/60 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-champagne-light tracking-tight flex items-center gap-2.5">
            <UserCheck className="w-7 h-7 text-flame" />
            Users & Faculty Management
          </h1>
          <p className="text-sm text-champagne/70 mt-1">
            Provision instructor faculty, manage student login portals, and control user access permissions.
          </p>
        </div>

        {canManage && (
          <div className="shrink-0">
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={handleCreateUser}
              className="shadow-md shadow-maroon/40"
            >
              Create Account
            </Button>
          </div>
        )}
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-400 hover:text-emerald-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {(errorMessage || (isError && fetchError)) && (
        <div className="flex items-center justify-between p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
            <span>{errorMessage || formattedFetchError || 'Failed to load user accounts.'}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-rose-400 hover:text-rose-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-canvas-surface/40 p-3.5 rounded-xl border border-maroon/40">
        {/* Role Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-maroon-dark/60 rounded-lg border border-maroon/60 overflow-x-auto">
          {[
            { id: 'ALL', label: 'All Accounts', icon: Users },
            { id: 'INSTRUCTOR', label: 'Faculty / Instructors', icon: UserCheck },
            { id: 'STUDENT', label: 'Students', icon: GraduationCap },
            { id: 'STAFF', label: 'Staff & Admins', icon: Briefcase },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as RoleFilterTab);
                  setPage(1);
                  setErrorMessage(null);
                }}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'bg-gradient-to-r from-garnet to-flame text-white shadow'
                    : 'text-champagne/70 hover:text-champagne hover:bg-maroon/30'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search & Status Filter */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-champagne/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search name or email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-8 py-1.5 rounded-lg bg-maroon-dark/60 border border-maroon/60 text-champagne placeholder-champagne/40 text-xs focus:outline-none focus:ring-1 focus:ring-flame"
            />
            {searchInput && (
              <button
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-champagne/40 hover:text-champagne"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as any);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-lg bg-maroon-dark/60 border border-maroon/60 text-champagne text-xs focus:outline-none focus:ring-1 focus:ring-flame"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Deactivated Only</option>
          </select>
        </div>
      </div>

      {/* Main Data Table */}
      <DataTable
        columns={columns}
        data={usersList}
        isLoading={isLoading}
        emptyMessage="No user accounts match the selected criteria."
        pagination={
          usersResult?.meta
            ? {
                meta: usersResult.meta,
                onPageChange: (newPage) => setPage(newPage),
              }
            : undefined
        }
      />

      {/* User Form Modal */}
      <UserFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        user={editingUser}
        defaultRole={
          activeTab === 'INSTRUCTOR'
            ? 'INSTRUCTOR'
            : activeTab === 'STUDENT'
            ? 'STUDENT'
            : 'INSTRUCTOR'
        }
        onSuccess={(u) => {
          setSuccessMessage(
            editingUser
              ? `User "${u.firstName} ${u.lastName}" updated successfully.`
              : `Account for "${u.firstName} ${u.lastName}" (${u.role}) created successfully.`,
          );
          refetch();
        }}
      />

      {/* Confirm Deactivate / Activate Dialog */}
      <ConfirmDialog
        isOpen={isToggleOpen}
        onClose={() => setIsToggleOpen(false)}
        onConfirm={handleConfirmToggle}
        title={userToToggle?.isActive ? 'Deactivate User Account?' : 'Activate User Account?'}
        message={
          userToToggle?.isActive
            ? `Are you sure you want to deactivate the account for ${userToToggle?.firstName} ${userToToggle?.lastName}? They will be immediately blocked from logging in.`
            : `Are you sure you want to re-activate the account for ${userToToggle?.firstName} ${userToToggle?.lastName}? They will be able to log in again.`
        }
        confirmText={userToToggle?.isActive ? 'Deactivate' : 'Activate'}
        confirmVariant={userToToggle?.isActive ? 'destructive' : 'primary'}
        type={userToToggle?.isActive ? 'destructive' : 'info'}
        isLoading={toggleStatusMutation.isPending}
      />
    </div>
  );
};
