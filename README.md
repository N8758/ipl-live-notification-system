
# IPL Live – Real-Time Team Updates & Match Notification System

A full-stack IPL team updates and real-time match notification application built using React, Node.js, Express, MongoDB, and Socket.IO.

The application allows users to follow IPL teams, receive real-time team updates, and monitor automatically simulated cricket matches through a live scoreboard.

## Features

### Authentication
- User registration and login.
- JWT-based authentication.
- Password hashing.
- Protected API routes.

### IPL Teams
- Store IPL team information in MongoDB.
- Display team details, captain, coach, and home ground.
- Track wins, losses, and points.
- Follow and unfollow favourite teams.

### Real-Time Notifications
- Real-time notifications using Socket.IO.
- Persistent notification storage in MongoDB.
- Notifications for offline users.
- Mark notifications as read.
- Track unread notification count.
- Grouped notifications for multiple team-field changes.

### MongoDB Change Streams
- Monitor team collection changes.
- Detect direct database updates.
- Generate notifications when team data changes.
- Support team-field-level subscription logic.

### Live Match Simulation
- Automatically select two IPL teams.
- Simulate first and second innings.
- Display live runs, wickets, and overs.
- Display current batters and bowler.
- Display current-over ball information.
- Show innings-break countdown.
- Calculate the second-innings target.
- Declare the winner or tie.
- Update team wins, losses, and points.
- Schedule the next match automatically.

### Admin Dashboard
- Admin authentication.
- Manage IPL team information.
- Update team details and statistics.
- Monitor team information.

## Technology Stack

### Frontend
- React 18
- Vite
- React Router
- Axios
- Socket.IO Client
- Lucide React
- CSS

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- Socket.IO
- JSON Web Tokens (JWT)
- bcryptjs
- dotenv
- CORS

## Project Structure

```text
ipl-live-notification/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/
│   │   │   └── seedTeams.js
│   │   ├── services/
│   │   ├── simulators/
│   │   ├── sockets/
│   │   ├── watchers/
│   │   └── app.js
│   ├── server.js
│   ├── package.json
│   ├── package-lock.json
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── .env.example
│
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

Install the following:

- Node.js
- npm
- MongoDB Atlas account or a compatible MongoDB deployment
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd ipl-live-notification
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder.

Configure these environment variables:

```env
PORT=5000
NODE_ENV=development

MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=7d

CLIENT_URL=http://localhost:5173
```

Start the backend:

```bash
npm start
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend folder:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Open the application:

```text
http://localhost:5173
```

## Database Configuration

The application uses MongoDB and Mongoose.

Configure your MongoDB connection string using `MONGO_URI` in the backend environment file.

MongoDB Change Streams require a supported replica-set deployment. MongoDB Atlas is one option.

## Real-Time Architecture

1. The frontend connects to the backend using Socket.IO.
2. The backend manages live match and notification events.
3. MongoDB stores teams, users, subscriptions, matches, and notifications.
4. MongoDB Change Streams monitor team collection changes.
5. Notifications are saved in the database.
6. Connected users receive real-time updates.
7. Offline users can retrieve their saved notifications after logging in.

## Match Simulation Flow

```text
Select Two IPL Teams
        |
        v
Start First Innings
        |
        v
20 Overs / 10 Wickets
        |
        v
2-Minute Innings Break
        |
        v
Start Second Innings
        |
        v
Chase Target
        |
        v
Declare Result
        |
        v
Update Team Statistics
        |
        v
Wait 2–3 Minutes
        |
        v
Select New Teams
        |
        v
Start Next Match
```

## Development Commands

### Backend

```bash
npm install
npm start
```

### Frontend

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Security Notes

- Never commit `.env` files.
- Never expose MongoDB credentials.
- Never expose JWT secrets.
- Never commit API keys or private certificates.
- Use `.env.example` files containing placeholder values.
- Keep production credentials in deployment environment settings.

## Future Improvements

- Enhanced match statistics and scorecards.
- Field-level notification preferences in the user interface.
- Improved admin analytics.
- Automated integration testing.
- Production deployment and monitoring.

## Author

**Nilesh Pulate**

Full Stack Developer

---

Built with React, Node.js, Express, MongoDB, and Socket.IO.
