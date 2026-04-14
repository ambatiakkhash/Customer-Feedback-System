import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaEnvelope, FaLock, FaComments, FaChartLine, FaLightbulb } from 'react-icons/fa';
import API from '../api';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errorMessage, setErrorMessage] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();
        setErrorMessage(''); // Clear previous errors
        try {
            const res = await API.post('/auth/login', { email, password });
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('role', res.data.user.role);
            localStorage.setItem('userId', res.data.user.id);
            localStorage.setItem('username', res.data.user.username);
            localStorage.setItem('email', res.data.user.email);
            localStorage.setItem('createdAt', res.data.user.createdAt);
            window.location.href = '/';
        } catch (error) {
            setErrorMessage(error.response?.data?.error || 'Login failed. Please check your credentials.');
        }
    };

    return (
        <div className="auth-wrapper">
            <style>{`
                /* Global Wrapper */
                .auth-wrapper { 
                    display: flex; 
                    width: 100vw; 
                    min-height: 100vh; 
                    background: #ffffff; 
                    font-family: 'Inter', sans-serif;
                }

                /* Left Side: Gradient Info Panel */
                .auth-gradient-panel { 
                    flex: 1.2; 
                    background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); 
                    color: white; 
                    display: flex; 
                    flex-direction: column; 
                    justify-content: center; 
                    padding: 60px; 
                }
                .auth-gradient-panel h1 { 
                    font-size: 3rem; 
                    margin-bottom: 20px; 
                    font-weight: 700;
                    line-height: 1.2;
                }
                .auth-gradient-panel p { 
                    font-size: 1.1rem; 
                    color: #dbeafe; 
                    margin-bottom: 40px; 
                    line-height: 1.6;
                }
                .feature-list {
                    list-style: none;
                    padding: 0;
                }
                .feature-list li {
                    display: flex;
                    align-items: center;
                    gap: 15px;
                    margin-bottom: 20px;
                    font-size: 1.05rem;
                    color: #eff6ff;
                }
                .feature-icon {
                    background: rgba(255, 255, 255, 0.2);
                    padding: 10px;
                    border-radius: 8px;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                }

                /* Right Side: Login Form */
                .auth-form-container { 
                    flex: 1; 
                    display: flex; 
                    flex-direction: column; 
                    justify-content: center; 
                    align-items: center; 
                    padding: 40px; 
                    background: #ffffff; 
                }
                .auth-box { 
                    width: 100%; 
                    max-width: 400px; 
                }
                .auth-box h2 { 
                    font-size: 2rem; 
                    color: #1e3a8a; 
                    margin-bottom: 10px; 
                }
                .auth-box > p { 
                    color: #6b7280; 
                    margin-bottom: 25px; 
                }

                /* Error Message UI */
                .error-message {
                    display: flex;
                    align-items: center;
                    background: #fef2f2;
                    color: #dc2626;
                    border: 1px solid #f87171;
                    padding: 10px 15px;
                    border-radius: 6px;
                    font-size: 0.85rem;
                    font-weight: 500;
                    margin-bottom: 20px;
                }

                /* Input Groups with Icons */
                .input-group { 
                    margin-bottom: 20px; 
                }
                .input-group label { 
                    display: block; 
                    font-size: 0.9rem; 
                    font-weight: 600; 
                    color: #374151; 
                    margin-bottom: 8px; 
                }
                .input-wrapper {
                    position: relative;
                    display: flex;
                    align-items: center;
                }
                .input-icon {
                    position: absolute;
                    left: 14px;
                    color: #9ca3af;
                    font-size: 1.1rem;
                }
                .input-wrapper input { 
                    width: 100%; 
                    padding: 14px 14px 14px 42px; 
                    border: 1px solid #d1d5db; 
                    border-radius: 8px; 
                    font-size: 1rem; 
                    outline: none; 
                    transition: all 0.3s ease; 
                    background: #f9fafb;
                }
                .input-wrapper input:focus { 
                    border-color: #3b82f6; 
                    background: #ffffff;
                    box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1); 
                }

                /* Buttons & Footer */
                .btn-submit { 
                    width: 100%; 
                    padding: 14px; 
                    background: #2563eb; 
                    color: white; 
                    font-size: 1rem; 
                    font-weight: 600; 
                    border: none; 
                    border-radius: 8px; 
                    cursor: pointer; 
                    transition: background 0.3s; 
                    margin-top: 10px;
                }
                .btn-submit:hover { 
                    background: #1d4ed8; 
                }
                .auth-footer { 
                    margin-top: 25px; 
                    text-align: center; 
                    color: #6b7280; 
                    font-size: 0.95rem;
                }
                .auth-footer a { 
                    color: #2563eb; 
                    text-decoration: none; 
                    font-weight: 600; 
                    transition: color 0.3s;
                }
                .auth-footer a:hover {
                    color: #1e3a8a;
                }

                /* Mobile Responsiveness */
                @media (max-width: 900px) {
                    .auth-wrapper {
                        flex-direction: column;
                    }
                    .auth-gradient-panel {
                        flex: none;
                        padding: 40px 20px;
                        text-align: center;
                    }
                    .auth-gradient-panel h1 {
                        font-size: 2.2rem;
                    }
                    .feature-list {
                        display: none; /* Hide list on small screens to save space */
                    }
                    .auth-form-container {
                        padding: 40px 20px;
                        align-items: flex-start;
                    }
                }
            `}</style>

            {/* Left Side - Blue Gradient Matter */}
            <div className="auth-gradient-panel">
                <h1>Customer Feedback Portal</h1>
                <p>Join our community to help shape the future of our products. Your insights and ideas matter to us.</p>
                
                <ul className="feature-list">
                    <li>
                        <div className="feature-icon"><FaLightbulb /></div>
                        Submit new feature requests
                    </li>
                    <li>
                        <div className="feature-icon"><FaComments /></div>
                        Share bugs and general feedback
                    </li>
                    <li>
                        <div className="feature-icon"><FaChartLine /></div>
                        Upvote community ideas
                    </li>
                </ul>
            </div>

            {/* Right Side - Form */}
            <div className="auth-form-container">
                <div className="auth-box">
                    <h2>Welcome Back</h2>
                    <p>Please enter your details to sign in.</p>

                    {/* Clean, small-font Error Message */}
                    {errorMessage && (
                        <div className="error-message">
                            {errorMessage}
                        </div>
                    )}

                    <form onSubmit={handleLogin}>
                        <div className="input-group">
                            <label>Email Address</label>
                            <div className="input-wrapper">
                                <FaEnvelope className="input-icon" />
                                <input 
                                    type="email" 
                                    placeholder="Enter your email" 
                                    onChange={e => setEmail(e.target.value)} 
                                    required 
                                />
                            </div>
                        </div>

                        <div className="input-group">
                            <label>Password</label>
                            <div className="input-wrapper">
                                <FaLock className="input-icon" />
                                <input 
                                    type="password" 
                                    placeholder="••••••••" 
                                    onChange={e => setPassword(e.target.value)} 
                                    required 
                                />
                            </div>
                        </div>

                        <button type="submit" className="btn-submit">Sign In</button>
                    </form>

                    <div className="auth-footer">
                        Don't have an account? <Link to="/signup">Sign up here</Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;