import { useUser } from '@clerk/clerk-react';
import { useRole } from '../context/RoleContext';
import { UserCircle, Mail, Calendar, Shield, RefreshCw, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Profile = () => {
  const { user } = useUser();
  const { role, clearRole, isHost, isParticipant } = useRole();
  const navigate = useNavigate();
  const [showChangeRole, setShowChangeRole] = useState(false);

  const handleChangeRole = () => {
    clearRole();
    navigate('/role-selection');
  };

  const getRoleBadge = () => {
    if (isHost) {
      return {
        label: 'Host',
        bgColor: 'bg-blue-500/10',
        textColor: 'text-blue-500',
        borderColor: 'border-blue-500/20',
      };
    }
    if (isParticipant) {
      return {
        label: 'Participant',
        bgColor: 'bg-purple-500/10',
        textColor: 'text-purple-500',
        borderColor: 'border-purple-500/20',
      };
    }
    return {
      label: 'No Role Selected',
      bgColor: 'bg-gray-500/10',
      textColor: 'text-gray-500',
      borderColor: 'border-gray-500/20',
    };
  };

  const roleBadge = getRoleBadge();

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="relative overflow-hidden">
          <div className="card-elevated p-8 bg-gradient-to-br from-primary/10 via-accent/5 to-transparent border-primary/20">
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="h-5 w-5 text-primary" />
                <span className="text-sm font-semibold text-primary uppercase tracking-wide">
                  Your Profile
                </span>
              </div>
              <h1 className="heading-2 mb-2">Account Settings</h1>
              <p className="text-body">Manage your profile information and account preferences</p>
            </div>
            
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -z-0"></div>
          </div>
        </div>

        {/* Profile Card */}
        <div className="card-elevated p-8">
          <div className="flex flex-col md:flex-row gap-8">
            {/* Avatar */}
            <div className="flex-shrink-0">
              <div className="relative">
                <img
                  src={user?.imageUrl || `https://ui-avatars.com/api/?name=${user?.firstName}+${user?.lastName}&size=200&background=random`}
                  alt={user?.fullName || 'User'}
                  className="w-32 h-32 rounded-2xl ring-4 ring-border object-cover"
                />
                <div className={`absolute -bottom-2 -right-2 px-3 py-1.5 rounded-lg border-2 ${roleBadge.bgColor} ${roleBadge.borderColor} ${roleBadge.textColor} text-xs font-bold`}>
                  {roleBadge.label}
                </div>
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 space-y-6">
              {/* Name */}
              <div>
                <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2 block">
                  Full Name
                </label>
                <div className="flex items-center gap-3">
                  <UserCircle className="h-5 w-5 text-text-tertiary" />
                  <p className="text-lg font-semibold text-text-primary">
                    {user?.fullName || `${user?.firstName} ${user?.lastName}`}
                  </p>
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2 block">
                  Email Address
                </label>
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-text-tertiary" />
                  <p className="text-lg text-text-primary">
                    {user?.primaryEmailAddress?.emailAddress || 'No email'}
                  </p>
                </div>
              </div>

              {/* Account Role */}
              <div>
                <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2 block">
                  Account Role
                </label>
                <div className="flex items-center gap-3">
                  <Shield className="h-5 w-5 text-text-tertiary" />
                  <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border-2 ${roleBadge.bgColor} ${roleBadge.borderColor} ${roleBadge.textColor} font-semibold`}>
                    {roleBadge.label}
                  </span>
                </div>
                {role && (
                  <p className="text-sm text-text-secondary mt-2 ml-8">
                    {isHost && 'You can create sessions and share session links with participants'}
                    {isParticipant && 'You can join sessions using links shared by hosts'}
                  </p>
                )}
              </div>

              {/* Member Since */}
              <div>
                <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2 block">
                  Member Since
                </label>
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-text-tertiary" />
                  <p className="text-lg text-text-primary">
                    {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    }) : 'Unknown'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="card p-6">
          <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Account Actions
          </h3>
          <div className="space-y-3">
            <button
              onClick={() => setShowChangeRole(true)}
              className="w-full md:w-auto btn btn-secondary"
            >
              <RefreshCw className="h-4 w-4" />
              Change Role
            </button>
          </div>
        </div>

        {/* Role Info Card */}
        {role && (
          <div className="card p-6 bg-gradient-to-br from-blue-500/5 to-purple-500/5">
            <h3 className="font-semibold text-text-primary mb-3 flex items-center gap-2">
              <span className="text-2xl">ℹ️</span>
              Your Current Role
            </h3>
            {isHost && (
              <div className="space-y-2 text-sm text-text-secondary">
                <p>As a <strong className="text-blue-500">Host</strong>, you can:</p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Create new interview sessions</li>
                  <li>Share session links with participants</li>
                  <li>Access the "Copy Session Link" button</li>
                  <li>Manage and end sessions</li>
                </ul>
              </div>
            )}
            {isParticipant && (
              <div className="space-y-2 text-sm text-text-secondary">
                <p>As a <strong className="text-purple-500">Participant</strong>, you can:</p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Join sessions using shared links</li>
                  <li>Collaborate in real-time with hosts</li>
                  <li>Access code editor, chat, and video features</li>
                  <li>Leave sessions at any time</li>
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Change Role Confirmation Modal */}
      {showChangeRole && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="card-elevated max-w-md w-full p-6">
            <h3 className="text-xl font-bold mb-3 text-text-primary">Change Your Role?</h3>
            <p className="text-text-secondary mb-6">
              You're about to change your account role. This will redirect you to the role selection page.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowChangeRole(false)}
                className="flex-1 btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleChangeRole}
                className="flex-1 btn btn-primary"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
