# Student Portal

The login page is backed by a Node/Express API and MongoDB. Students can sign in using either their enrollment ID or email; public registration is disabled. Passwords are stored as bcrypt hashes and login sessions use an HTTP-only cookie.

## Run locally

1. Install MongoDB locally or create a MongoDB Atlas database.
2. Copy `.env.example` to `.env`. Set `MONGODB_URI` to your MongoDB connection string and replace `JWT_SECRET` with a random secret of at least 32 characters. If the URI includes a database name, the API and student creation command use it; otherwise they use `MONGODB_DATABASE` (default: `student_portal`). Keep `.env` private and never commit it.
3. Install dependencies with `npm install`.
4. Run `npm run dev` to start both the API and frontend together.

The Vite development server proxies `/api` requests to the API on port 3001. For production, run `npm run build`, set `NODE_ENV=production`, and start the API with `npm start`.

## Add a student

Student accounts are provisioned by an administrator, not through the login page. Run `npm run student:create` in an interactive terminal to add a student's name, enrollment ID, email, and initial password. Password input is masked and stored only as a bcrypt hash.

The `students` collection uses a unique enrollment ID, a unique email address, and a password hash. If you already have student records in another database or instructor portal, they must be imported or synchronized into MongoDB with password hashes before those students can sign in; this project does not connect to that separate system yet.
