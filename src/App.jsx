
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
  const [user, setUser] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [showLogin, setShowLogin] = useState(false);
  const [showSignup, setShowSignup] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const [isPasswordRecovery, setIsPasswordRecovery] = useState(
    () => window.location.hash.includes('type=recovery')
  );

  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedOpportunity, setSelectedOpportunity] = useState(null);
  const [opportunities, setOpportunities] = useState([]);

  const [aiInput, setAiInput] = useState('');
  const [aiMessages, setAiMessages] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [showAiChat, setShowAiChat] = useState(false);
  const [feedbackDrafts, setFeedbackDrafts] = useState({});

  const aiMessagesEndRef = useRef(null);

  // Load the student's saved profile
  const fetchStudentProfile = async (currentUser) => {
    if (!currentUser) {
      setStudentProfile(null);
      return null;
    }

    const { data, error } = await supabase
      .from('student_profiles')
      .select('*')
      .eq('user_id', currentUser.id)
      .maybeSingle();

    if (error) {
      console.error('Profile loading failed:', error.message);
      return null;
    }

    setStudentProfile(data);
    return data;
  };

  // Restore login session and listen for authentication changes
  useEffect(() => {
    let mounted = true;

    const initializeSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        console.error('Session loading failed:', error.message);
      }

      if (!mounted) return;

      const currentUser = data.session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        await fetchStudentProfile(currentUser);
      }

      if (mounted) {
        setAuthLoading(false);
      }
    };

    initializeSession();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }

      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (!currentUser) {
        setStudentProfile(null);
        setShowProfile(false);
        setAuthLoading(false);
      } else {
        setAuthLoading(true);

        Promise.resolve().then(async () => {
          await fetchStudentProfile(currentUser);

          if (mounted) {
            setAuthLoading(false);
          }
        });
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Automatically open the profile form for a first-time student
  useEffect(() => {
    if (user && !authLoading && !studentProfile) {
      setShowProfile(true);
    }
  }, [user, authLoading, studentProfile]);

  // Load opportunities
  useEffect(() => {
    testBackend().catch((error) => {
      console.error('Backend connection failed:', error);
    });

    const loadOpportunities = async () => {
      const data = await getOpportunities();
      setOpportunities(data || []);
    };

    loadOpportunities();
  }, []);

  // Keep latest chatbot message visible
  useEffect(() => {
    aiMessagesEndRef.current?.scrollIntoView({
      behavior: 'smooth'
    });
  }, [aiMessages, aiLoading, showAiChat]);

  // Format skills
  const formatSkills = (skills) => {
    if (Array.isArray(skills)) {
      return skills.join(', ');
    }

    return skills || 'Not specified';
  };

  // Format deadline
  const formatDeadline = (deadline) => {
    if (!deadline) return 'Not specified';

    const date = new Date(deadline + 'T00:00:00');

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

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

  const handleAskAI = async (event) => {
    event.preventDefault();

    if (!aiInput.trim() || aiLoading) return;

    await sendAIMessage(aiInput);
  };

  const askSuggestedQuestion = (question) => {
    if (aiLoading) return;
    sendAIMessage(question);
  };

  // Update feedback
  const handleFeedbackChange = (index, field, value) => {
    setFeedbackDrafts((previous) => ({
      ...previous,
      [index]: {
        ...previous[index],
        [field]: value
      }
    }));
  };

  // Submit AI feedback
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

  const clearAIChat = () => {
    setAiMessages([]);
    setFeedbackDrafts({});
  };

  // Search and category filtering
  const filteredOpportunities = opportunities.filter((item) => {
    const matchesSearch = (
      `${item.title} ${item.type} ${formatSkills(item.skills)}`
    ).toLowerCase().includes(submittedSearch.toLowerCase());

    const matchesCategory =
      selectedCategory === 'All' ||
      item.type === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Prioritize opportunities matching student skills and interests
  const recommendedOpportunities = [...filteredOpportunities].sort(
    (a, b) => {
      const studentKeywords = [
        studentProfile?.skills,
        studentProfile?.areas_of_interest,
        studentProfile?.course
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .split(/[,\s]+/)
        .filter((word) => word.length > 2);

      const getScore = (item) => {
        const opportunityText = [
          item.title,
          item.type,
          formatSkills(item.skills),
          item.description
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        return studentKeywords.reduce(
          (score, keyword) =>
            score + (opportunityText.includes(keyword) ? 1 : 0),
          0
        );
      };

      return getScore(b) - getScore(a);
    }
  );

  // Login handler
  const handleLogin = async (loggedInUser) => {
    setUser(loggedInUser);
    setShowLogin(false);
    setAuthLoading(true);

    const profile = await fetchStudentProfile(loggedInUser);

    setAuthLoading(false);

    if (profile) {
      setShowProfile(false);
    } else {
      setShowProfile(true);
    }
  };

  // Signup handler
  const handleSignup = (newUser) => {
    setUser(newUser);
    setShowSignup(false);
    setStudentProfile(null);
    setShowProfile(true);
  };

  // Profile completion or update
  const handleProfileComplete = (updatedProfile) => {
    setStudentProfile(updatedProfile);
    setShowProfile(false);
  };

  // Logout
  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert('Unable to log out. Please try again.');
      return;
    }

    setUser(null);
    setStudentProfile(null);
    setShowProfile(false);
    setShowAiChat(false);
    setAiMessages([]);
    setSearch('');
    setSubmittedSearch('');
    setSelectedCategory('All');
  };

  // Password recovery
  if (isPasswordRecovery) {
    return <ResetPassword />;
  }

  // Loading screen
  if (authLoading) {
    return (
      <div className="auth-loading-screen">
        <div className="auth-loading-logo">
          ✦ Opportunity<span>AI</span>
        </div>
        <p>Preparing your student experience...</p>
      </div>
    );
  }

  // Login-first welcome screen
  if (!user) {
    return (
      <div className="auth-gate">
        {showLogin && (
          <Login
            onClose={() => setShowLogin(false)}
            onSignup={() => {
              setShowLogin(false);
              setShowSignup(true);
            }}
            onLogin={handleLogin}
          />
        )}

        {showSignup && (
          <Signup
            onClose={() => setShowSignup(false)}
            onProfile={handleSignup}
          />
        )}

        <nav className="navbar auth-gate-navbar">
          <a href="#" className="logo">
            <span className="logo-icon">✦</span>
            Opportunity<span>AI</span>
          </a>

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

        <main className="auth-gate-content">
          <div className="auth-gate-copy">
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
                onClick={() => setShowSignup(true)}
              >
                Create your account ↗
              </button>

              <button
                className="secondary-btn"
                onClick={() => setShowLogin(true)}
              >
                Already registered? Log in
              </button>
            </div>

            <div className="hero-note">
              <span>✦</span>
              Personalized for students. Powered by AI.
            </div>
          </div>

          <div className="auth-gate-preview">
            <div className="preview-card">
              <div className="preview-header">
                <div>
                  <span className="preview-label">
                    YOUR DISCOVERIES
                  </span>
                  <h3>Made for your future</h3>
                </div>
                <span className="preview-sparkle">✦</span>
              </div>

              {[
                ['AI / ML Internship', 'Internship', '94%'],
                ['Buildathon 2026', 'Hackathon', '89%'],
                ['Python Certification', 'Certification', '86%']
              ].map(([title, type, score]) => (
                <div className="match-card" key={title}>
                  <div className="opportunity-icon purple-icon">
                    ✦
                  </div>
                  <div className="opportunity-info">
                    <h4>{title}</h4>
                    <p>{type}</p>
                  </div>
                  <div className="match-score">
                    <strong>{score}</strong>
                    <span>match</span>
                  </div>
                </div>
              ))}

              <div className="preview-footer">
                <span className="footer-sparkle">✦</span>
                <span>Recommendations tailored to you</span>
              </div>
            </div>
          </div>
        </main>

        <footer className="auth-gate-footer">
          <p>Discover opportunities. Match your potential.</p>
        </footer>
      </div>
    );
  }

  // First-time student profile form or profile editing
  if (showProfile || !studentProfile) {
    return (
      <StudentProfile
        user={user}
        existingProfile={studentProfile}
        onComplete={handleProfileComplete}
      />
    );
  }

  // Main student dashboard
  return (
    <div className="app student-dashboard">
      {showLogin && (
        <Login
          onClose={() => setShowLogin(false)}
          onSignup={() => {
            setShowLogin(false);
            setShowSignup(true);
          }}
          onLogin={handleLogin}
        />
      )}

      {showSignup && (
        <Signup
          onClose={() => setShowSignup(false)}
          onProfile={handleSignup}
        />
      )}

      <nav className="navbar">
        <a href="#" className="logo">
          <span className="logo-icon">✦</span>
          Opportunity<span>AI</span>
        </a>

        <div className="nav-links">
          <a href="#dashboard">Dashboard</a>
          <a href="#opportunities">Opportunities</a>
          <a href="#student-assistant">AI Assistant</a>
        </div>

        <div className="nav-actions">
          <button
            className="login-btn"
            onClick={() => setShowProfile(true)}
          >
            My Profile
          </button>

          <button
            className="nav-cta"
            onClick={handleLogout}
          >
            Log out
          </button>
        </div>
      </nav>

      <main>
        {/* PERSONALIZED DASHBOARD */}
        <section
          id="dashboard"
          className="student-welcome-section"
        >
          <div className="student-welcome-content">
            <span className="section-label">
              YOUR PERSONALIZED SPACE
            </span>

            <h1>
              Welcome back,{' '}
              <span>
                {studentProfile.full_name?.split(' ')[0] || 'Student'}
              </span>!
            </h1>

            <p>
              Your next opportunity is waiting. Explore opportunities
              selected around your skills and interests.
            </p>

            <button
              className="primary-btn"
              onClick={() =>
                document.getElementById('opportunities')?.scrollIntoView({
                  behavior: 'smooth'
                })
              }
            >
              Explore opportunities ↗
            </button>
          </div>

          <div className="student-profile-summary">
            <div className="student-avatar">
              {studentProfile.full_name?.charAt(0)?.toUpperCase() || 'S'}
            </div>

            <h2>{studentProfile.full_name}</h2>
            <p>{studentProfile.college_name}</p>

            <div className="student-detail-line">
              <span>Course</span>
              <strong>{studentProfile.course}</strong>
            </div>

            <div className="student-detail-line">
              <span>Academic year</span>
              <strong>{studentProfile.current_year}</strong>
            </div>

            <div className="student-profile-tags">
              <span>Skills</span>
              <p>{studentProfile.skills}</p>
            </div>

            <div className="student-profile-tags">
              <span>Interests</span>
              <p>{studentProfile.areas_of_interest}</p>
            </div>

            <button
              className="secondary-btn"
              onClick={() => setShowProfile(true)}
            >
              Edit my profile
            </button>
          </div>
        </section>

        {/* DASHBOARD QUICK INFORMATION */}
        <section className="student-stats-section">
          <div className="student-stat-card">
            <span>✦</span>
            <div>
              <strong>{opportunities.length}</strong>
              <p>Available opportunities</p>
            </div>
          </div>

          <div className="student-stat-card">
            <span>◎</span>
            <div>
              <strong>{filteredOpportunities.length}</strong>
              <p>Matching results</p>
            </div>
          </div>

          <div className="student-stat-card">
            <span>⌘</span>
            <div>
              <strong>{studentProfile.current_year}</strong>
              <p>Your academic year</p>
            </div>
          </div>
        </section>

        {/* OPPORTUNITIES */}
        <section className="explore-section" id="opportunities">
          <div className="section-heading">
            <div>
              <span className="section-label">
                RECOMMENDED FOR YOU
              </span>
              <h2>Find what moves you forward.</h2>
            </div>
          </div>

          <div className="search-box">
            <span className="search-icon">⌕</span>

            <input
              type="text"
              placeholder="Search internships, hackathons, certifications..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <button
              onClick={() => setSubmittedSearch(search.trim())}
            >
              Search ↗
            </button>
          </div>

          {submittedSearch && (
            <p className="search-result">
              Showing opportunities for:{' '}
              <strong>{submittedSearch}</strong>
            </p>
          )}

          <div className="category-list">
            {[
              ['All', 'All opportunities'],
              ['Internship', 'Internships'],
              ['Hackathon', 'Hackathons'],
              ['Certification', 'Certifications']
            ].map(([value, label]) => (
              <button
                key={value}
                className={`category ${
                  selectedCategory === value ? 'active' : ''
                }`}
                onClick={() => setSelectedCategory(value)}
              >
                {label}
              </button>
            ))}
          </div>

          {selectedOpportunity && (
            <div className="opportunity-details">
              <h2>{selectedOpportunity.title}</h2>

              <p>
                Organization:{' '}
                {selectedOpportunity.organization || 'Not specified'}
              </p>

              <p>Type: {selectedOpportunity.type}</p>

              <p>
                Description:{' '}
                {selectedOpportunity.description || 'Not available'}
              </p>

              <p>
                Skills required:{' '}
                {formatSkills(selectedOpportunity.skills)}
              </p>

              <p>
                Deadline:{' '}
                {formatDeadline(selectedOpportunity.deadline)}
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
            {recommendedOpportunities.length > 0 ? (
              recommendedOpportunities.map((item) => (
                <div className="opportunity-result" key={item.id}>
                  <div>
                    <span className="result-type">{item.type}</span>
                    <h3>{item.title}</h3>

                    <p>
                      Organization:{' '}
                      {item.organization || 'Not specified'}
                    </p>

                    <p>Skills: {formatSkills(item.skills)}</p>

                    <p>
                      Deadline: {formatDeadline(item.deadline)}
                    </p>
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

        {/* AI ASSISTANT INTRODUCTION */}
        <section
          className="how-section"
          id="student-assistant"
        >
          <span className="section-label">
            YOUR AI CAREER COMPANION
          </span>

          <h2>Need help finding your next step?</h2>

          <p>
            Ask OpportunityAI about internships, hackathons, certifications,
            career paths, or the skills you should develop.
          </p>

          <button
            className="primary-btn"
            onClick={() => setShowAiChat(true)}
          >
            Chat with OpportunityAI ↗
          </button>
        </section>
      </main>

      <footer id="about">
        <a href="#" className="logo">
          <span className="logo-icon">✦</span>
          Opportunity<span>AI</span>
        </a>

        <p>Discover opportunities. Match your potential.</p>

        <button
          className="login-btn"
          onClick={handleLogout}
        >
          Log out
        </button>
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
                    Ask about opportunities, get career guidance,
                    or find skills to build for your next role.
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
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              )}

              <div ref={aiMessagesEndRef} />
            </div>

            <form
              className="ai-chat-form"
              onSubmit={handleAskAI}
            >
              <input
                type="text"
                placeholder="Ask about internships, hackathons, skills..."
                value={aiInput}
                onChange={(event) => setAiInput(event.target.value)}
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
          className={`floating-ai-button ${
            showAiChat ? 'active' : ''
          }`}
          onClick={() => setShowAiChat((previous) => !previous)}
          aria-label={
            showAiChat ? 'Close AI assistant' : 'Open AI assistant'
          }
        >
          {showAiChat ? '×' : '✦'}
        </button>
      </div>
    </div>
  );
}

export default App;
