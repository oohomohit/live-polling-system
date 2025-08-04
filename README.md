# Live Polling System

A real-time polling system for teachers and students built with React, Express.js, and Socket.io.

## Features

### Teacher Features
- Create new polls with custom questions and options
- View live polling results with real-time updates
- Manage students (view list, remove students)
- Set configurable time limits for polls
- View poll history
- Real-time chat with students

### Student Features
- Enter name on first visit (unique to each tab)
- Answer polls in real-time
- View results after submission
- 60-second timer (or custom) for each question
- Real-time chat with teacher and other students

## Technology Stack
- **Frontend**: React with Redux Toolkit
- **Backend**: Express.js with Socket.io
- **Real-time Communication**: Socket.io
- **Styling**: Custom CSS with modern design

## Quick Deploy to Vercel (5 minutes)

### Prerequisites
- Node.js installed
- Vercel CLI installed (`npm i -g vercel`)
- Git repository

### Steps:

1. **Clone/Download the project files**
2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Deploy to Vercel**:
   ```bash
   vercel --prod
   ```

4. **Follow Vercel prompts**:
   - Link to existing project? **N**
   - Project name: **live-polling-system**
   - Directory: **.**
   - Override settings? **N**

That's it! Your app will be live in minutes.

## Local Development

1. **Install dependencies**:
   ```bash
   npm install
   npm run install-client
   ```

2. **Run in development mode**:
   ```bash
   npm run dev
   ```

3. **Access the application**:
   - Open http://localhost:3000
   - Backend runs on http://localhost:5000

## File Structure

```
├── server.js              # Express server with Socket.io
├── package.json           # Server dependencies
├── vercel.json           # Vercel deployment config
├── client/
│   ├── src/
│   │   ├── App.js        # Main React component
│   │   ├── App.css       # Styling
│   │   └── index.js      # React entry point
│   ├── public/
│   │   └── index.html    # HTML template
│   └── package.json      # Client dependencies
└── README.md
```

## How to Use

### For Teachers:
1. Click "I'm a Teacher"
2. Create a new poll with question and options
3. Set time limit (optional)
4. View real-time results as students answer
5. Use chat to communicate with students

### For Students:
1. Click "I'm a Student"
2. Enter your name
3. Wait for teacher to start a poll
4. Select your answer and submit
5. View results after submission
6. Use chat to communicate

## API Endpoints

- `GET /api/current-poll` - Get current active poll
- `GET /api/poll-history` - Get all completed polls

## Socket Events

### Client to Server:
- `join_as_teacher` - Teacher joins the session
- `join_as_student` - Student joins with name
- `create_poll` - Teacher creates new poll
- `submit_answer` - Student submits answer
- `remove_student` - Teacher removes student
- `chat_message` - Send chat message

### Server to Client:
- `current_poll` - Current active poll data
- `new_poll` - New poll created
- `students_update` - Updated students list
- `poll_results` - Poll results data
- `poll_ended` - Poll completed
- `poll_timer` - Timer updates
- `chat_message` - Broadcast chat message

## Environment Variables

No environment variables required for basic functionality. The app works out of the box.

## Production Considerations

- Socket.io automatically handles WebSocket fallbacks
- Static files served from React build
- CORS configured for cross-origin requests
- Responsive design for mobile devices

## Troubleshooting

### Common Issues:

1. **Socket connection failed**:
   - Check if server is running
   - Verify port 5000 is available

2. **Students not appearing**:
   - Ensure students enter valid names
   - Check browser console for errors

3. **Real-time updates not working**:
   - Verify Socket.io connection
   - Check firewall settings

## License

MIT License - feel free to use for educational purposes.