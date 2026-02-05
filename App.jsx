import React, { useState, useEffect } from "react";
import axios from "axios";

const API_BASE = "http://localhost:5001/api";

function App() {
  const [userInfo, setUserInfo] = useState(null);
  const [idTokenData, setIdTokenData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Check for callback on component mount
  useEffect(() => {
    const handleCallback = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const code = urlParams.get("code");
      const state = urlParams.get("state");
      const error = urlParams.get("error");

      // Handle authorization errors
      if (error) {
        setError(
          `Authorization failed: ${error} - ${urlParams.get(
            "error_description"
          )}`
        );
        return;
      }

      if (code && state) {
        setLoading(true);
        try {
          // Exchange code for tokens
          const tokenResponse = await axios.post(`${API_BASE}/auth/token`, {
            code,
            state,
          });

          const { access_token, id_token } = tokenResponse.data;

          // Get user info
          const userResponse = await axios.post(`${API_BASE}/auth/userinfo`, {
            accessToken: access_token,
            idToken: id_token,
          });

          setUserInfo(userResponse.data);

          // Decode ID token for additional claims
          if (id_token) {
            const idTokenResponse = await axios.post(
              `${API_BASE}/auth/decode-id-token`,
              {
                idToken: id_token,
              }
            );
            setIdTokenData(idTokenResponse.data);
          }

          // Clean URL
          window.history.replaceState(
            {},
            document.title,
            window.location.pathname
          );
        } catch (err) {
          const errorMessage =
            err.response?.data?.error ||
            err.response?.data?.details ||
            "Authentication failed";
          setError(errorMessage);
        } finally {
          setLoading(false);
        }
      }
    };

    handleCallback();
  }, []);

  const initiateLogin = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await axios.get(`${API_BASE}/auth/initiate`);
      // Store state in sessionStorage for verification
      sessionStorage.setItem("oauth_state", response.data.state);
      window.location.href = response.data.authUrl;
    } catch (err) {
      setError("Failed to initiate login");
      setLoading(false);
    }
  };

  const logout = () => {
    setUserInfo(null);
    setIdTokenData(null);
    setError("");
    sessionStorage.removeItem("oauth_state");
  };

  const renderUserField = (field) => {
    if (typeof field === "object" && field !== null) {
      // Multi-language field
      return (
        <div>
          {Object.entries(field).map(([lang, value]) => (
            <div key={lang}>
              <strong>{lang}:</strong> {value}
            </div>
          ))}
        </div>
      );
    }
    return field;
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading">
          <h2>Authenticating with eSignet...</h2>
          <p>Please wait while we process your login.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>VeriFayda 2.0 eSignet Integration</h1>

      {error && (
        <div className="error">
          <h3>Error</h3>
          <p>{error}</p>
          <button onClick={() => setError("")}>Dismiss</button>
        </div>
      )}

      {userInfo ? (
        <div className="user-info">
          <h2>Authentication Successful! 🎉</h2>

          <div className="user-details">
            <h3>User Information</h3>
            {Object.entries(userInfo).map(([key, value]) => (
              <div key={key} className="user-field">
                <strong>{key}:</strong> {renderUserField(value)}
              </div>
            ))}
          </div>

          {idTokenData && (
            <div className="id-token-info">
              <h3>ID Token Claims</h3>
              <pre>{JSON.stringify(idTokenData.payload, null, 2)}</pre>
            </div>
          )}

          <button onClick={logout} className="logout-btn">
            Logout
          </button>
        </div>
      ) : (
        <div className="login-section">
          <div className="welcome">
            <h2>Welcome to eSignet Demo</h2>
            <p>Authenticate securely using VeriFayda 2.0 eSignet</p>
          </div>
          <button
            onClick={initiateLogin}
            className="login-btn"
            disabled={loading}
          >
            {loading ? "Redirecting..." : "Login with eSignet"}
          </button>

          <div className="features">
            <h4>Features:</h4>
            <ul>
              <li>Secure OIDC with PKCE</li>
              <li>Multi-language KYC support</li>
              <li>Biometric authentication options</li>
              <li>Compliant with VeriFayda 2.0 standards</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
