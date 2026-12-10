import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { problemAPI, sessionAPI } from '../config/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { 
  ArrowLeft, 
  Code, 
  Users, 
  Trophy, 
  Clock,
  CheckCircle,
  XCircle,
  Play
} from 'lucide-react';
import { useUser } from '@clerk/clerk-react';

const ProblemDetail = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useUser();
  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchProblem();
  }, [slug]);

  const fetchProblem = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await problemAPI.getProblemBySlug(slug);
      setProblem(response.data.problem);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch problem');
    } finally {
      setLoading(false);
    }
  };

  const handleStartSession = async () => {
    if (!user) {
      navigate('/sign-in');
      return;
    }

    try {
      setCreating(true);
      const response = await sessionAPI.createSession({
        problemId: problem._id,
        problem: problem.title,
        difficulty: problem.difficulty,
        language: 'javascript',
      });
      navigate(`/session/${response.data.session._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create session');
    } finally {
      setCreating(false);
    }
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'easy': return 'text-green-600 bg-green-100 border-green-200';
      case 'medium': return 'text-yellow-600 bg-yellow-100 border-yellow-200';
      case 'hard': return 'text-red-600 bg-red-100 border-red-200';
      default: return 'text-slate-600 bg-slate-100 border-slate-200';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner text="Loading problem..." />
      </div>
    );
  }

  if (error || !problem) {
    return (
      <div className="min-h-screen py-8 px-4">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => navigate('/problems')}
            className="btn-secondary mb-6 flex items-center space-x-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Problems</span>
          </button>
          <ErrorMessage message={error || 'Problem not found'} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Back Button */}
        <button
          onClick={() => navigate('/problems')}
          className="btn-secondary flex items-center space-x-2"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Problems</span>
        </button>

        {/* Problem Header */}
        <div className="card p-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-slate-800 mb-3">
                {problem.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3">
                <span className={`px-4 py-1.5 rounded-full font-semibold text-sm border-2 ${getDifficultyColor(problem.difficulty)}`}>
                  {problem.difficulty.toUpperCase()}
                </span>
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium capitalize">
                  {problem.category.replace(/-/g, ' ')}
                </span>
              </div>
            </div>

            <button
              onClick={handleStartSession}
              disabled={creating}
              className="mt-4 md:mt-0 btn-primary flex items-center space-x-2 text-lg px-6 py-3"
            >
              <Play className="h-5 w-5" />
              <span>{creating ? 'Creating...' : 'Start Coding Session'}</span>
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-lg">
            <div className="text-center">
              <Users className="h-5 w-5 text-slate-500 mx-auto mb-1" />
              <div className="text-xl font-bold text-slate-700">
                {problem.stats?.totalSubmissions || 0}
              </div>
              <div className="text-xs text-slate-500">Submissions</div>
            </div>
            
            <div className="text-center">
              <Trophy className="h-5 w-5 text-green-500 mx-auto mb-1" />
              <div className="text-xl font-bold text-slate-700">
                {problem.stats?.acceptedSubmissions || 0}
              </div>
              <div className="text-xs text-slate-500">Accepted</div>
            </div>

            <div className="text-center">
              <CheckCircle className="h-5 w-5 text-blue-500 mx-auto mb-1" />
              <div className="text-xl font-bold text-slate-700">
                {problem.stats?.acceptanceRate || 0}%
              </div>
              <div className="text-xs text-slate-500">Acceptance Rate</div>
            </div>

            <div className="text-center">
              <Clock className="h-5 w-5 text-purple-500 mx-auto mb-1" />
              <div className="text-xl font-bold text-slate-700">
                {problem.constraints?.timeLimit || 2}s
              </div>
              <div className="text-xs text-slate-500">Time Limit</div>
            </div>
          </div>
        </div>

        {/* Problem Description */}
        <div className="card p-8">
          <h2 className="text-2xl font-bold text-slate-800 mb-4">Description</h2>
          <div className="prose max-w-none">
            <p className="text-slate-700 leading-relaxed whitespace-pre-line">
              {problem.description}
            </p>
          </div>
        </div>

        {/* Examples */}
        {problem.testCases && problem.testCases.length > 0 && (
          <div className="card p-8">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">Examples</h2>
            <div className="space-y-6">
              {problem.testCases.map((testCase, idx) => (
                <div key={idx} className="bg-slate-50 p-6 rounded-lg">
                  <div className="font-semibold text-slate-700 mb-3">
                    Example {idx + 1}:
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <div className="text-sm text-slate-600 font-medium mb-1">Input:</div>
                      <pre className="bg-slate-900 text-green-400 p-3 rounded text-sm overflow-x-auto">
                        {testCase.input}
                      </pre>
                    </div>

                    <div>
                      <div className="text-sm text-slate-600 font-medium mb-1">Output:</div>
                      <pre className="bg-slate-900 text-green-400 p-3 rounded text-sm overflow-x-auto">
                        {testCase.expectedOutput}
                      </pre>
                    </div>

                    {testCase.explanation && (
                      <div>
                        <div className="text-sm text-slate-600 font-medium mb-1">Explanation:</div>
                        <p className="text-slate-700 text-sm">{testCase.explanation}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Constraints */}
        {problem.constraints && (
          <div className="card p-8">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">Constraints</h2>
            <ul className="space-y-2">
              {problem.constraints.inputSize && (
                <li className="text-slate-700">
                  <Code className="inline h-4 w-4 mr-2 text-slate-500" />
                  Input size: {problem.constraints.inputSize}
                </li>
              )}
              {problem.constraints.timeLimit && (
                <li className="text-slate-700">
                  <Clock className="inline h-4 w-4 mr-2 text-slate-500" />
                  Time limit: {problem.constraints.timeLimit} seconds
                </li>
              )}
              {problem.constraints.memoryLimit && (
                <li className="text-slate-700">
                  <Code className="inline h-4 w-4 mr-2 text-slate-500" />
                  Memory limit: {problem.constraints.memoryLimit} MB
                </li>
              )}
            </ul>
          </div>
        )}

        {/* Tags */}
        {problem.tags && problem.tags.length > 0 && (
          <div className="card p-8">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">Tags</h2>
            <div className="flex flex-wrap gap-2">
              {problem.tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-sm font-medium"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Companies */}
        {problem.companies && problem.companies.length > 0 && (
          <div className="card p-8">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">
              Companies That Ask This Question
            </h2>
            <div className="flex flex-wrap gap-3">
              {problem.companies.map((company, idx) => (
                <span
                  key={idx}
                  className="px-4 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-semibold border border-blue-200"
                >
                  {company}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Call to Action */}
        <div className="card p-8 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200">
          <div className="text-center">
            <h3 className="text-2xl font-bold text-slate-800 mb-2">
              Ready to solve this problem?
            </h3>
            <p className="text-slate-600 mb-6">
              Start a collaborative coding session and practice with a partner
            </p>
            <button
              onClick={handleStartSession}
              disabled={creating}
              className="btn-primary text-lg px-8 py-3 inline-flex items-center space-x-2"
            >
              <Play className="h-5 w-5" />
              <span>{creating ? 'Creating Session...' : 'Start Session Now'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProblemDetail;
