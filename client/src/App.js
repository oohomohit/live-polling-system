import React, { useState, useEffect } from 'react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import io from 'socket.io-client';
import './App.css';

// Redux Store Setup
const initialState = {
  user: null,
  currentPoll: null,
  students: [],
  pollResults: null,
  timer: null,
  pollHistory: []
};

const pollSlice = {
  name: 'poll',
  initialState,
  reducers: {
    setUser: (state, action) => {
      state.user = action.payload;
    },
    setCurrentPoll: (state, action) => {
      state.currentPoll = action.payload;
    },
    setStudents: (state, action) => {
      state.students = action.payload;
    },
    setPollResults: (state, action) => {
      state.pollResults = action.payload;
    },
    setTimer: (state, action) => {
      state.timer = action.payload;
    },
    setPollHistory: (state, action) => {
      state.pollHistory = action.payload;
    }
  }
};

const store = configureStore({
  reducer: {
    poll: (state = initialState, action) => {
      switch (action.type) {
        case 'poll/setUser':
          return { ...state, user: action.payload };
        case 'poll/setCurrentPoll':
          return { ...state, currentPoll: action.payload };
        case 'poll/setStudents':
          return { ...state, students: action.payload };
        case 'poll/setPollResults':
          return { ...state, pollResults: action.payload };
        case 'poll/setTimer':
          return { ...state, timer: action.payload };
        case 'poll/setPollHistory':
          return { ...state, pollHistory: action.payload };
        default:
          return state;
      }
    }
  }
});

// Socket instance
let socket;

// Main App Component
function App() {
  return (
    <Provider store={store}>
      <div className="app">
        <MainContent />
      </div>
    </Provider>
  );
}

function MainContent() {
  const [user, setUser] = useState(null);
  const [currentPoll, setCurrentPoll] = useState(null);
  const [students, setStudents] = useState([]);
  const [pollResults, setPollResults] = useState(null);
  const [timer, setTimer] = useState(null);
  const [pollHistory, setPollHistory] = useState([]);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    // Initialize socket connection
    socket = io(process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5000');

    // Socket event listeners
    socket.on('current_poll', (poll) => {
      setCurrentPoll(poll);
      if (poll) {
        setShowResults(false);
      }
    });

    socket.on('new_poll', (poll) => {
      setCurrentPoll(poll);
      setHasAnswered(false);
      setPollResults(null);
      setShowResults(false);
      setError('');
    });

    socket.on('students_update', (studentsList) => {
      setStudents(studentsList);
    });

    socket.on('poll_results', (results) => {
      setPollResults(results);
      setShowResults(true);
    });

    socket.on('poll_ended', (results) => {
      setPollResults(results);
      setShowResults(true);
    });

    socket.on('poll_timer', (timerData) => {
      setTimer(timerData);
      
      // Start countdown
      const startTime = timerData.startTime;
      const duration = timerData.timeLimit * 1000;
      
      const interval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, duration - elapsed);
        
        if (remaining <= 0) {
          clearInterval(interval);
          setTimer(null);
        } else {
          setTimer({...timerData, remaining: Math.ceil(remaining / 1000)});
        }
      }, 1000);
    });

    socket.on('answer_submitted', () => {
      setHasAnswered(true);
      setError('');
    });

    socket.on('answer_status', (answered) => {
      setHasAnswered(answered);
    });

    socket.on('removed_by_teacher', () => {
      setError('You have been removed from the poll by the teacher.');
      setUser(null);
    });

    socket.on('error', (errorMsg) => {
      setError(errorMsg);
    });

    return () => {
      if (socket) socket.disconnect();
    };
  }, []);

  // User Selection Component
  if (!user) {
    return <UserSelection setUser={setUser} />;
  }

  // Teacher Interface
  if (user.type === 'teacher') {
    return (
      <TeacherInterface
        currentPoll={currentPoll}
        students={students}
        pollResults={pollResults}
        showResults={showResults}
        pollHistory={pollHistory}
        setPollHistory={setPollHistory}
        showChat={showChat}
        setShowChat={setShowChat}
        chatMessages={chatMessages}
        setChatMessages={setChatMessages}
        error={error}
        setError={setError}
      />
    );
  }

  // Student Interface
  return (
    <StudentInterface
      user={user}
      currentPoll={currentPoll}
      pollResults={pollResults}
      hasAnswered={hasAnswered}
      showResults={showResults}
      timer={timer}
      showChat={showChat}
      setShowChat={setShowChat}
      chatMessages={chatMessages}
      setChatMessages={setChatMessages}
      error={error}
    />
  );
}

// User Selection Component
function UserSelection({ setUser }) {
  const [studentName, setStudentName] = useState('');
  const [showStudentForm, setShowStudentForm] = useState(false);

  const handleTeacherLogin = () => {
    const teacherUser = { type: 'teacher', name: 'Teacher' };
    setUser(teacherUser);
    socket.emit('join_as_teacher');
  };

  const handleStudentLogin = () => {
    if (!studentName.trim()) {
      alert('Please enter your name');
      return;
    }
    
    const studentId = `student_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const studentUser = { type: 'student', name: studentName, id: studentId };
    
    setUser(studentUser);
    socket.emit('join_as_student', { name: studentName, studentId });
  };

  return (
    <div className="user-selection">
      <div className="container">
        <h1>Live Polling System</h1>
        <div className="role-buttons">
          <button className="role-btn teacher-btn" onClick={handleTeacherLogin}>
            <div className="role-icon">👨‍🏫</div>
            <h3>I'm a Teacher</h3>
            <p>Create and manage polls</p>
          </button>
          
          <button className="role-btn student-btn" onClick={() => setShowStudentForm(true)}>
            <div className="role-icon">👨‍🎓</div>
            <h3>I'm a Student</h3>
            <p>Join and answer polls</p>
          </button>
        </div>
        
        {showStudentForm && (
          <div className="student-form">
            <input
              type="text"
              placeholder="Enter your name"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleStudentLogin()}
            />
            <button onClick={handleStudentLogin}>Join as Student</button>
          </div>
        )}
      </div>
    </div>
  );
}

// Teacher Interface Component
function TeacherInterface({ 
  currentPoll, 
  students, 
  pollResults, 
  showResults, 
  pollHistory, 
  setPollHistory,
  showChat,
  setShowChat,
  chatMessages,
  setChatMessages,
  error,
  setError 
}) {
  const [showCreatePoll, setShowCreatePoll] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const canCreateNewPoll = !currentPoll || students.every(s => s.hasAnswered);

  const handleRemoveStudent = (studentId) => {
    socket.emit('remove_student', studentId);
  };

  const loadPollHistory = async () => {
    try {
      const response = await fetch('/api/poll-history');
      const history = await response.json();
      setPollHistory(history);
      setShowHistory(true);
    } catch (err) {
      setError('Failed to load poll history');
    }
  };

  return (
    <div className="teacher-interface">
      <header className="header">
        <h1>Teacher Dashboard</h1>
        <div className="header-actions">
          <button onClick={loadPollHistory} className="history-btn">
            Poll History ({pollHistory.length})
          </button>
          <button onClick={() => setShowChat(!showChat)} className="chat-btn">
            Chat {showChat ? '✕' : '💬'}
          </button>
        </div>
      </header>

      {error && <div className="error-message">{error}</div>}

      <div className="main-content">
        <div className="left-panel">
          {/* Current Poll Section */}
          <div className="poll-section">
            <div className="section-header">
              <h2>Current Poll</h2>
              {canCreateNewPoll && (
                <button 
                  onClick={() => setShowCreatePoll(true)} 
                  className="create-poll-btn"
                >
                  + Create New Poll
                </button>
              )}
            </div>

            {currentPoll ? (
              <div className="current-poll">
                <h3>{currentPoll.question}</h3>
                <div className="options">
                  {currentPoll.options.map((option, index) => (
                    <div key={index} className="option">
                      {String.fromCharCode(65 + index)}. {option}
                    </div>
                  ))}
                </div>
                {!canCreateNewPoll && (
                  <p className="waiting-message">
                    Waiting for all students to answer...
                  </p>
                )}
              </div>
            ) : (
              <div className="no-poll">
                <p>No active poll. Create one to get started!</p>
              </div>
            )}
          </div>

          {/* Results Section */}
          {showResults && pollResults && (
            <div className="results-section">
              <h2>Poll Results</h2>
              <ResultsChart results={pollResults} />
            </div>
          )}
        </div>

        <div className="right-panel">
          {/* Students Section */}
          <div className="students-section">
            <h2>Students ({students.length})</h2>
            <div className="students-list">
              {students.map((student, index) => (
                <div key={index} className="student-item">
                  <div className="student-info">
                    <span className="student-name">{student.name}</span>
                    <span className={`status ${student.hasAnswered ? 'answered' : 'waiting'}`}>
                      {student.hasAnswered ? '✓ Answered' : '⏳ Waiting'}
                    </span>
                  </div>
                  <button 
                    onClick={() => handleRemoveStudent(index)}
                    className="remove-btn"
                    title="Remove student"
                  >
                    ×
                  </button>
                </div>
              ))}
              {students.length === 0 && (
                <p className="no-students">No students joined yet</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showCreatePoll && (
        <CreatePollModal 
          onClose={() => setShowCreatePoll(false)}
          setError={setError}
        />
      )}

      {showHistory && (
        <PollHistoryModal
          history={pollHistory}
          onClose={() => setShowHistory(false)}
        />
      )}

      {showChat && (
        <ChatModal
          messages={chatMessages}
          setMessages={setChatMessages}
          userType="teacher"
          onClose={() => setShowChat(false)}
        />
      )}
    </div>
  );
}

// Student Interface Component
function StudentInterface({ 
  user, 
  currentPoll, 
  pollResults, 
  hasAnswered, 
  showResults, 
  timer,
  showChat,
  setShowChat,
  chatMessages,
  setChatMessages,
  error 
}) {
  const [selectedAnswer, setSelectedAnswer] = useState('');

  const handleSubmitAnswer = () => {
    if (!selectedAnswer) {
      alert('Please select an answer');
      return;
    }
    
    socket.emit('submit_answer', {
      studentId: user.id,
      answer: selectedAnswer
    });
  };

  return (
    <div className="student-interface">
      <header className="header">
        <h1>Welcome, {user.name}!</h1>
        <button onClick={() => setShowChat(!showChat)} className="chat-btn">
          Chat {showChat ? '✕' : '💬'}
        </button>
      </header>

      {error && <div className="error-message">{error}</div>}

      <div className="main-content">
        {currentPoll ? (
          <div className="poll-container">
            {timer && !showResults && (
              <div className="timer">
                Time remaining: {timer.remaining || timer.timeLimit}s
              </div>
            )}

            <div className="poll-question">
              <h2>{currentPoll.question}</h2>
            </div>

            {!hasAnswered && !showResults ? (
              <div className="poll-options">
                {currentPoll.options.map((option, index) => (
                  <button
                    key={index}
                    className={`option-btn ${selectedAnswer === option ? 'selected' : ''}`}
                    onClick={() => setSelectedAnswer(option)}
                  >
                    <span className="option-letter">
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="option-text">{option}</span>
                  </button>
                ))}
                
                <button 
                  onClick={handleSubmitAnswer}
                  className="submit-btn"
                  disabled={!selectedAnswer}
                >
                  Submit Answer
                </button>
              </div>
            ) : hasAnswered && !showResults ? (
              <div className="waiting-results">
                <div className="checkmark">✓</div>
                <h3>Answer Submitted!</h3>
                <p>Waiting for other students to answer...</p>
              </div>
            ) : null}

            {showResults && pollResults && (
              <div className="results-section">
                <h3>Results</h3>
                <ResultsChart results={pollResults} />
              </div>
            )}
          </div>
        ) : (
          <div className="no-poll">
            <div className="waiting-icon">⏳</div>
            <h3>Waiting for poll...</h3>
            <p>Your teacher will start a poll soon.</p>
          </div>
        )}
      </div>

      {showChat && (
        <ChatModal
          messages={chatMessages}
          setMessages={setChatMessages}
          userType="student"
          userName={user.name}
          onClose={() => setShowChat(false)}
        />
      )}
    </div>
  );
}

// Create Poll Modal Component
function CreatePollModal({ onClose, setError }) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [timeLimit, setTimeLimit] = useState(60);

  const addOption = () => {
    setOptions([...options, '']);
  };

  const removeOption = (index) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const updateOption = (index, value) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!question.trim()) {
      setError('Please enter a question');
      return;
    }
    
    const validOptions = options.filter(opt => opt.trim());
    if (validOptions.length < 2) {
      setError('Please provide at least 2 options');
      return;
    }

    socket.emit('create_poll', {
      question: question.trim(),
      options: validOptions,
      timeLimit
    });

    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h3>Create New Poll</h3>
          <button onClick={onClose} className="close-btn">×</button>
        </div>
        
        <form onSubmit={handleSubmit} className="poll-form">
          <div className="form-group">
            <label>Question:</label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Enter your poll question..."
              rows={3}
            />
          </div>

          <div className="form-group">
            <label>Options:</label>
            {options.map((option, index) => (
              <div key={index} className="option-input">
                <input
                  type="text"
                  value={option}
                  onChange={(e) => updateOption(index, e.target.value)}
                  placeholder={`Option ${index + 1}`}
                />
                {options.length > 2 && (
                  <button 
                    type="button" 
                    onClick={() => removeOption(index)}
                    className="remove-option-btn"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            {options.length < 6 && (
              <button type="button" onClick={addOption} className="add-option-btn">
                + Add Option
              </button>
            )}
          </div>

          <div className="form-group">
            <label>Time Limit (seconds):</label>
            <input
              type="number"
              value={timeLimit}
              onChange={(e) => setTimeLimit(Math.max(10, parseInt(e.target.value) || 60))}
              min="10"
              max="300"
            />
          </div>

          <div className="form-actions">
            <button type="button" onClick={onClose} className="cancel-btn">
              Cancel
            </button>
            <button type="submit" className="create-btn">
              Create Poll
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Results Chart Component
function ResultsChart({ results }) {
  const maxVotes = Math.max(...Object.values(results.results));
  
  return (
    <div className="results-chart">
      <div className="results-summary">
        <p>{results.totalAnswers} of {results.totalStudents} students answered</p>
      </div>
      
      <div className="chart">
        {Object.entries(results.results).map(([option, count]) => {
          const percentage = results.totalAnswers > 0 ? (count / results.totalAnswers) * 100 : 0;
          const barWidth = maxVotes > 0 ? (count / maxVotes) * 100 : 0;
          
          return (
            <div key={option} className="chart-row">
              <div className="option-label">{option}</div>
              <div className="bar-container">
                <div 
                  className="bar"
                  style={{ width: `${barWidth}%` }}
                />
                <div className="bar-label">
                  {count} ({percentage.toFixed(1)}%)
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Poll History Modal Component
function PollHistoryModal({ history, onClose }) {
  return (
    <div className="modal-overlay">
      <div className="modal large">
        <div className="modal-header">
          <h3>Poll History</h3>
          <button onClick={onClose} className="close-btn">×</button>
        </div>
        
        <div className="history-list">
          {history.length === 0 ? (
            <p>No poll history available</p>
          ) : (
            history.map((poll, index) => (
              <div key={index} className="history-item">
                <div className="poll-info">
                  <h4>{poll.question}</h4>
                  <p className="poll-date">
                    {new Date(poll.completedAt).toLocaleString()}
                  </p>
                </div>
                <div className="poll-results">
                  <ResultsChart results={poll.results} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// Chat Modal Component
function ChatModal({ messages, setMessages, userType, userName, onClose }) {
  const [newMessage, setNewMessage] = useState('');

  const sendMessage = () => {
    if (!newMessage.trim()) return;
    
    const message = {
      id: Date.now(),
      text: newMessage,
      sender: userType === 'teacher' ? 'Teacher' : userName,
      timestamp: new Date(),
      type: userType
    };
    
    setMessages([...messages, message]);
    setNewMessage('');
    
    // Emit to socket for real-time chat
    socket.emit('chat_message', message);
  };

  useEffect(() => {
    socket.on('chat_message', (message) => {
      setMessages(prev => [...prev, message]);
    });

    return () => {
      socket.off('chat_message');
    };
  }, [setMessages]);

  return (
    <div className="chat-modal">
      <div className="chat-header">
        <h4>Chat</h4>
        <button onClick={onClose} className="close-btn">×</button>
      </div>
      
      <div className="chat-messages">
        {messages.map((msg) => (
          <div key={msg.id} className={`message ${msg.type}`}>
            <div className="message-header">
              <span className="sender">{msg.sender}</span>
              <span className="timestamp">
                {msg.timestamp.toLocaleTimeString()}
              </span>
            </div>
            <div className="message-text">{msg.text}</div>
          </div>
        ))}
      </div>
      
      <div className="chat-input">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Type a message..."
        />
        <button onClick={sendMessage}>Send</button>
      </div>
    </div>
  );
}

export default App;