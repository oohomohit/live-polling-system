const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from React build in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'client/build')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'client/build', 'index.html'));
  });
}

// Global state
let currentPoll = null;
let students = new Map(); // studentId -> { name, socketId, hasAnswered }
let answers = new Map(); // studentId -> answer
let pollResults = [];
let pollTimer = null;

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  // Handle teacher joining
  socket.on('join_as_teacher', () => {
    socket.join('teachers');
    socket.emit('current_poll', currentPoll);
    socket.emit('students_update', Array.from(students.values()));
    
    if (currentPoll) {
      const resultsData = calculateResults();
      socket.emit('poll_results', resultsData);
    }
  });

  // Handle student joining
  socket.on('join_as_student', (data) => {
    const { name, studentId } = data;
    
    students.set(studentId, {
      name,
      socketId: socket.id,
      hasAnswered: answers.has(studentId) && currentPoll
    });
    
    socket.join('students');
    socket.studentId = studentId;
    
    // Send current poll and whether student has answered
    socket.emit('current_poll', currentPoll);
    socket.emit('answer_status', answers.has(studentId) && currentPoll);
    
    // Update all clients about students
    io.emit('students_update', Array.from(students.values()));
    
    if (currentPoll && answers.has(studentId)) {
      const resultsData = calculateResults();
      socket.emit('poll_results', resultsData);
    }
  });

  // Handle creating new poll
  socket.on('create_poll', (pollData) => {
    // Only allow new poll if no current poll or all students answered
    if (currentPoll && !allStudentsAnswered()) {
      socket.emit('error', 'Cannot create new poll. Not all students have answered the current question.');
      return;
    }

    currentPoll = {
      id: Date.now(),
      question: pollData.question,
      options: pollData.options,
      timeLimit: pollData.timeLimit || 60,
      createdAt: new Date()
    };
    
    // Clear previous answers
    answers.clear();
    
    // Reset student answer status
    students.forEach((student, id) => {
      student.hasAnswered = false;
    });
    
    // Start poll timer
    startPollTimer(currentPoll.timeLimit);
    
    // Broadcast new poll to all clients
    io.emit('new_poll', currentPoll);
    io.emit('students_update', Array.from(students.values()));
  });

  // Handle student answer
  socket.on('submit_answer', (data) => {
    const { studentId, answer } = data;
    
    if (!currentPoll) {
      socket.emit('error', 'No active poll');
      return;
    }
    
    if (answers.has(studentId)) {
      socket.emit('error', 'You have already answered this poll');
      return;
    }
    
    // Store answer
    answers.set(studentId, answer);
    
    // Update student status
    if (students.has(studentId)) {
      students.get(studentId).hasAnswered = true;
    }
    
    // Send confirmation to student
    socket.emit('answer_submitted');
    
    // Update students list
    io.emit('students_update', Array.from(students.values()));
    
    // Check if all students answered
    if (allStudentsAnswered()) {
      clearTimeout(pollTimer);
      endPoll();
    }
  });

  // Handle removing student (teacher only)
  socket.on('remove_student', (studentId) => {
    if (students.has(studentId)) {
      const student = students.get(studentId);
      io.to(student.socketId).emit('removed_by_teacher');
      students.delete(studentId);
      answers.delete(studentId);
      
      io.emit('students_update', Array.from(students.values()));
      
      // Check if all remaining students answered
      if (currentPoll && allStudentsAnswered()) {
        clearTimeout(pollTimer);
        endPoll();
      }
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    
    // Remove student if they disconnect
    if (socket.studentId) {
      students.delete(socket.studentId);
      io.emit('students_update', Array.from(students.values()));
    }
  });
});

// Helper functions
function allStudentsAnswered() {
  if (students.size === 0) return false;
  
  for (let [studentId, student] of students) {
    if (!answers.has(studentId)) {
      return false;
    }
  }
  return true;
}

function startPollTimer(timeLimit) {
  clearTimeout(pollTimer);
  
  pollTimer = setTimeout(() => {
    endPoll();
  }, timeLimit * 1000);
  
  // Broadcast timer to all clients
  io.emit('poll_timer', { timeLimit, startTime: Date.now() });
}

function endPoll() {
  if (!currentPoll) return;
  
  const resultsData = calculateResults();
  
  // Store results for history
  pollResults.push({
    ...currentPoll,
    results: resultsData,
    completedAt: new Date()
  });
  
  // Broadcast results to all clients
  io.emit('poll_ended', resultsData);
  
  clearTimeout(pollTimer);
}

function calculateResults() {
  if (!currentPoll) return null;
  
  const results = {};
  currentPoll.options.forEach(option => {
    results[option] = 0;
  });
  
  // Count answers
  answers.forEach(answer => {
    if (results.hasOwnProperty(answer)) {
      results[answer]++;
    }
  });
  
  const totalAnswers = answers.size;
  const totalStudents = students.size;
  
  return {
    question: currentPoll.question,
    results,
    totalAnswers,
    totalStudents,
    answeredStudents: Array.from(answers.keys()).map(id => 
      students.has(id) ? students.get(id).name : 'Unknown'
    )
  };
}

// API Routes
app.get('/api/poll-history', (req, res) => {
  res.json(pollResults);
});

app.get('/api/current-poll', (req, res) => {
  res.json({
    poll: currentPoll,
    results: currentPoll ? calculateResults() : null
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});