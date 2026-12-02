
const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5001'
).replace(/\/$/, '');

// Test backend connection
export const testBackend = async () => {
  try {
    const response = await fetch(`${API_URL}/`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Backend connection failed');
    }

    console.log(data.message);
    return data;
  } catch (error) {
    console.error('Backend connection failed:', error);
    throw error;
  }
};

// Fetch opportunities from database
export const getOpportunities = async () => {
  try {
    const response = await fetch(`${API_URL}/api/opportunities`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch opportunities');
    }

    return data.opportunities;
  } catch (error) {
    console.error('Error fetching opportunities:', error);
    return [];
  }
};

// Save student profile to database
export const saveStudentProfile = async (profile) => {
  try {
    const response = await fetch(`${API_URL}/api/student-profiles`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(profile)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to save profile');
    }

    return data;
  } catch (error) {
    console.error('Error saving student profile:', error);
    throw error;
  }
};
