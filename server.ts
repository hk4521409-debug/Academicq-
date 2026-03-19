import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import db from './database.js'; // Mongoose models

const app = express();
app.use(express.json());
app.use(cors()); // Enable frontend API calls

const PORT = process.env.PORT || 3001;

// ── GEMINI AI ────────────────────────────────────────────
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

app.post('/api/chat', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: 'prompt required' });

    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });

    res.json({ result: response.response?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response' });
  } catch (err) {
    console.error('Gemini error:', err);
    res.status(500).json({ error: 'AI service unavailable' });
  }
});

// ── USERS API ────────────────────────────────────────────
app.get('/api/users', async (req, res) => {
  try {
    const { role, dept, search } = req.query;
    let query: any = {};
    if (role) query.role = role;
    if (dept) query.dept = dept;
    
    const users = await db.User.find(query);
    if (search) {
      const q = search.toLowerCase();
      const filtered = users.filter(u => 
        u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
      return res.json(filtered);
    }
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/users/:id', async (req, res) => {
  try {
    const user = await db.User.findById(req.params.id);
    res.json(user || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const userData = { ...req.body, 
      initials: req.body.name.split(' ').slice(0,2).map(n=>n[0]).join('').toUpperCase(),
      color: { student:'#1a7a52', faculty:'#2b5ce6', admin:'#c0392b' }[req.body.role] || '#2b5ce6',
      joined: new Date().toISOString().split('T')[0],
      status: 'active'
    };
    const user = await db.User.create(userData);
    res.status(201).json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/users/:id', async (req, res) => {
  try {
    const user = await db.User.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/users/:id', async (req, res) => {
  try {
    await db.User.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── COURSES API ──────────────────────────────────────────
app.get('/api/courses', async (req, res) => {
  try {
    const { facId, dept, status } = req.query;
    let query: any = {};
    if (facId) query.facId = facId;
    if (dept) query.dept = dept;
    if (status) query.status = status;
    
    const courses = await db.Course.find(query);
    res.json(courses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/courses', async (req, res) => {
  try {
    const course = await db.Course.create({ ...req.body, enrolled: 0 });
    res.status(201).json(course);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ── ASSIGNMENTS API ──────────────────────────────────────
app.get('/api/assignments', async (req, res) => {
  try {
    const { courseId, status, facId } = req.query;
    let query: any = {};
    if (courseId) query.courseId = courseId;
    if (status) query.status = status;
    
    const assignments = await db.Assignment.find(query);
    // Add courseName join logic if needed
    res.json(assignments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/assignments', async (req, res) => {
  try {
    const assignment = await db.Assignment.create({
      ...req.body,
      id: Math.max(...(await db.Assignment.find().select('id')).map(a=>a.id || 0), 0) + 1,
      submitted: 0,
      graded: 0,
      status: 'open'
    });
    res.status(201).json(assignment);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ── AUTH (simple email/pass lookup) ──────────────────────
app.post('/api/auth', async (req, res) => {
  try {
    const { email, pass } = req.body;
    const user = await db.User.findOne({ email, pass });
    res.json(user || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── STATS ENDPOINTS ──────────────────────────────────────
app.get('/api/stats/users', async (req, res) => {
  try {
    const total = await db.User.countDocuments();
    const admins = await db.User.countDocuments({ role: 'admin' });
    const faculty = await db.User.countDocuments({ role: 'faculty' });
    const students = await db.User.countDocuments({ role: 'student' });
    const active = await db.User.countDocuments({ status: 'active' });
    res.json({ total, admins, faculty, students, active });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/stats/courses', async (req, res) => {
  try {
    const total = await db.Course.countDocuments();
    const active = await db.Course.countDocuments({ status: 'active' });
    const totalEnrolled = (await db.Course.find({}).select('enrolled')).reduce((sum, c) => sum + (c.enrolled || 0), 0);
    res.json({ total, active, totalEnrolled });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── SALES DEMO (Playground data) ──────────────────────────
app.get('/api/sales', async (req, res) => {
  try {
    // Raw Mongo query matching playground aggregation
    const sales = await db.mongoose.connection.db
      .collection('sales')
      .aggregate([
        { $match: { date: { $gte: new Date('2014-01-01'), $lt: new Date('2015-01-01') } } },
        { $group: { _id: '$item', totalSaleAmount: { $sum: { $multiply: [ '$price', '$quantity' ] } } } }
      ]).toArray();
    res.json(sales);
  } catch (err) {
    res.status(500).json({ error: 'Sales query failed: ' + err.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 APIs ready: /api/users /api/courses /api/sales /api/chat`);
});

