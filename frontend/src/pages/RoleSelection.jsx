import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { useRole } from '../context/RoleContext';
import { UserCircle, Users, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';

const RoleSelection = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const { setRole } = useRole();
  const [selectedRole, setSelectedRole] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
  };

  const handleContinue = () => {
    if (selectedRole) {
      setIsSubmitting(true);
      setRole(selectedRole);
      setTimeout(() => {
        navigate('/dashboard');
      }, 500);
    }
  };

  const roles = [
    {
      id: 'host',
      title: 'Continue as Host',
      description: 'Create and manage interview sessions, share session links, and conduct interviews',
      icon: UserCircle,
      features: [
        'Create new sessions',
        'Share session links',
        'Manage participants',
        'Control session flow',
      ],
      gradient: 'from-blue-500 to-indigo-600',
      bgGradient: 'from-blue-500/10 to-indigo-600/10',
    },
    {
      id: 'participant',
      title: 'Continue as Participant',
      description: 'Join interview sessions using shared links and collaborate in real-time',
      icon: Users,
      features: [
        'Join active sessions',
        'Collaborate in real-time',
        'Share code and chat',
        'Practice interview skills',
      ],
      gradient: 'from-purple-500 to-pink-600',
      bgGradient: 'from-purple-500/10 to-pink-600/10',
    },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 bg-gradient-to-br from-background via-surface to-background">
      <div className="max-w-5xl w-full">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="p-3 bg-gradient-to-br from-primary to-accent rounded-xl">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold mb-3 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Welcome, {user?.firstName || 'Developer'}!
          </h1>
          <p className="text-xl text-text-secondary">
            How would you like to continue?
          </p>
        </div>

        {/* Role Cards */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {roles.map((role) => {
            const Icon = role.icon;
            const isSelected = selectedRole === role.id;

            return (
              <button
                key={role.id}
                onClick={() => handleRoleSelect(role.id)}
                className={`relative overflow-hidden rounded-2xl p-8 text-left transition-all duration-300 transform hover:scale-[1.02] ${
                  isSelected
                    ? 'ring-4 ring-primary shadow-2xl'
                    : 'hover:shadow-xl'
                } bg-surface border-2 ${
                  isSelected ? 'border-primary' : 'border-border'
                }`}
              >
                {/* Background Gradient */}
                <div className={`absolute inset-0 bg-gradient-to-br ${role.bgGradient} opacity-50`}></div>
                
                {/* Content */}
                <div className="relative z-10">
                  {/* Icon and Title */}
                  <div className="flex items-start justify-between mb-4">
                    <div className={`p-4 rounded-xl bg-gradient-to-br ${role.gradient}`}>
                      <Icon className="h-8 w-8 text-white" />
                    </div>
                    {isSelected && (
                      <div className="p-2 bg-primary rounded-full animate-scale-in">
                        <CheckCircle2 className="h-6 w-6 text-white" />
                      </div>
                    )}
                  </div>

                  {/* Title and Description */}
                  <h3 className="text-2xl font-bold mb-2 text-text-primary">
                    {role.title}
                  </h3>
                  <p className="text-text-secondary mb-6">
                    {role.description}
                  </p>

                  {/* Features */}
                  <div className="space-y-3">
                    {role.features.map((feature, index) => (
                      <div key={index} className="flex items-center gap-3">
                        <div className="flex-shrink-0 w-5 h-5 rounded-full bg-success/20 flex items-center justify-center">
                          <div className="w-2 h-2 rounded-full bg-success"></div>
                        </div>
                        <span className="text-sm text-text-secondary">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Decorative elements */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-accent/5 rounded-full blur-2xl"></div>
              </button>
            );
          })}
        </div>

        {/* Continue Button */}
        <div className="text-center">
          <button
            onClick={handleContinue}
            disabled={!selectedRole || isSubmitting}
            className={`btn btn-lg shadow-xl transition-all duration-300 ${
              selectedRole
                ? 'btn-primary hover:scale-105'
                : 'bg-surface-elevated text-text-tertiary cursor-not-allowed'
            }`}
          >
            {isSubmitting ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                <span>Loading...</span>
              </>
            ) : (
              <>
                <span>Continue to Dashboard</span>
                <ArrowRight className="h-5 w-5" />
              </>
            )}
          </button>

          {!selectedRole && (
            <p className="text-sm text-text-tertiary mt-4">
              Please select a role to continue
            </p>
          )}
        </div>

        {/* Info Note */}
        <div className="mt-8 p-4 bg-surface-elevated rounded-xl border border-border text-center">
          <p className="text-sm text-text-secondary">
            💡 You can change your role anytime from your profile settings
          </p>
        </div>
      </div>
    </div>
  );
};

export default RoleSelection;
