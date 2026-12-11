import { executeCode, validateCode } from '../lib/judge0.js';
import Submission from '../models/Submission.js';
import Session from '../models/Session.js';

export async function runCode(req, res) {
  try {
    const { code, language, stdin } = req.body;
    const userId = req.user._id;

    // Validate input
    if (!code || !language) {
      return res.status(400).json({ message: 'Code and language are required' });
    }

    // Validate code
    const validation = validateCode(code, language);
    if (!validation.isValid) {
      return res.status(400).json({ 
        message: 'Code validation failed',
        errors: validation.errors 
      });
    }

    // Try Judge0 first, fall back to alternative execution
    try {
      const result = await executeCode(code, language, stdin || '');
      
      res.status(200).json({
        output: {
          stdout: result.stdout || '',
          stderr: result.stderr || '',
          compile_output: result.compile_output || '',
          time: result.time || '0',
          memory: result.memory || 0,
          status: result.status,
          exit_code: result.exit_code,
        },
        warnings: validation.warnings,
      });
    } catch (judgeError) {
      // If Judge0 fails, use alternative execution for JavaScript only
      if (language === 'javascript') {
        console.log('Judge0 unavailable, using alternative JavaScript execution');
        const alternativeResult = executeJavaScriptAlternative(code, stdin || '');
        
        res.status(200).json({
          output: {
            stdout: alternativeResult.stdout || '',
            stderr: alternativeResult.stderr || '',
            compile_output: '',
            time: alternativeResult.time || '0',
            memory: alternativeResult.memory || 0,
            status: alternativeResult.status,
            exit_code: alternativeResult.exit_code || 0,
          },
          warnings: validation.warnings,
          isAlternative: true,
        });
      } else {
        // For other languages, we must have Judge0
        throw judgeError;
      }
    }
  } catch (error) {
    console.error('Error in runCode controller:', error);
    res.status(500).json({ 
      message: error.message || 'Code execution failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}

/**
 * Alternative JavaScript execution using Node's vm module
 * Only for JavaScript when Judge0 is not available
 */
function executeJavaScriptAlternative(code, stdin) {
  const startTime = Date.now();
  
  try {
    // Capture console.log output
    let output = '';
    const mockConsole = {
      log: (...args) => {
        output += args.map(arg => 
          typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
        ).join(' ') + '\n';
      }
    };

    // Create a function from the code
    const func = new Function('console', 'stdin', code);
    
    // Execute the code with mock console
    func(mockConsole, stdin);
    
    const executionTime = ((Date.now() - startTime) / 1000).toFixed(3);
    
    return {
      stdout: output || '(no output)',
      stderr: null,
      status: { id: 3, description: 'Accepted' },
      time: executionTime,
      memory: 15000, // Approximate for Node.js
      exit_code: 0,
    };
  } catch (error) {
    const executionTime = ((Date.now() - startTime) / 1000).toFixed(3);
    
    return {
      stdout: '',
      stderr: error.message || 'Runtime error',
      status: { id: 11, description: 'Runtime Error' },
      time: executionTime,
      memory: 0,
      exit_code: 1,
    };
  }
}

export async function submitCode(req, res) {
  try {
    const { sessionId, code, language, stdin } = req.body;
    const userId = req.user._id;

    // Validate input
    if (!sessionId || !code || !language) {
      return res.status(400).json({ 
        message: 'Session ID, code, and language are required' 
      });
    }

    // Check if session exists and user is a participant
    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    const isParticipant = 
      session.host.toString() === userId.toString() || 
      session.participant?.toString() === userId.toString();

    if (!isParticipant) {
      return res.status(403).json({ message: 'You are not a participant in this session' });
    }

    // Validate code
    const validation = validateCode(code, language);
    if (!validation.isValid) {
      return res.status(400).json({ 
        message: 'Code validation failed',
        errors: validation.errors 
      });
    }

    // Execute code - will throw error if Judge0 not configured
    const result = await executeCode(code, language, stdin || '');

    // Save submission to database
    const submission = await Submission.create({
      user: userId,
      session: sessionId,
      code,
      language,
      stdin: stdin || '',
      stdout: result.stdout || '',
      stderr: result.stderr || '',
      compileOutput: result.compile_output || '',
      status: result.status,
      time: result.time || '0',
      memory: result.memory || 0,
      exitCode: result.exit_code || 0,
      judgeToken: result.token || '',
      isMock: false,
    });

    res.status(201).json({
      submission: {
        _id: submission._id,
        output: {
          stdout: result.stdout || '',
          stderr: result.stderr || '',
          compile_output: result.compile_output || '',
          time: result.time || '0',
          memory: result.memory || 0,
          status: result.status,
          exit_code: result.exit_code,
        },
        language,
        createdAt: submission.createdAt,
      },
      warnings: validation.warnings,
    });
  } catch (error) {
    console.error('Error in submitCode controller:', error);
    res.status(500).json({ 
      message: error.message || 'Code submission failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}

export async function getSubmissions(req, res) {
  try {
    const { sessionId } = req.params;
    const userId = req.user._id;

    // Check if session exists
    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Check if user is a participant
    const isParticipant = 
      session.host.toString() === userId.toString() || 
      session.participant?.toString() === userId.toString();

    if (!isParticipant) {
      return res.status(403).json({ message: 'You are not a participant in this session' });
    }

    // Get submissions for this session
    const submissions = await Submission.find({ session: sessionId })
      .populate('user', 'name email profileImage')
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({ submissions });
  } catch (error) {
    console.error('Error in getSubmissions controller:', error);
    res.status(500).json({ message: 'Failed to fetch submissions' });
  }
}

export async function getUserSubmissions(req, res) {
  try {
    const userId = req.user._id;
    const { limit = 20 } = req.query;

    const submissions = await Submission.find({ user: userId })
      .populate('session', 'problem difficulty status')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.status(200).json({ submissions });
  } catch (error) {
    console.error('Error in getUserSubmissions controller:', error);
    res.status(500).json({ message: 'Failed to fetch user submissions' });
  }
}
