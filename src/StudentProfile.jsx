
import { useState } from 'react';
import { supabase } from './lib/supabase';
import './Login.css';

function StudentProfile({ user, existingProfile, onComplete }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();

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

      onComplete(profile);
    } catch (err) {
      setError(err.message || 'Unable to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>{existingProfile ? 'Edit Your Profile' : 'Student Profile'}</h1>
        <p>
          {existingProfile
            ? 'Update your details to keep your recommendations relevant.'
            : 'Tell us about yourself to find better opportunities.'}
        </p>

        <form onSubmit={handleSubmit}>
          <label>Full Name</label>
          <input
            type="text"
            name="fullName"
            defaultValue={
              existingProfile?.full_name ||
              user?.user_metadata?.full_name ||
              ''
            }
            placeholder="Enter your name"
            required
          />

          <label>College Name</label>
          <input
            type="text"
            name="college"
            defaultValue={existingProfile?.college_name || ''}
            placeholder="Enter your college"
            required
          />

          <label>Course</label>
          <input
            type="text"
            name="course"
            defaultValue={existingProfile?.course || ''}
            placeholder="e.g. Computer Science"
            required
          />

          <label>Current Year</label>
          <select
            name="year"
            defaultValue={existingProfile?.current_year || ''}
            required
          >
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
            defaultValue={existingProfile?.skills || ''}
            placeholder="e.g. Python, Java, React"
            required
          />

          <label>Areas of Interest</label>
          <input
            type="text"
            name="interests"
            defaultValue={existingProfile?.areas_of_interest || ''}
            placeholder="e.g. AI, Web Development"
            required
          />

          <button type="submit" disabled={loading}>
            {loading
              ? 'Saving...'
              : existingProfile
                ? 'Update Profile'
                : 'Save Profile'}
          </button>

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
