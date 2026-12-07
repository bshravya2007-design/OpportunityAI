
import { useState } from 'react';
import { supabase } from './lib/supabase';
import './Login.css';

function StudentProfile({ user, onComplete }) {
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaved(false);
    setError('');
    setLoading(true);

    const formData = new FormData(event.currentTarget);

    const profile = {
      user_id: user.id,
      full_name: formData.get('fullName'),
      college_name: formData.get('college'),
      course: formData.get('course'),
      current_year: formData.get('year'),
      skills: formData.get('skills'),
      areas_of_interest: formData.get('interests')
    };

    try {
      const { error: saveError } = await supabase
        .from('student_profiles')
        .upsert(profile, { onConflict: 'user_id' });

      if (saveError) throw saveError;

      setSaved(true);
      onComplete();
    } catch (err) {
      setError(err.message || 'Unable to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Student Profile</h1>
        <p>Tell us about yourself to find better opportunities.</p>

        <form onSubmit={handleSubmit}>
          <label>Full Name</label>
          <input
            type="text"
            name="fullName"
            defaultValue={user?.user_metadata?.full_name || ''}
            placeholder="Enter your name"
            required
          />

          <label>College Name</label>
          <input
            type="text"
            name="college"
            placeholder="Enter your college"
            required
          />

          <label>Course</label>
          <input
            type="text"
            name="course"
            placeholder="e.g. Computer Science"
            required
          />

          <label>Current Year</label>
          <select name="year" defaultValue="" required>
            <option value="" disabled>Select your year</option>
            <option>1st Year</option>
            <option>2nd Year</option>
            <option>3rd Year</option>
            <option>4th Year</option>
          </select>

          <label>Skills</label>
          <input
            type="text"
            name="skills"
            placeholder="e.g. Python, Java, React"
            required
          />

          <label>Areas of Interest</label>
          <input
            type="text"
            name="interests"
            placeholder="e.g. AI, Web Development"
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? 'Saving...' : 'Save Profile'}
          </button>

          {saved && (
            <p style={{ color: 'green', marginTop: '12px' }}>
              Profile saved successfully!
            </p>
          )}

          {error && (
            <p style={{ color: 'red', marginTop: '12px' }}>
              {error}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

export default StudentProfile;
