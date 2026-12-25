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

## Subject and department catalogs

The API reuses the `students` collection and the shared Mongoose connection, and uses the `subjects` and `faculties` collections for the catalog. Subject records reference a faculty record and a department ID. Student records now support `departmentId`, `semester`, and `enrolledSubjects`; existing records are not rewritten. Students without department and semester values see no catalog subjects until those values are provisioned.

An authenticated student can read only subjects matching their department and semester. `/api/students/me/subjects/:subjectId` enrolls the signed-in student in an eligible subject and uses MongoDB `$addToSet` to avoid duplicate enrollment. Subject enrollment totals are calculated from the student references when the catalog is fetched.

Subject create, update, and delete endpoints, plus faculty lookup for assignment, require a student's `role` to be explicitly set to `admin` or `administrator` in MongoDB. Existing accounts default to `student`; the application does not expose a role-promotion endpoint. Faculty records must already exist in `faculties` and have the same department ID as the subject. Demo Account subject actions use only in-memory sample data and never call these APIs.

Department records use the existing configured database connection and the `departments` collection. The current environment is configured to use `student_portal`; do not change the database name if you intend to keep using that existing database. MongoDB creates the collection when the first department is saved. Department deletion returns a conflict while a faculty member, student, or subject still references it.

Sign in with an administrator account, open **Departments**, and add the first department without selecting a head if no faculty records are available yet. The required API fields are `departmentName` and `departmentCode`; `description` and `headOfDepartment` are optional. For example:

```json
{
  "departmentName": "Computer Science",
  "departmentCode": "CS",
  "description": "Computer Science and software engineering"
}
```

The admin API is `POST /api/departments`; it uses the existing HTTP-only student session and requires the account's MongoDB `role` to be `admin` or `administrator`. After a successful first insert, open MongoDB Atlas, select the cluster and `student_portal` database, and check its **Collections** tab for `departments`. The collection will not appear until a department is successfully inserted.

## Results, fees, and timetable sample data

The authenticated Results, Fees, and Timetable modules use the existing student, subject, department, and faculty records. Administrators can manage records; students can view only their own results and fees and their department/semester/division timetable.

To insert fictional sample records into the configured MongoDB database, run:

```powershell
npm run seed:academic-data
```

The script is manual only; it does not run when the API starts. It adds records without overwriting existing records and can be rerun safely. Sample rows are marked `isSampleData: true`. In MongoDB Atlas, select the configured database (currently `student_portal`) and inspect the `results`, `fees`, and `timetables` collections. These records are illustrative and are not official academic, payment, or schedule records.
