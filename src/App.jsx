import { supabase } from './lib/supabase';
import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { testBackend, getOpportunities } from './services/api';
import { askAI, submitAIFeedback } from './services/ai';
import Login from './Login';
import Signup from './Signup';
import StudentProfile from './StudentProfile';
import ResetPassword from './ResetPassword';
import './App.css';

function App() {
  const [search, setSearch] = useState('');
  const [showLogin, setShowLogin] = useState(false);
  const [showSignup, setShowSignup] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedOpportunity, setSelectedOpportunity] = useState(null);
  const [opportunities, setOpportunities] = useState([]);
  const [user, setUser] = useState(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(
    () => window.location.hash.includes('type=recovery')
  );

  // AI Assistant states
  const [aiInput, setAiInput] = useState('');
  const [aiMessages, setAiMessages] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [showAiChat, setShowAiChat] = useState(false);
  const [feedbackDrafts, setFeedbackDrafts] = useState({});

  const aiMessagesEndRef = useRef(null);

  // Keep the latest chat message visible
  useEffect(() => {
    aiMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiMessages, aiLoading, showAiChat]);
  // Check whether a student is logged in
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Load opportunities
  useEffect(() => {
    testBackend();

    const loadOpportunities = async () => {
      const data = await getOpportunities();
      setOpportunities(data);
    };

    loadOpportunities();
  }, []);

  // Send message to Gemini AI
  const sendAIMessage = async (message) => {
    if (!message.trim() || aiLoading) return;

    const cleanMessage = message.trim();

    setAiMessages((previous) => [
      ...previous,
      { role: 'user', text: cleanMessage }
    ]);

    setAiInput('');
    setAiLoading(true);

    try {
      const answer = await askAI(cleanMessage);

      setAiMessages((previous) => [
        ...previous,
        { role: 'assistant', text: answer }
      ]);
    } catch (error) {
      setAiMessages((previous) => [
        ...previous,
        {
          role: 'assistant',
          text: 'Sorry, I could not connect to the AI. Please try again.'
        }
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const handleAskAI = async (e) => {
    e.preventDefault();

    if (!aiInput.trim() || aiLoading) return;

    await sendAIMessage(aiInput);
  };

  const askSuggestedQuestion = (question) => {
    if (aiLoading) return;
    sendAIMessage(question);
  };

  // Update feedback fields
  const handleFeedbackChange = (index, field, value) => {
    setFeedbackDrafts((previous) => ({
      ...previous,
      [index]: {
        ...previous[index],
        [field]: value
      }
    }));
  };

  // Submit feedback to backend
  const handleFeedbackSubmit = async (index, message) => {
    const draft = feedbackDrafts[index];

    if (!draft?.rating || draft.submitting) return;

    setFeedbackDrafts((previous) => ({
      ...previous,
      [index]: {
        ...previous[index],
        submitting: true
      }
    }));

    try {
      await submitAIFeedback({
        message,
        rating: draft.rating,
        feedbackText: draft.comment || ''
      });

      setFeedbackDrafts((previous) => ({
        ...previous,
        [index]: {
          ...previous[index],
          submitting: false,
          submitted: true
        }
      }));
    } catch (error) {
      setFeedbackDrafts((previous) => ({
        ...previous,
        [index]: {
          ...previous[index],
          submitting: false
        }
      }));

      alert('Could not submit feedback. Please try again.');
    }
  };

  // Clear chat and feedback
  const clearAIChat = () => {
    setAiMessages([]);
    setFeedbackDrafts({});
  };

  const formatSkills = (skills) => {
    if (Array.isArray(skills)) {
      return skills.join(', ');
    }

    return skills || 'Not specified';
  };

  const formatDeadline = (deadline) => {
    if (!deadline) return 'Not specified';

    const date = new Date(deadline + 'T00:00:00');

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const filteredOpportunities = opportunities.filter((item) => {
    const matchesSearch = `${item.title} ${item.type} ${formatSkills(item.skills)}`
      .toLowerCase()
      .includes(submittedSearch.toLowerCase());

    const matchesCategory =
      selectedCategory === 'All' || item.type === selectedCategory;

    return matchesSearch && matchesCategory;
  });
  // Show password reset page when opening a recovery link
  if (isPasswordRecovery) {
    return <ResetPassword />;
  }

  return (
    <div className="app">
      {showLogin && (
        <Login
          onClose={() => setShowLogin(false)}
          onSignup={() => {
            setShowLogin(false);
            setShowSignup(true);
          }}
          onLogin={async (loggedInUser) => {
            setUser(loggedInUser);
            setShowLogin(false);

            const { data: profile, error } = await supabase
              .from('student_profiles')
              .select('user_id')
              .eq('user_id', loggedInUser.id)
              .maybeSingle();

            if (error) {
              console.error('Profile check failed:', error.message);
              alert('Unable to load your profile. Please try again.');
              return;
          }

          if (profile) {
            setShowProfile(false);
          } else {
            setShowProfile(true);
          }
       }}
       />
      )}

      {showSignup && (
        <Signup
          onClose={() => setShowSignup(false)}
          onProfile={(newUser) => {
            setUser(newUser);
            setShowSignup(false);
            setShowProfile(true);
          }}
        />
      )}

      {showProfile && (
        <StudentProfile
          user={user}
          onComplete={() => setShowProfile(false)}
        />
     )}

      {/* NAVIGATION */}
      <nav className="navbar">
        <a href="#" className="logo">
          <span className="logo-icon">✦</span>
          Opportunity<span>AI</span>
        </a>

        <div className="nav-links">
          <a href="#opportunities">Explore</a>
          <a href="#how-it-works">How it works</a>
          <a href="#about">About</a>
        </div>

        <div className="nav-actions">
          <button
            className="login-btn"
            onClick={() => setShowLogin(true)}
          >
            Log in
          </button>

          <button
            className="nav-cta"
            onClick={() => setShowSignup(true)}
          >
            Get started ↗
          </button>
        </div>
      </nav>

      <main>
        {/* HERO SECTION */}
        <section className="hero">
          <div className="hero-content">
            <div className="announcement">
              <span className="announcement-dot"></span>
              YOUR NEXT OPPORTUNITY STARTS HERE
            </div>

            <h1>
              Your potential.
              <br />
              <span>Your next opportunity.</span>
            </h1>

            <p className="hero-description">
              Discover internships, hackathons, and certifications
              that match your skills, interests, and ambitions.
              Let AI find the opportunities worth your time.
            </p>

            <div className="hero-buttons">
              <button
                className="primary-btn"
                onClick={() =>
                  document.getElementById('opportunities')?.scrollIntoView({
                    behavior: 'smooth'
                  })
                }
              >
                Discover opportunities <span>↗</span>
              </button>

              <button
                className="secondary-btn"
                onClick={() =>
                  document.getElementById('how-it-works')?.scrollIntoView({
                    behavior: 'smooth'
                  })
                }
              >
                How it works <span>▷</span>
              </button>
            </div>

            <div className="hero-note">
              <span>✦</span>
              Personalized for students. Powered by AI.
            </div>
          </div>

          <div className="hero-visual">
            <div className="visual-glow"></div>

            <div className="floating-tag tag-top">
              <span className="tag-icon">✦</span>
              AI-powered matching
            </div>

            <div className="preview-card">
              <div className="preview-header">
                <div>
                  <span className="preview-label">YOUR DISCOVERIES</span>
                  <h3>Made for your future</h3>
                </div>
                <span className="preview-sparkle">✦</span>
              </div>

              <div className="match-card">
                <div className="opportunity-icon purple-icon">AI</div>
                <div className="opportunity-info">
                  <h4>AI / ML Internship</h4>
                  <p>Demo Organization · Internship</p>
                </div>
                <div className="match-score">
                  <strong>94%</strong>
                  <span>match</span>
                </div>
              </div>

              <div className="match-card">
                <div className="opportunity-icon blue-icon">⌘</div>
                <div className="opportunity-info">
                  <h4>Buildathon 2026</h4>
                  <p>Demo Organization · Hackathon</p>
                </div>
                <div className="match-score">
                  <strong>89%</strong>
                  <span>match</span>
                </div>
              </div>

              <div className="match-card">
                <div className="opportunity-icon lavender-icon">✧</div>
                <div className="opportunity-info">
                  <h4>Python Certification</h4>
                  <p>Demo Organization · Certification</p>
                </div>
                <div className="match-score">
                  <strong>86%</strong>
                  <span>match</span>
                </div>
              </div>

              <div className="preview-footer">
                <span className="footer-sparkle">✦</span>
                <span>Recommendations tailored to you</span>
              </div>
            </div>

            <div className="floating-tag tag-bottom">
              <span className="verified-icon">✓</span>
              Verified opportunities
            </div>
          </div>
        </section>

        {/* TRUST SECTION */}
        <section className="trust-section">
          <p>ONE PLACE FOR YOUR NEXT BIG STEP</p>

          <div className="trust-items">
            <span>✧ Internships</span>
            <span>⌘ Hackathons</span>
            <span>✦ Certifications</span>
            <span>◎ Skill matching</span>
          </div>
        </section>

        {/* EXPLORE OPPORTUNITIES */}
        <section className="explore-section" id="opportunities">
          <div className="section-heading">
            <div>
              <span className="section-label">
                EXPLORE YOUR POSSIBILITIES
              </span>
              <h2>Find what moves you forward.</h2>
            </div>

            <a href="#opportunities" className="view-all">
              View all opportunities ↗
            </a>
          </div>

          <div className="search-box">
            <span className="search-icon">⌕</span>

            <input
              type="text"
              placeholder="Try “AI internships for 2nd-year CSE students”"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <button onClick={() => setSubmittedSearch(search.trim())}>
              Search opportunities ↗
            </button>
          </div>

          {submittedSearch && (
            <p className="search-result">
              Showing opportunities for: <strong>{submittedSearch}</strong>
            </p>
          )}

          <div className="category-list">
            <button
              className={`category ${selectedCategory === 'All' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('All')}
            >
              All opportunities
            </button>

            <button
              className={`category ${selectedCategory === 'Internship' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('Internship')}
            >
              Internships
            </button>

            <button
              className={`category ${selectedCategory === 'Hackathon' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('Hackathon')}
            >
              Hackathons
            </button>

            <button
              className={`category ${selectedCategory === 'Certification' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('Certification')}
            >
              Certifications
            </button>
          </div>

          {selectedOpportunity && (
            <div className="opportunity-details">
              <h2>{selectedOpportunity.title}</h2>

              <p>
                Organization: {selectedOpportunity.organization || 'Not specified'}
              </p>

              <p>Type: {selectedOpportunity.type}</p>

              <p>
                Description: {selectedOpportunity.description || 'Not available'}
              </p>

              <p>
                Skills required: {formatSkills(selectedOpportunity.skills)}
              </p>

              <p>
                Deadline: {formatDeadline(selectedOpportunity.deadline)}
              </p>

              {selectedOpportunity.apply_url && (
                <p>
                  <a
                    href={selectedOpportunity.apply_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Apply here ↗
                  </a>
                </p>
              )}

              <button
                className="primary-btn"
                onClick={() => setSelectedOpportunity(null)}
              >
                Close details
              </button>
            </div>
          )}

          <div className="opportunity-list">
            {filteredOpportunities.length > 0 ? (
              filteredOpportunities.map((item) => (
                <div className="opportunity-result" key={item.id}>
                  <div>
                    <span className="result-type">{item.type}</span>
                    <h3>{item.title}</h3>

                    <p>
                      Organization: {item.organization || 'Not specified'}
                    </p>

                    <p>Skills: {formatSkills(item.skills)}</p>
                    <p>Deadline: {formatDeadline(item.deadline)}</p>
                  </div>

                  <button
                    className="primary-btn"
                    onClick={() => setSelectedOpportunity(item)}
                  >
                    View details ↗
                  </button>
                </div>
              ))
            ) : (
              <p className="search-result">
                No opportunities found. Try another search or category.
              </p>
            )}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="how-section" id="how-it-works">
          <span className="section-label">A SMARTER WAY TO DISCOVER</span>
          <h2>Less searching. More growing.</h2>

          <div className="how-grid">
            <div className="how-card">
              <span className="step-number">01</span>
              <div className="how-icon">◎</div>
              <h3>Tell us about you</h3>
              <p>
                Share your skills, interests, course, and what
                you want to explore.
              </p>
            </div>

            <div className="how-card">
              <span className="step-number">02</span>
              <div className="how-icon">✦</div>
              <h3>Let AI find your fit</h3>
              <p>
                Get personalized recommendations based on your
                skills and eligibility.
              </p>
            </div>

            <div className="how-card">
              <span className="step-number">03</span>
              <div className="how-icon">↗</div>
              <h3>Take your next step</h3>
              <p>
                Explore verified details, deadlines, and official
                application links.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer id="about">
        <a href="#" className="logo">
          <span className="logo-icon">✦</span>
          Opportunity<span>AI</span>
        </a>

        <p>Discover opportunities. Match your potential.</p>
      </footer>

      {/* FLOATING AI ASSISTANT */}
      <div className="floating-ai-widget">
        {showAiChat && (
          <div className="floating-ai-window">
            <div className="ai-chat-header">
              <div className="ai-chat-brand">
                <span className="ai-icon">✦</span>
                <div>
                  <h3>OpportunityAI Assistant</h3>
                  <p>
                    <span className="ai-status-dot"></span>
                    Gemini AI · Connected
                  </p>
                </div>
              </div>

              <div className="ai-header-actions">
                {aiMessages.length > 0 && (
                  <button
                    type="button"
                    className="ai-clear-button"
                    onClick={clearAIChat}
                    disabled={aiLoading}
                  >
                    Clear
                  </button>
                )}

                <button
                  type="button"
                  className="ai-close-button"
                  onClick={() => setShowAiChat(false)}
                  aria-label="Close chat"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="ai-chat-messages" aria-live="polite">
              {aiMessages.length === 0 ? (
                <div className="ai-welcome-panel">
                  <div className="ai-welcome-icon">✦</div>
                  <h3>What can I help you discover?</h3>
                  <p>
                    Ask about real opportunities in our database,
                    get career guidance, or find skills to build
                    for your next role.
                  </p>

                  <div className="ai-suggestions">
                    {[
                      'Show me available internships',
                      'Are there any hackathons?',
                      'What skills should I learn for AI?',
                      'Find opportunities for a 2nd-year CSE student'
                    ].map((question) => (
                      <button
                        type="button"
                        className="ai-suggestion"
                        key={question}
                        onClick={() => askSuggestedQuestion(question)}
                        disabled={aiLoading}
                      >
                        {question}<span>↗</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                aiMessages.map((message, index) => (
                  <div
                    key={`${message.role}-${index}`}
                    className={`ai-message-row ${message.role}`}
                  >
                    {message.role === 'assistant' && (
                      <span className="ai-message-avatar">✦</span>
                    )}

                    <div className={`ai-message ${message.role}`}>
                      {message.role === 'assistant' ? (
                        <>
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {message.text}
                          </ReactMarkdown>

                          {/* FEEDBACK RATING */}
                          {!message.text.startsWith(
                            'Sorry, I could not connect'
                          ) && (
                            <div className="ai-feedback">
                              {feedbackDrafts[index]?.submitted ? (
                                <p className="ai-feedback-status">
                                  ✓ Thank you for your feedback!
                                </p>
                              ) : (
                                <>
                                  <p className="ai-feedback-question">
                                    Was this answer helpful?
                                  </p>

                                  <div className="ai-feedback-stars">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <button
                                        key={star}
                                        type="button"
                                        className={`ai-star-button ${
                                          star <= (
                                            feedbackDrafts[index]?.rating || 0
                                          )
                                            ? 'selected'
                                            : ''
                                        }`}
                                        onClick={() =>
                                          handleFeedbackChange(
                                            index,
                                            'rating',
                                            star
                                          )
                                        }
                                        disabled={
                                          feedbackDrafts[index]?.submitting
                                        }
                                        aria-label={`${star} star rating`}
                                      >
                                        ★
                                      </button>
                                    ))}
                                  </div>

                                  <input
                                    className="ai-feedback-input"
                                    type="text"
                                    placeholder="Optional feedback..."
                                    value={
                                      feedbackDrafts[index]?.comment || ''
                                    }
                                    onChange={(event) =>
                                      handleFeedbackChange(
                                        index,
                                        'comment',
                                        event.target.value
                                      )
                                    }
                                    disabled={
                                      feedbackDrafts[index]?.submitting
                                    }
                                  />

                                  <button
                                    type="button"
                                    className="ai-feedback-submit"
                                    onClick={() =>
                                      handleFeedbackSubmit(
                                        index,
                                        message.text
                                      )
                                    }
                                    disabled={
                                      !feedbackDrafts[index]?.rating ||
                                      feedbackDrafts[index]?.submitting
                                    }
                                  >
                                    {feedbackDrafts[index]?.submitting
                                      ? 'Submitting...'
                                      : 'Submit feedback'}
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </>
                      ) : (
                        message.text
                      )}
                    </div>
                  </div>
                ))
              )}

              {aiLoading && (
                <div className="ai-message-row assistant">
                  <span className="ai-message-avatar">✦</span>
                  <div
                    className="ai-message assistant ai-typing"
                    aria-label="AI is thinking"
                  >
                    <span></span><span></span><span></span>
                  </div>
                </div>
              )}

              <div ref={aiMessagesEndRef} />
            </div>

            <form className="ai-chat-form" onSubmit={handleAskAI}>
              <input
                type="text"
                placeholder="Ask about internships, hackathons, skills..."
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                disabled={aiLoading}
                aria-label="Ask OpportunityAI a question"
              />

              <button
                type="submit"
                disabled={aiLoading || !aiInput.trim()}
              >
                {aiLoading ? 'Thinking...' : 'Send ↗'}
              </button>
            </form>

            <p className="ai-chat-disclaimer">
              OpportunityAI can make mistakes. Check important details before applying.
            </p>
          </div>
        )}

        <button
          type="button"
          className={`floating-ai-button ${showAiChat ? 'active' : ''}`}
          onClick={() => setShowAiChat((previous) => !previous)}
          aria-label={showAiChat ? 'Close AI assistant' : 'Open AI assistant'}
        >
          {showAiChat ? '×' : '✦'}
        </button>
      </div>
    </div>
  );
}

export default App;
