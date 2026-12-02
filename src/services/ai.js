
// Use the production API URL when configured.
// Otherwise, use the local FastAPI server.
const AI_API_URL = (
  import.meta.env.VITE_AI_API_URL || 'http://127.0.0.1:8000'
).replace(/\/$/, '');

// Send a message to the AI assistant
export const askAI = async (message) => {
  try {
    const response = await fetch(`${AI_API_URL}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        user_id: 'guest',
        session_id: 'opportunityai-web',
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'AI request failed');
    }

    return data.answer;

  } catch (error) {
    console.error('AI connection error:', error);
    throw error;
  }
};

// Submit chatbot feedback
export const submitAIFeedback = async ({
  message,
  rating,
  feedbackText = '',
}) => {
  try {
    const response = await fetch(`${AI_API_URL}/feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        user_id: 'guest',
        session_id: 'opportunityai-web',
        rating,
        feedback_text: feedbackText,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.detail || data.message || 'Feedback submission failed'
      );
    }

    return data;

  } catch (error) {
    console.error('Feedback submission error:', error);
    throw error;
  }
};
