import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

// Connect to MongoDB
const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/academiq';
mongoose.connect(mongoUri)
  .then(() => console.log('✅ MongoDB connected - academiq'))
  .catch(err => console.error('❌ MongoDB connection failed:', err));

// ============================================================
// AcademiQ Pro — Mongoose Schemas + MongoDB API
// Compatible with existing app.js AcademiQDB interface
// ============================================================

// ── SCHEMAS ───────────────────────────────────────────────
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  pass: String, // plain text for demo
  role: { type: String, enum: ['admin', 'faculty', 'student'], required: true },
  dept: String,
  initials: String,
  color: String,
  phone: String,
  joined: String,
  status: { type: String, default: 'active' },
  studentId: String,
  year: String,
  gpa: Number
}, { timestamps: true });

const courseSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  facId: mongoose.Schema.Types.ObjectId,
  faculty: String,
  dept: String,
  enrolled: { type: Number, default: 0 },
  capacity: Number,
  credits: Number,
  status: { type: String, default: 'active' },
  semester: String,
  room: String,
  schedule: String
});

const assignmentSchema = new mongoose.Schema({
  id: { type: Number, unique: true },
  title: String,
  courseId: String,
  dueDate: String,
  weight: Number,
  type: String,
  submitted: { type: Number, default: 0 },
  total: Number,
  graded: { type: Number, default: 0 },
  avgScore: Number,
  status: { type: String, default: 'open' },
  description: String
});

const gradeSchema = new mongoose.Schema({
  id: { type: Number, unique: true },
  studentId: mongoose.Schema.Types.ObjectId,
  courseId: String,
  grade: String,
  gpaPoints: Number,
  score: Number,
  attendance: Number,
  progress: Number,
  semester: String
});

const submissionSchema = new mongoose.Schema({
  id: { type: Number, unique: true },
  assignmentId: Number,
  studentId: mongoose.Schema.Types.ObjectId,
  submittedAt: String,
  status: { type: String, default: 'pending' },
  score: Number,
  feedback: String
});

const announcementSchema = new mongoose.Schema({
  id: { type: Number, unique: true },
  title: String,
  body: String,
  date: String,
  priority: String,
  author: String,
  dept: String
});

const resourceSchema = new mongoose.Schema({
  id: { type: Number, unique: true },
  title: String,
  type: String,
  size: String,
  courseId: String,
  author: String,
  date: String,
  category: String,
  color: String
});

// ── MODELS ────────────────────────────────────────────────
const User = mongoose.model('User', userSchema);
const Course = mongoose.model('Course', courseSchema);
const Assignment = mongoose.model('Assignment', assignmentSchema);
const Grade = mongoose.model('Grade', gradeSchema);
const Submission = mongoose.model('Submission', submissionSchema);
const Announcement = mongoose.model('Announcement', announcementSchema);
const Resource = mongoose.model('Resource', resourceSchema);

// ── SEED DATA (one-time) ──────────────────────────────────
async function seedData() {
  try {
    const usersCount = await User.countDocuments();
    if (usersCount === 0) {
      console.log('🌱 Seeding initial data...');
      
      // Users (10 records)
      await User.insertMany([
        { name:'Dr. Sarah Mitchell', email:'admin@academiq.edu', pass:'admin123', role:'admin', dept:'Administration', initials:'SM', color:'#c0392b', phone:'+1-555-0101', joined:'2020-01-15', status:'active' },
        { name:'Prof. James Chen', email:'faculty@academiq.edu', pass:'faculty123', role:'faculty', dept:'Computer Science', initials:'JC', color:'#2b5ce6', phone:'+1-555-0102', joined:'2018-08-01', status:'active' },
        { name:'Alex Johnson', email:'student@academiq.edu', pass:'student123', role:'student', dept:'Engineering', initials:'AJ', color:'#1a7a52', phone:'+1-555-0103', joined:'2023-09-01', status:'active', studentId:'STU-2021-001', year:'Junior', gpa:3.75 },
        // ... (add remaining 7 users similarly - abbreviated for brevity)
      ]);
      
      // Seed other collections similarly...
      console.log('✅ Seed complete');
    }
  } catch (err) {
    console.error('Seed error:', err);
  }
}
seedData();

// ── EXPORTS (for server.ts API compatibility) ────────────
export default {
  User, Course, Assignment, Grade, Submission, Announcement, Resource,
  mongoose,
  mongoUri
};

