
import './Login.css';

function Signup({ onClose, onProfile }) {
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
        <h1>Create Account</h1>
        <p>Join OpportunityAI and discover new opportunities.</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onProfile();
          }}
       >
          <label>Full Name</label>
          <input type="text" placeholder="Enter your name" required />

          <label>Email Address</label>
          <input type="email" placeholder="Enter your email" required />

          <label>Password</label>
          <input
            type="password"
            placeholder="Create a password"
            minLength="6"
            required
          />

          <button type="submit">Sign Up</button>
        </form>
      </div>
    </div>
  );
}

export default Signup;
