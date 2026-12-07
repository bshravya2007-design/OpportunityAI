
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const supabase = require('./supabase');

const app = express();
const PORT = process.env.PORT || 5001;

// CORS configuration
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://opportunity-ai-nu.vercel.app',
  'https://opportunity-rfb0mtaw9-s-8f29.vercel.app',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests without an origin, such as server-to-server requests
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error('Not allowed by CORS'));
  }
}));

app.use(express.json());

// Root API
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'OpportunityAI Backend is running successfully!'
  });
});

// Test Supabase connection
app.get('/api/test-db', async (req, res) => {
  const { data, error } = await supabase
    .from('opportunities')
    .select('*');

  if (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }

  res.json({
    success: true,
    message: 'Supabase database connected successfully!',
    opportunities: data
  });
});

// Get all opportunities
app.get('/api/opportunities', async (req, res) => {
  const { data, error } = await supabase
    .from('opportunities')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }

  res.json({
    success: true,
    opportunities: data
  });
});

// Save student profile
app.post('/api/student-profiles', async (req, res) => {
  const {
    fullName,
    college,
    course,
    year,
    skills,
    interests
  } = req.body;

  if (!fullName || !college || !course || !year || !skills || !interests) {
    return res.status(400).json({
      success: false,
      message: 'Please fill in all profile fields.'
    });
  }

  const { error } = await supabase
    .from('student_profiles')
    .insert([{
      full_name: fullName,
      college_name: college,
      course: course,
      current_year: year,
      skills: skills,
      areas_of_interest: interests
    }]);

  if (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }

  res.json({
    success: true,
    message: 'Student profile saved successfully!'
  });
});

// Save chatbot feedback
app.post('/api/feedback', async (req, res) => {
  const {
    userId = 'guest',
    sessionId = 'default',
    message,
    rating,
    feedbackText = ''
  } = req.body;

  if (!message || typeof message !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Message is required.'
    });
  }

  if (
    rating !== undefined &&
    rating !== null &&
    (!Number.isInteger(rating) || rating < 1 || rating > 5)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Rating must be between 1 and 5.'
    });
  }

  const { error } = await supabase
    .from('feedback')
    .insert([{
      user_id: userId,
      session_id: sessionId,
      message,
      rating: rating ?? null,
      feedback_text: feedbackText
    }]);

  if (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }

  res.json({
    success: true,
    message: 'Feedback saved successfully!'
  });
});

// Handle unexpected errors
app.use((err, req, res, next) => {
  console.error('Server error:', err.message);

  res.status(err.message === 'Not allowed by CORS' ? 403 : 500).json({
    success: false,
    message: 'A server error occurred.'
  });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`OpportunityAI backend running on port ${PORT}`);
});
