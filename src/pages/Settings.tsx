import React, { useState } from 'react';
import { FiCheck, FiX, FiEdit3, FiMoon, FiSave, FiSettings, FiSun, FiUser, FiLock, FiShield, FiEye, FiEyeOff, FiKey, FiBarChart2 } from 'react-icons/fi';
import { RiRobot2Line } from 'react-icons/ri';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Navbar from '../components/Navbar';
import './Settings.css';

export default function Settings() {
  const { user, updateUser, changePassword, geminiApiKey, setGeminiApiKey } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [username, setUsername] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [apiKey, setApiKey] = useState(geminiApiKey);
  const [showApiKey, setShowApiKey] = useState(false);

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    try {
      if (!username.trim()) {
        setMessage({ type: 'error', text: 'Username cannot be empty' });
        setIsLoading(false);
        return;
      }

      if (!email.trim() || !email.includes('@')) {
        setMessage({ type: 'error', text: 'Please enter a valid email address' });
        setIsLoading(false);
        return;
      }

      updateUser({ username: username.trim(), email: email.trim() });
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
    } catch {
      setMessage({ type: 'error', text: 'Failed to update profile' });
    }

    setIsLoading(false);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    if (newPassword.length < 6) {
      setMessage({ type: 'error', text: 'New password must be at least 6 characters' });
      setIsLoading(false);
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match' });
      setIsLoading(false);
      return;
    }

    const success = await changePassword(oldPassword, newPassword);

    if (success) {
      setMessage({ type: 'success', text: 'Password changed successfully!' });
      setOldPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setShowPasswordForm(false);
    } else {
      setMessage({ type: 'error', text: 'Current password is incorrect' });
    }

    setIsLoading(false);
  };

  return (
    <div className="settings-page">
      <Navbar />

      <div className="settings-content">
        <div className="settings-header">
          <h1><FiSettings /> Settings</h1>
          <p>Manage your account settings and preferences</p>
        </div>

        {message && (
          <div className={`settings-message ${message.type}`}>
            {message.type === 'success' ? <FiCheck /> : <FiX />} {message.text}
          </div>
        )}

        {/* Profile Section */}
        <div className="settings-section">
          <div className="settings-section-header">
            <span className="settings-section-icon"><FiUser /></span>
            <h2>Profile Information</h2>
          </div>
          <div className="settings-section-body">
            <div className="account-info">
              <div className="account-avatar">
                {user ? getInitials(user.username) : '?'}
              </div>
              <div className="account-details">
                <h3>{user?.username || 'User'}</h3>
                <p>{user?.email || 'No email'}</p>
              </div>
            </div>

            <form onSubmit={handleProfileUpdate}>
              <div className="settings-form-group">
                <label htmlFor="username">Username</label>
                <input
                  type="text"
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                />
              </div>

              <div className="settings-form-group">
                <label htmlFor="email">Email Address</label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                />
              </div>

              <div className="btn-group">
                <button
                  type="submit"
                  className="settings-btn settings-btn-primary"
                  disabled={isLoading}
                >
                  {isLoading ? 'Saving...' : <><FiSave /> Save Changes</>}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Security Section */}
        <div className="settings-section">
          <div className="settings-section-header">
            <span className="settings-section-icon"><FiLock /></span>
            <h2>Security</h2>
          </div>
          <div className="settings-section-body">
            <div className="settings-row">
              <div className="settings-row-info">
                <h3>Password</h3>
                <p>Change your account password</p>
              </div>
              {!showPasswordForm && (
                <button
                  className="settings-btn settings-btn-secondary"
                  onClick={() => setShowPasswordForm(true)}
                >
                  Change Password
                </button>
              )}
            </div>

            {showPasswordForm && (
              <form className="password-form" onSubmit={handlePasswordChange}>
                <div className="settings-form-group">
                  <label htmlFor="oldPassword">Current Password</label>
                  <input
                    type="password"
                    id="oldPassword"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    placeholder="Enter current password"
                    required
                  />
                </div>

                <div className="settings-form-group">
                  <label htmlFor="newPassword">New Password</label>
                  <input
                    type="password"
                    id="newPassword"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    required
                  />
                  <p className="form-help">Must be at least 6 characters</p>
                </div>

                <div className="settings-form-group">
                  <label htmlFor="confirmNewPassword">Confirm New Password</label>
                  <input
                    type="password"
                    id="confirmNewPassword"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Confirm new password"
                    required
                  />
                </div>

                <div className="btn-group">
                  <button
                    type="submit"
                    className="settings-btn settings-btn-primary"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Updating...' : <><FiShield /> Update Password</>}
                  </button>
                  <button
                    type="button"
                    className="settings-btn settings-btn-secondary"
                    onClick={() => {
                      setShowPasswordForm(false);
                      setOldPassword('');
                      setNewPassword('');
                      setConfirmNewPassword('');
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Appearance Section */}
        <div className="settings-section">
          <div className="settings-section-header">
            <FiEdit3 />
            <h2>Appearance</h2>
          </div>
          <div className="settings-section-body">
            <div className="settings-row">
              <div className="settings-row-info">
                <h3>Theme</h3>
                <p>Choose between light and dark mode</p>
              </div>
              <div className="theme-switch">
                <button
                  className={`theme-option ${theme === 'light' ? 'active' : ''}`}
                  onClick={() => theme !== 'light' && toggleTheme()}
                >
                  <FiSun /> Light
                </button>
                <button
                  className={`theme-option ${theme === 'dark' ? 'active' : ''}`}
                  onClick={() => theme !== 'dark' && toggleTheme()}
                >
                  <FiMoon /> Dark
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* AI Integration Section */}
        <div className="settings-section">
          <div className="settings-section-header">
            <span className="settings-section-icon"><RiRobot2Line /></span>
            <h2>AI Integration</h2>
          </div>
          <div className="settings-section-body">
            <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              <div className="settings-row-info" style={{ marginBottom: '1rem' }}>
                <h3>Google Gemini API Key</h3>
                <p>Required for AI-powered floor plan analysis from images</p>
              </div>
              <div className="api-key-input-wrapper">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter your Gemini API key..."
                  className="api-key-input"
                />
                <button
                  type="button"
                  className="api-key-toggle"
                  onClick={() => setShowApiKey(!showApiKey)}
                >
                  {showApiKey ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
              <div className="btn-group" style={{ marginTop: '1rem' }}>
                <button
                  className="settings-btn settings-btn-primary"
                  onClick={() => {
                    setGeminiApiKey(apiKey);
                    setMessage({ type: 'success', text: 'API key saved successfully!' });
                  }}
                >
                  <FiSave /> Save API Key
                </button>
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="settings-btn settings-btn-secondary"
                >
                  <FiKey /> Get API Key
                </a>
              </div>
              <p className="form-help" style={{ marginTop: '0.5rem' }}>
                Get your free API key from Google AI Studio. The key is stored locally and never sent to our servers.
              </p>
            </div>
          </div>
        </div>

        {/* Account Section */}
        <div className="settings-section">
          <div className="settings-section-header">
            <span className="settings-section-icon"><FiBarChart2 /></span>
            <h2>Account Information</h2>
          </div>
          <div className="settings-section-body">
            <div className="settings-row">
              <div className="settings-row-info">
                <h3>Account ID</h3>
                <p style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                  {user?.id || 'N/A'}
                </p>
              </div>
            </div>
            <div className="settings-row">
              <div className="settings-row-info">
                <h3>Member Since</h3>
                <p>
                  {user?.createdAt
                    ? new Date(user.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })
                    : 'N/A'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
