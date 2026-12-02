import './Login.css';

function Login({ onClose, onSignup }) {
  return (
    <div className="login-page">
      <div className="login-card">
        <button
          type="button"
          className="close-login"
          onClick={onClose}
        >
          ✕
        </button>
        <h1>Welcome Back!</h1>
        <p>Sign in to explore opportunities made for you.</p>

        <form>
          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            required
            minLength="6"
          />

          <button type="submit">Login</button>
        </form>

        <p className="signup-text">
          Don't have an account?{' '}
          <a 
            href="#" 
            onClick={(e) => {
              e.preventDefault();
              onSignup();
            }}
          >
            Sign up
          </a>
        </p>
      </div>
    </div>
  );
}

export default Login;