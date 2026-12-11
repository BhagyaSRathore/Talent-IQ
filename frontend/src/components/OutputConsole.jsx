import { useState } from 'react';
import { Terminal, X, Check, AlertCircle, Loader2, Play, Copy, CheckCheck, Clock, Cpu, ChevronDown } from 'lucide-react';

const OutputConsole = ({ output, isLoading, error, onStdinChange, stdinValue }) => {
  const [copied, setCopied] = useState(false);
  const [outputView, setOutputView] = useState('all'); // all, stdout, stderr, stats

  const handleCopyOutput = () => {
    const outputText = output?.stdout || output?.stderr || '';
    navigator.clipboard.writeText(outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getStatusIcon = () => {
    if (isLoading) {
      return <Loader2 className="h-5 w-5 animate-spin text-blue-400" />;
    }
    if (error) {
      return <AlertCircle className="h-5 w-5 text-red-400" />;
    }
    if (output) {
      return <Check className="h-5 w-5 text-green-400" />;
    }
    return <Terminal className="h-5 w-5 text-slate-400" />;
  };

  const getStatusText = () => {
    if (isLoading) return 'Running...';
    if (error) return 'Error';
    if (output) return 'Completed';
    return 'Ready';
  };

  const getStatusColor = () => {
    if (isLoading) return 'text-blue-400 bg-blue-400/10';
    if (error) return 'text-red-400 bg-red-400/10';
    if (output) return 'text-green-400 bg-green-400/10';
    return 'text-slate-400 bg-slate-400/10';
  };

  return (
    <div className="flex flex-col h-full bg-slate-950">
      {/* Enhanced Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900/80 backdrop-blur-sm border-b border-slate-800">
        <div className="flex items-center space-x-3">
          {getStatusIcon()}
          <span className={`text-sm font-bold ${getStatusColor()} px-3 py-1 rounded-lg border ${
            isLoading ? 'border-blue-400/20' : 
            error ? 'border-red-400/20' : 
            output ? 'border-green-400/20' : 
            'border-slate-700'
          }`}>
            {getStatusText()}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          {/* View Dropdown */}
          {output && !error && (
            <div className="relative">
              <select
                value={outputView}
                onChange={(e) => setOutputView(e.target.value)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-400 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 hover:border-slate-600 transition-all cursor-pointer appearance-none pr-8"
              >
                <option value="all">All Output</option>
                <option value="stdout">Output Only</option>
                <option value="stderr">Errors Only</option>
                <option value="stats">Stats Only</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            </div>
          )}

          {/* Copy Button */}
          {output && !error && (
            <button
              onClick={handleCopyOutput}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg border border-slate-700 hover:border-slate-600 transition-all"
            >
              {copied ? (
                <>
                  <CheckCheck className="h-3.5 w-3.5 text-green-400" />
                  <span className="text-green-400">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Output Area - Enhanced with better spacing and scroll */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-5 font-mono text-sm min-h-[300px] scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900 hover:scrollbar-thumb-slate-600">
        {isLoading && (
          <div className="flex flex-col items-center justify-center h-full space-y-4 text-blue-400">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-blue-500/20 rounded-full"></div>
              <div className="absolute inset-0 w-16 h-16 border-4 border-transparent border-t-blue-500 rounded-full animate-spin"></div>
            </div>
            <div className="text-center">
              <p className="text-base font-bold text-white mb-1">Executing your code...</p>
              <p className="text-xs text-slate-500">This may take a few seconds</p>
            </div>
          </div>
        )}

        {error && (
          <div className="space-y-3">
            <div className="flex items-start space-x-3 p-5 bg-red-500/10 border border-red-500/30 rounded-xl backdrop-blur-sm">
              <AlertCircle className="h-6 w-6 flex-shrink-0 mt-0.5 text-red-400" />
              <div className="flex-1">
                <p className="font-bold text-base text-red-400 mb-3">Execution Error</p>
                <pre className="text-sm text-red-300 whitespace-pre-wrap leading-relaxed font-mono">{error}</pre>
              </div>
            </div>
          </div>
        )}

        {output && !error && (
          <div className="space-y-4">
            {(outputView === 'all' || outputView === 'stdout') && output.stdout && (
              <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 rounded-xl p-5 border border-slate-700/50 shadow-lg backdrop-blur-sm">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-1.5 bg-green-500/10 rounded-lg">
                    <Terminal className="h-4 w-4 text-green-400" />
                  </div>
                  <p className="text-green-400 font-bold text-xs uppercase tracking-wider">Output</p>
                </div>
                <pre className="text-slate-100 whitespace-pre-wrap leading-relaxed text-[13px]">{output.stdout}</pre>
              </div>
            )}

            {(outputView === 'all' || outputView === 'stderr') && output.stderr && (
              <div className="bg-gradient-to-br from-yellow-500/5 to-orange-500/5 rounded-xl p-5 border border-yellow-500/30 shadow-lg backdrop-blur-sm">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-1.5 bg-yellow-500/10 rounded-lg">
                    <AlertCircle className="h-4 w-4 text-yellow-400" />
                  </div>
                  <p className="text-yellow-400 font-bold text-xs uppercase tracking-wider">Errors / Warnings</p>
                </div>
                <pre className="text-yellow-200 whitespace-pre-wrap leading-relaxed text-[13px]">{output.stderr}</pre>
              </div>
            )}

            {(outputView === 'all' || outputView === 'stderr') && output.compile_output && (
              <div className="bg-gradient-to-br from-orange-500/5 to-red-500/5 rounded-xl p-5 border border-orange-500/30 shadow-lg backdrop-blur-sm">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-1.5 bg-orange-500/10 rounded-lg">
                    <Terminal className="h-4 w-4 text-orange-400" />
                  </div>
                  <p className="text-orange-400 font-bold text-xs uppercase tracking-wider">Compilation Output</p>
                </div>
                <pre className="text-orange-200 whitespace-pre-wrap leading-relaxed text-[13px]">{output.compile_output}</pre>
              </div>
            )}

            {/* Enhanced Stats */}
            {(outputView === 'all' || outputView === 'stats') && (output.time || output.memory || output.status) && (
              <div className="flex flex-wrap items-center gap-4 pt-3 text-xs border-t border-slate-800">
                {output.status && (
                  <div className="flex items-center gap-2">
                    <div className={`p-1 rounded ${
                      output.status.id === 3 ? 'bg-green-500/10' :
                      output.status.id === 6 ? 'bg-red-500/10' :
                      output.status.id === 11 || output.status.id === 12 ? 'bg-red-500/10' :
                      'bg-yellow-500/10'
                    }`}>
                      {output.status.id === 3 ? (
                        <Check className="h-3.5 w-3.5 text-green-400" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5 text-yellow-400" />
                      )}
                    </div>
                    <span className="font-semibold">Status: <span className={`${
                      output.status.id === 3 ? 'text-green-400' :
                      output.status.id === 6 ? 'text-red-400' :
                      output.status.id === 11 || output.status.id === 12 ? 'text-red-400' :
                      'text-yellow-400'
                    }`}>{output.status.description}</span></span>
                  </div>
                )}
                {output.time && (
                  <div className="flex items-center gap-2">
                    <div className="p-1 bg-blue-500/10 rounded">
                      <Clock className="h-3.5 w-3.5 text-blue-400" />
                    </div>
                    <span className="font-semibold text-slate-400">Time: <span className="text-white">{output.time}s</span></span>
                  </div>
                )}
                {output.memory && (
                  <div className="flex items-center gap-2">
                    <div className="p-1 bg-purple-500/10 rounded">
                      <Cpu className="h-3.5 w-3.5 text-purple-400" />
                    </div>
                    <span className="font-semibold text-slate-400">Memory: <span className="text-white">{(output.memory / 1024).toFixed(2)} MB</span></span>
                  </div>
                )}
                {output.exit_code !== undefined && output.exit_code !== 0 && (
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-400">Exit Code: <span className="text-red-400">{output.exit_code}</span></span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {!isLoading && !output && !error && (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 space-y-4">
            <div className="p-6 bg-slate-800/30 rounded-2xl border border-slate-800">
              <Terminal className="h-14 w-14 opacity-40" />
            </div>
            <div className="text-center">
              <p className="font-bold text-base text-white mb-2">No output yet</p>
              <p className="text-sm text-slate-600">Click "Run Code" to execute your program</p>
            </div>
          </div>
        )}
      </div>

      {/* Enhanced Custom Input Section */}
      <div className="border-t border-slate-800 p-4 bg-slate-900/80 backdrop-blur-sm">
        <label className="block text-xs font-bold text-slate-400 mb-2.5 uppercase tracking-wider">
          Standard Input (stdin):
        </label>
        <textarea
          value={stdinValue || ''}
          onChange={(e) => onStdinChange && onStdinChange(e.target.value)}
          placeholder="Enter input for your program (e.g., numbers, text)..."
          className="w-full px-4 py-3 bg-slate-800 text-white text-sm rounded-lg border border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none resize-none font-mono transition-all placeholder:text-slate-600"
          rows={3}
        />
        <p className="text-xs text-slate-500 mt-2.5 flex items-center gap-1.5">
          <span className="inline-block w-1.5 h-1.5 bg-slate-600 rounded-full"></span>
          Provide input data separated by newlines or spaces (for programs using cin, scanf, input(), etc.)
        </p>
      </div>
    </div>
  );
};

export default OutputConsole;
