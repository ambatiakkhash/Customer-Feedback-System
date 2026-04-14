import React, { useEffect, useState } from 'react';
import { FaHome, FaListAlt, FaUserAlt, FaPlus, FaSignOutAlt, FaRegLightbulb, FaThumbsUp, FaChartBar, FaUsers, FaClipboardList, FaCheckCircle, FaClipboardCheck, FaHourglassHalf, FaTrash, FaEye, FaTimes, FaUserFriends } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import toast, { Toaster } from 'react-hot-toast';
import API from '../api';

const Dashboard = () => {
    // Shared Data States
    const [features, setFeatures] = useState([]);
    const [usersList, setUsersList] = useState([]); 
    const [myVotes, setMyVotes] = useState([]); 
    const [stats, setStats] = useState({ totalUsers: 0, totalRequests: 0, pendingRequests: 0 });
    
    // Admin Voters Panel State
    const [votersPanel, setVotersPanel] = useState({ isOpen: false, featureTitle: '', voters: [], loading: false });

    // Form States
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('Feature Request');
    
    // User Context
    const userRole = localStorage.getItem('role') || 'user';
    const userId = localStorage.getItem('userId');
    const username = localStorage.getItem('username') || 'Guest';
    const email = localStorage.getItem('email') || 'N/A';
    const createdAt = localStorage.getItem('createdAt') || new Date().toISOString();

    // View Routing
    const [currentView, setCurrentView] = useState(userRole === 'admin' ? 'admin-home' : 'user-home');
    const [activeFilter, setActiveFilter] = useState('all'); 

    const fetchData = async () => {
        try {
            const res = await API.get('/features');
            setFeatures(res.data);

            if (userRole === 'user') {
                const voteRes = await API.get('/my-votes');
                setMyVotes(voteRes.data);
            }

            if (userRole === 'admin') {
                const statRes = await API.get('/stats');
                setStats(statRes.data);
                const usersRes = await API.get('/users');
                setUsersList(usersRes.data);
            }
        } catch (error) { 
            toast.error("Error fetching data.", { id: 'fetch-err' }); 
        }
    };

    useEffect(() => { fetchData(); }, []);

    // Action Handlers
    const submitFeature = async (e) => {
        e.preventDefault();
        const loadingToast = toast.loading('Submitting request...');
        try {
            await API.post('/features', { title, description, category });
            setTitle(''); setDescription(''); setCategory('Feature Request');
            fetchData();
            setCurrentView('user-home'); 
            toast.success('Request submitted successfully!', { id: loadingToast });
        } catch (error) { 
            toast.error(error.response?.data?.error || 'Error submitting feature.', { id: loadingToast });
        }
    };

    const toggleVote = async (id) => {
        if (userRole === 'admin') return; 
        const isCurrentlyVoted = myVotes.includes(id);

        // Optimistic UI update
        if (isCurrentlyVoted) {
            setMyVotes(myVotes.filter(vId => vId !== id));
        } else {
            setMyVotes([...myVotes, id]);
        }

        try {
            const res = await API.post(`/features/${id}/vote`);
            fetchData(); // Sync counts with DB
            
            if (res.data.message === 'Voted') {
                toast.success('Upvoted!', { icon: '🚀', style: { borderRadius: '8px', background: '#2563eb', color: '#fff' } });
            } else {
                toast('Vote removed.', { icon: '🗑️', style: { borderRadius: '8px', background: '#f1f5f9', color: '#334155' } });
            }
        } catch (error) { 
            fetchData(); // Revert if failed
            toast.error('Voting action failed.', { id: 'vote-err' }); 
        }
    };

    const updateStatus = async (id, newStatus) => {
        try {
            await API.put(`/features/${id}/status`, { status: newStatus });
            fetchData();
            toast.success('Status updated!', { id: 'status-update' });
        } catch (error) { 
            toast.error('Failed to update status.', { id: 'status-update-err' }); 
        }
    };

    const deleteFeature = async (id) => {
        if (!window.confirm('Are you sure you want to permanently delete this request?')) return;
        try {
            await API.delete(`/features/${id}`);
            fetchData();
            toast.success('Request deleted.');
        } catch (error) { toast.error('Failed to delete request.'); }
    };

    const deleteUser = async (id) => {
        if (!window.confirm('Are you sure you want to completely remove this user?')) return;
        try {
            await API.delete(`/users/${id}`);
            fetchData();
            toast.success('User removed.');
        } catch (error) { toast.error('Failed to remove user.'); }
    };

    const openVotersPanel = async (feature) => {
        setVotersPanel({ isOpen: true, featureTitle: feature.title, voters: [], loading: true });
        try {
            const res = await API.get(`/features/${feature._id}/voters`);
            setVotersPanel({ isOpen: true, featureTitle: feature.title, voters: res.data, loading: false });
        } catch (error) {
            toast.error('Failed to fetch voters list.');
            setVotersPanel(prev => ({ ...prev, loading: false }));
        }
    };

    const handleLogout = () => {
        localStorage.clear();
        window.location.href = '/login';
    };

    // Filter Logic
    const getFilteredFeatures = () => {
        let list = [...features];
        if (currentView === 'user-home') list = list.filter(f => f.createdBy?._id === userId);
        
        if (activeFilter === 'top') list.sort((a, b) => b.votes - a.votes);
        else if (activeFilter === 'recent') list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        else if (['pending', 'reviewed', 'implemented'].includes(activeFilter)) list = list.filter(f => f.status === activeFilter);
        
        return list;
    };

    const displayedFeatures = getFilteredFeatures();

    // User Personal Stats
    const userFeatures = features.filter(f => f.createdBy?._id === userId);
    const userStats = {
        total: userFeatures.length,
        pending: userFeatures.filter(f => f.status === 'pending').length,
        reviewed: userFeatures.filter(f => f.status !== 'pending').length,
    };

    // Organized Team Details Table Component
    const renderTeamTable = () => (
        <div style={{ marginTop: '50px', paddingBottom: '20px' }}>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '1.4rem', color: '#1e3a8a', margin: '0 0 8px 0', fontWeight: '800' }}>Customer FeedBack System</h3>
                <span style={{ display: 'inline-block', background: '#eff6ff', color: '#2563eb', padding: '6px 16px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: '700', border: '1px solid #bfdbfe', letterSpacing: '0.5px' }}>
                    GROUP NUMBER: 9
                </span>
            </div>
            <div className="users-table-container" style={{ maxWidth: '600px', margin: '0 auto', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                <table className="users-table">
                    <thead>
                        <tr style={{ background: '#f8fafc' }}>
                            <th style={{ width: '80px', textAlign: 'center' }}>S.No</th>
                            <th>Team Member Name</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr><td style={{ textAlign: 'center', fontWeight: '700', color: '#94a3b8' }}>1</td><td style={{ fontWeight: '600' }}>Ambati Akkhash</td></tr>
                        <tr><td style={{ textAlign: 'center', fontWeight: '700', color: '#94a3b8' }}>2</td><td style={{ fontWeight: '600' }}>G.V.S.Charith</td></tr>
                        <tr><td style={{ textAlign: 'center', fontWeight: '700', color: '#94a3b8' }}>3</td><td style={{ fontWeight: '600' }}>R.V.S.Sathwik</td></tr>
                        <tr><td style={{ textAlign: 'center', fontWeight: '700', color: '#94a3b8' }}>4</td><td style={{ fontWeight: '600' }}>K.B.Sesha sai</td></tr>
                        <tr><td style={{ textAlign: 'center', fontWeight: '700', color: '#94a3b8' }}>5</td><td style={{ fontWeight: '600' }}>P.Ravi teja</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    );

    return (
        <div className="dashboard-layout">
            <Toaster position="top-center" />

            <style>{`
                .dashboard-layout { display: flex; height: 100vh; width: 100vw; background: #f8fafc; font-family: 'Inter', sans-serif; color: #334155; overflow: hidden; }
                
                /* Sidebar */
                .sidebar { width: 240px; background: #ffffff; border-right: 1px solid #e2e8f0; display: flex; flex-direction: column; justify-content: space-between; flex-shrink: 0; z-index: 10;}
                .sidebar-top { padding: 20px 16px; }
                .sidebar-brand { font-size: 1.1rem; font-weight: 700; margin-bottom: 30px; display: flex; align-items: center; gap: 8px; color: #1e3a8a; padding-left: 8px;}
                .sidebar-nav { display: flex; flex-direction: column; gap: 4px; }
                
                .nav-item { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 6px; cursor: pointer; transition: all 0.2s; color: #64748b; font-weight: 600; border: none; background: transparent; width: 100%; text-align: left; font-size: 0.85rem;}
                .nav-item:hover { background: #f1f5f9; color: #1e3a8a; }
                .nav-item.active { background: #eff6ff; color: #2563eb; position: relative; }
                .nav-item.active::before { content: ''; position: absolute; left: 0; top: 10%; height: 80%; width: 3px; background: #2563eb; border-radius: 0 4px 4px 0; }
                
                .sidebar-bottom { padding: 16px; border-top: 1px solid #e2e8f0; background: #fafafa; }
                .user-info { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
                .user-avatar { width: 32px; height: 32px; border-radius: 50%; background: #e0e7ff; color: #1e3a8a; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.9rem; border: 1px solid #bfdbfe;}
                .user-details h4 { font-size: 0.85rem; margin: 0; color: #1e293b; font-weight: 600;}
                .user-details span { font-size: 0.65rem; color: #2563eb; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
                .btn-logout { width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 8px; background: white; color: #64748b; border: 1px solid #e2e8f0; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 0.8rem; transition: 0.2s; }
                .btn-logout:hover { background: #fee2e2; color: #991b1b; border-color: #f87171; }

                /* Main Content Area */
                .main-content { flex: 1; padding: 30px 40px; overflow-y: auto; position: relative; }
                .header { margin-bottom: 24px; }
                .header h2 { font-size: 1.5rem; color: #0f172a; margin-bottom: 4px; font-weight: 700;}
                .header p { font-size: 0.85rem; color: #64748b; }
                
                /* Filter Tabs */
                .filter-tabs { display: flex; gap: 8px; margin-bottom: 20px; flex-wrap: wrap; border-bottom: 1px solid #e2e8f0; padding-bottom: 12px;}
                .filter-btn { padding: 6px 14px; border-radius: 20px; border: 1px solid #e2e8f0; background: white; cursor: pointer; font-weight: 600; font-size: 0.8rem; color: #64748b; transition: 0.2s; }
                .filter-btn:hover { background: #f8fafc; border-color: #cbd5e1; }
                .filter-btn.active { background: #eff6ff; color: #2563eb; border-color: #bfdbfe; }

                /* Stats Cards & Features Grid */
                .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 30px; }
                .stat-card { background: white; padding: 20px; border-radius: 8px; border: 1px solid #e2e8f0; display: flex; align-items: center; gap: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.02);}
                .stat-icon { font-size: 1.8rem; color: #93c5fd; }
                .stat-info h3 { font-size: 0.75rem; color: #64748b; margin-bottom: 4px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;}
                .stat-info p { font-size: 1.8rem; color: #1e3a8a; font-weight: 700; margin: 0; line-height: 1;}

                .features-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; padding-bottom: 40px; }
                .feature-card { background: white; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; display: flex; flex-direction: column; justify-content: space-between; transition: 0.2s; box-shadow: 0 1px 2px rgba(0,0,0,0.02);}
                .feature-card:hover { border-color: #bfdbfe; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.08); }
                .card-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; }
                .card-header h4 { font-size: 1rem; color: #0f172a; margin: 0; font-weight: 700; line-height: 1.3;}
                
                .cat-badge { display: inline-block; font-size: 0.65rem; padding: 3px 8px; border-radius: 4px; font-weight: 700; background: #f1f5f9; color: #475569; margin-bottom: 10px; text-transform: uppercase; letter-spacing: 0.5px;}
                
                /* Form UI */
                .submit-form { background: white; padding: 24px; border-radius: 8px; border: 1px solid #e2e8f0; max-width: 700px;}
                .input-group { display: flex; gap: 12px; margin-bottom: 12px; }
                .input-field { flex: 1; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; outline: none; font-size: 0.85rem; color: #334155; background: #f8fafc; transition: 0.2s;}
                .input-field:focus { border-color: #3b82f6; background: #ffffff; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);}
                textarea.input-field { min-height: 100px; resize: vertical; width: 100%; margin-bottom: 12px; }
                .btn-primary { background: #2563eb; color: white; border: none; padding: 10px 20px; border-radius: 6px; font-weight: 600; font-size: 0.85rem; cursor: pointer; transition: 0.2s;}
                .btn-primary:hover { background: #1d4ed8; }

                /* Status Badges */
                .status-badge { font-size: 0.65rem; padding: 4px 10px; border-radius: 12px; font-weight: 800; text-transform: uppercase; border: 1px solid transparent; outline: none; letter-spacing: 0.5px;}
                .status-pending { background: #f8fafc; color: #64748b; border-color: #e2e8f0; } 
                .status-reviewed { background: #eff6ff; color: #2563eb; border-color: #bfdbfe; } 
                .status-implemented { background: #1e3a8a; color: #ffffff; border-color: #1e3a8a; } 

                .feature-desc { color: #475569; font-size: 0.85rem; margin-bottom: 16px; line-height: 1.5; }
                .feature-meta { font-size: 0.75rem; color: #94a3b8; margin-bottom: 12px; display: flex; justify-content: space-between; border-top: 1px solid #f1f5f9; padding-top: 12px;}
                
                /* Buttons inside Card */
                .card-actions { display: flex; justify-content: space-between; align-items: center; }
                .btn-upvote { background: #ffffff; border: 1px solid #cbd5e1; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 0.8rem; color: #475569; display: inline-flex; align-items: center; gap: 6px; transition: 0.2s;}
                .btn-upvote:hover { background: #eff6ff; border-color: #bfdbfe; color: #2563eb; }
                
                /* Toggled Voted State */
                .btn-upvote.voted { background: #eff6ff; border-color: #bfdbfe; color: #2563eb; }
                .btn-upvote.voted:hover { background: #fee2e2; border-color: #fca5a5; color: #dc2626; } /* Hovering while voted shows red intent to unvote */
                
                .btn-action { background: #ffffff; border: 1px solid #cbd5e1; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 0.8rem; color: #475569; display: inline-flex; align-items: center; gap: 6px; transition: 0.2s; }
                .btn-action:hover { background: #f1f5f9; }
                .btn-delete:hover { background: #fef2f2; border-color: #f87171; color: #ef4444; }

                /* Admin Users Table */
                .users-table-container { background: white; border-radius: 8px; border: 1px solid #e2e8f0; overflow-x: auto; box-shadow: 0 1px 3px rgba(0,0,0,0.02); }
                .users-table { width: 100%; border-collapse: collapse; text-align: left; }
                .users-table th { background: #f8fafc; padding: 12px 16px; font-size: 0.75rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e2e8f0; }
                .users-table td { padding: 14px 16px; border-bottom: 1px solid #f1f5f9; font-size: 0.85rem; color: #334155; }
                .users-table tr:last-child td { border-bottom: none; }
                .role-badge { font-size: 0.65rem; padding: 4px 8px; border-radius: 12px; font-weight: 700; text-transform: uppercase; }
                .role-badge.admin { background: #fee2e2; color: #991b1b; }
                .role-badge.user { background: #e0e7ff; color: #1e3a8a; }
                .btn-delete-small { background: transparent; border: none; color: #ef4444; cursor: pointer; font-size: 1rem; transition: 0.2s; padding: 4px; border-radius: 4px; }
                .btn-delete-small:hover:not(:disabled) { background: #fef2f2; }
                .btn-delete-small:disabled { color: #cbd5e1; cursor: not-allowed; }

                /* Profile Box */
                .profile-box { background: white; padding: 24px; border-radius: 8px; border: 1px solid #e2e8f0; max-width: 500px;}
                .profile-box .info-row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px dashed #e2e8f0; font-size: 0.85rem;}
                .profile-box .info-row:last-child { border-bottom: none; }
                .profile-box .info-label { color: #64748b; font-weight: 600; }
                .profile-box .info-value { color: #0f172a; font-weight: 600; }

                /* Mobile Nav */
                .bottom-nav { display: none; }

                /* Voters Slide-over Overlay */
                .voters-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.4); z-index: 100; display: flex; justify-content: flex-end; backdrop-filter: blur(2px);}
                .voters-panel { width: 100%; max-width: 400px; background: white; height: 100%; box-shadow: -4px 0 15px rgba(0,0,0,0.05); display: flex; flex-direction: column; }
                .voters-header { padding: 20px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
                .voters-header h3 { font-size: 1.1rem; color: #0f172a; margin: 0;}
                .btn-close { background: none; border: none; font-size: 1.2rem; color: #64748b; cursor: pointer; }
                .voters-body { padding: 0; overflow-y: auto; flex: 1; }
                .voter-item { display: flex; align-items: center; gap: 12px; padding: 16px 20px; border-bottom: 1px solid #f8fafc; }
                .voter-item .avatar { width: 36px; height: 36px; border-radius: 50%; background: #eff6ff; color: #2563eb; display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: 0.9rem;}
                .voter-item .details h5 { margin: 0; font-size: 0.9rem; color: #1e293b; }
                .voter-item .details p { margin: 2px 0 0 0; font-size: 0.75rem; color: #64748b; }

                @media (max-width: 768px) {
                    .sidebar { display: none; }
                    .main-content { padding: 20px 20px 90px 20px; } 
                    .input-group { flex-direction: column; }
                    .stats-grid { grid-template-columns: 1fr; }
                    .bottom-nav { 
                        display: flex; justify-content: space-around; align-items: center; 
                        position: fixed; bottom: 0; left: 0; width: 100%; 
                        background: rgba(255, 255, 255, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
                        border-top: 1px solid rgba(226, 232, 240, 0.8); 
                        padding: 12px 0 calc(12px + env(safe-area-inset-bottom)) 0; 
                        z-index: 50; box-shadow: 0 -4px 10px rgba(0,0,0,0.03);
                    }
                    .bottom-nav-item { 
                        display: flex; flex-direction: column; align-items: center; gap: 4px; 
                        background: transparent; border: none; color: #64748b; font-size: 0.65rem; 
                        font-weight: 600; cursor: pointer; transition: 0.2s;
                    }
                    .bottom-nav-item svg { font-size: 1.3rem; }
                    .bottom-nav-item.active { color: #2563eb; }
                }
            `}</style>

            {/* --- DESKTOP SIDEBAR --- */}
            <div className="sidebar">
                <div className="sidebar-top">
                    <div className="sidebar-brand">
                        <FaRegLightbulb style={{color: '#2563eb', fontSize: '1.2rem'}}/> 
                        Feedback Portal
                    </div>
                    
                    <div className="sidebar-nav">
                        {userRole === 'admin' ? (
                            <>
                                <button className={`nav-item ${currentView === 'admin-home' ? 'active' : ''}`} onClick={() => { setCurrentView('admin-home'); setActiveFilter('all'); }}>
                                    <FaChartBar /> Dashboard
                                </button>
                                <button className={`nav-item ${currentView === 'admin-requests' ? 'active' : ''}`} onClick={() => { setCurrentView('admin-requests'); setActiveFilter('all'); }}>
                                    <FaClipboardList /> All Requests
                                </button>
                                <button className={`nav-item ${currentView === 'admin-users' ? 'active' : ''}`} onClick={() => { setCurrentView('admin-users'); }}>
                                    <FaUsers /> Manage Users
                                </button>
                                <button className={`nav-item ${currentView === 'team' ? 'active' : ''}`} onClick={() => setCurrentView('team')}>
                                    <FaUserFriends /> Our Team
                                </button>
                                <button className={`nav-item ${currentView === 'profile' ? 'active' : ''}`} onClick={() => setCurrentView('profile')}>
                                    <FaUserAlt /> Admin Profile
                                </button>
                            </>
                        ) : (
                            <>
                                <button className={`nav-item ${currentView === 'user-home' ? 'active' : ''}`} onClick={() => { setCurrentView('user-home'); setActiveFilter('all'); }}>
                                    <FaHome /> My Submissions
                                </button>
                                <button className={`nav-item ${currentView === 'user-submit' ? 'active' : ''}`} onClick={() => setCurrentView('user-submit')}>
                                    <FaPlus /> New Request
                                </button>
                                <button className={`nav-item ${currentView === 'user-community' ? 'active' : ''}`} onClick={() => { setCurrentView('user-community'); setActiveFilter('all'); }}>
                                    <FaListAlt /> Community Board
                                </button>
                                <button className={`nav-item ${currentView === 'team' ? 'active' : ''}`} onClick={() => setCurrentView('team')}>
                                    <FaUserFriends /> Our Team
                                </button>
                                <button className={`nav-item ${currentView === 'profile' ? 'active' : ''}`} onClick={() => setCurrentView('profile')}>
                                    <FaUserAlt /> My Profile
                                </button>
                            </>
                        )}
                    </div>
                </div>
                
                <div className="sidebar-bottom">
                    <div className="user-info">
                        <div className="user-avatar">{username.charAt(0).toUpperCase()}</div>
                        <div className="user-details">
                            <h4>{username}</h4>
                            <span>{userRole}</span>
                        </div>
                    </div>
                    <button onClick={handleLogout} className="btn-logout">
                        <FaSignOutAlt /> Sign Out
                    </button>
                </div>
            </div>

            {/* --- MAIN CONTENT AREA --- */}
            <div className="main-content">
                
                {/* 1. ADMIN HOME VIEW */}
                {currentView === 'admin-home' && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                        <div className="header">
                            <h2>Platform Overview</h2>
                            <p>Real-time statistics and metrics.</p>
                        </div>
                        <div className="stats-grid">
                            <div className="stat-card">
                                <FaUsers className="stat-icon" />
                                <div className="stat-info"><h3>Total Users</h3><p>{stats.totalUsers}</p></div>
                            </div>
                            <div className="stat-card">
                                <FaClipboardList className="stat-icon" />
                                <div className="stat-info"><h3>Total Requests</h3><p>{stats.totalRequests}</p></div>
                            </div>
                            <div className="stat-card">
                                <FaRegLightbulb className="stat-icon" style={{color: '#64748b'}} />
                                <div className="stat-info"><h3>Pending Review</h3><p>{stats.pendingRequests}</p></div>
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* 2. ADMIN USERS TABLE VIEW */}
                {currentView === 'admin-users' && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                        <div className="header">
                            <h2>Manage Users</h2>
                            <p>View and remove registered portal members.</p>
                        </div>
                        <div className="users-table-container">
                            <table className="users-table">
                                <thead>
                                    <tr>
                                        <th>Username</th>
                                        <th>Email</th>
                                        <th>Role</th>
                                        <th>Date Joined</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {usersList.map(u => (
                                        <tr key={u._id}>
                                            <td>{u.username}</td>
                                            <td>{u.email}</td>
                                            <td><span className={`role-badge ${u.role}`}>{u.role}</span></td>
                                            <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                                            <td>
                                                <button onClick={() => deleteUser(u._id)} className="btn-delete-small" disabled={u._id === userId} title={u._id === userId ? "Cannot delete yourself" : "Delete User"}>
                                                    <FaTrash />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>
                )}

                {/* 3. USER HOME VIEW (DASHBOARD STATS) */}
                {currentView === 'user-home' && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                        <div className="header">
                            <h2>My Dashboard</h2>
                            <p>An overview of your contributions and feedback.</p>
                        </div>
                        <div className="stats-grid">
                            <div className="stat-card">
                                <FaListAlt className="stat-icon" />
                                <div className="stat-info"><h3>You Submitted</h3><p>{userStats.total}</p></div>
                            </div>
                            <div className="stat-card">
                                <FaHourglassHalf className="stat-icon" style={{color: '#f59e0b'}} />
                                <div className="stat-info"><h3>Pending Review</h3><p>{userStats.pending}</p></div>
                            </div>
                            <div className="stat-card">
                                <FaClipboardCheck className="stat-icon" style={{color: '#10b981'}}/>
                                <div className="stat-info"><h3>Reviewed/Completed</h3><p>{userStats.reviewed}</p></div>
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* 4. REQUESTS & USER COMMUNITY (LIST VIEWS) */}
                {(currentView === 'admin-requests' || currentView === 'user-community') && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                        
                        <div className="header">
                            <h2>
                                {currentView === 'admin-requests' && 'All Community Requests'}
                                {currentView === 'user-community' && 'Community Feedback Board'}
                            </h2>
                            <p>Browse, filter, and track feature requests.</p>
                        </div>
                        
                        {/* Filters Panel */}
                        <div className="filter-tabs">
                            <button className={`filter-btn ${activeFilter === 'all' ? 'active' : ''}`} onClick={() => setActiveFilter('all')}>All</button>
                            <button className={`filter-btn ${activeFilter === 'recent' ? 'active' : ''}`} onClick={() => setActiveFilter('recent')}>Recent</button>
                            <button className={`filter-btn ${activeFilter === 'top' ? 'active' : ''}`} onClick={() => setActiveFilter('top')}>Top Voted</button>
                            
                            {userRole === 'admin' && (
                                <>
                                    <span style={{width: '1px', background: '#e2e8f0', margin: '0 8px'}}></span>
                                    <button className={`filter-btn ${activeFilter === 'pending' ? 'active' : ''}`} onClick={() => setActiveFilter('pending')}>Pending</button>
                                    <button className={`filter-btn ${activeFilter === 'reviewed' ? 'active' : ''}`} onClick={() => setActiveFilter('reviewed')}>Reviewed</button>
                                    <button className={`filter-btn ${activeFilter === 'implemented' ? 'active' : ''}`} onClick={() => setActiveFilter('implemented')}>Implemented</button>
                                </>
                            )}
                        </div>

                        {/* Rendering the Feature Cards */}
                        {displayedFeatures.length === 0 ? (
                            <p style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '20px' }}>No records found for this filter.</p>
                        ) : (
                            <div className="features-grid">
                                {displayedFeatures.map(f => {
                                    const hasVoted = myVotes.includes(f._id);
                                    
                                    return (
                                        <div key={f._id} className="feature-card">
                                            <div>
                                                <div className="card-header">
                                                    <h4>{f.title}</h4>
                                                    {userRole === 'admin' ? (
                                                        <select 
                                                            className={`status-badge status-${f.status}`} 
                                                            value={f.status} 
                                                            onChange={(e) => updateStatus(f._id, e.target.value)}
                                                            style={{ cursor: 'pointer' }}
                                                        >
                                                            <option value="pending">PENDING</option>
                                                            <option value="reviewed">REVIEWED</option>
                                                            <option value="implemented">IMPLEMENTED</option>
                                                        </select>
                                                    ) : (
                                                        <span className={`status-badge status-${f.status}`}>{f.status}</span>
                                                    )}
                                                </div>
                                                <span className="cat-badge">{f.category || 'Feature Request'}</span>
                                                <p className="feature-desc">{f.description}</p>
                                                <div className="feature-meta">
                                                    <span><strong>{f.createdBy?.username || 'Unknown'}</strong></span>
                                                    <span>{new Date(f.createdAt).toLocaleDateString()}</span>
                                                </div>
                                            </div>
                                            <div className="card-actions">
                                                {userRole === 'admin' ? (
                                                    <>
                                                        <motion.button 
                                                            whileHover={{ scale: 1.02 }} 
                                                            whileTap={{ scale: 0.95 }}
                                                            onClick={() => openVotersPanel(f)} 
                                                            className="btn-action"
                                                            title="View who voted for this"
                                                        >
                                                            <FaEye /> View Voters ({f.votes})
                                                        </motion.button>
                                                        <motion.button 
                                                            whileHover={{ scale: 1.02 }} 
                                                            whileTap={{ scale: 0.95 }}
                                                            onClick={() => deleteFeature(f._id)} 
                                                            className="btn-action btn-delete"
                                                            title="Delete this request entirely"
                                                        >
                                                            <FaTrash />
                                                        </motion.button>
                                                    </>
                                                ) : (
                                                    <motion.button 
                                                        whileHover={{ scale: 1.05 }} 
                                                        whileTap={{ scale: 0.95 }}
                                                        onClick={() => toggleVote(f._id)} 
                                                        className={`btn-upvote ${hasVoted ? 'voted' : ''}`}
                                                        title={hasVoted ? "Click to remove your vote" : "Click to upvote"}
                                                    >
                                                        {hasVoted ? <FaCheckCircle /> : <FaThumbsUp />} 
                                                        {hasVoted ? 'You Voted' : 'Upvote'} ({f.votes})
                                                    </motion.button>
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </motion.div>
                )}

                {/* 5. USER SUBMIT VIEW */}
                {currentView === 'user-submit' && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                        <div className="header">
                            <h2>Submit a New Request</h2>
                            <p>Share your ideas or report an issue.</p>
                        </div>
                        <div className="submit-form">
                            <form onSubmit={submitFeature}>
                                <div className="input-group">
                                    <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Short Title" required className="input-field" style={{flex: 2}}/>
                                    <select value={category} onChange={e => setCategory(e.target.value)} className="input-field" style={{flex: 1}} required>
                                        <option value="Feature Request">Feature Request</option>
                                        <option value="Bug Report">Bug Report</option>
                                        <option value="General Feedback">General Feedback</option>
                                    </select>
                                </div>
                                <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Provide detailed information..." required className="input-field"></textarea>
                                <motion.button 
                                    whileHover={{ scale: 1.02 }} 
                                    whileTap={{ scale: 0.95 }}
                                    type="submit" 
                                    className="btn-primary"
                                >
                                    Submit Request
                                </motion.button>
                            </form>
                        </div>
                    </motion.div>
                )}

                {/* 6. TEAM DETAILS VIEW (NEW TAB) */}
                {currentView === 'team' && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                        <div className="header">
                            <h2>Our Team</h2>
                            <p>Meet the members behind the Customer Feedback System.</p>
                        </div>
                        {renderTeamTable()}
                    </motion.div>
                )}

                {/* 7. PROFILE VIEW (Shared) */}
                {currentView === 'profile' && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                        <div className="header">
                            <h2>User Profile</h2>
                            <p>Your account information.</p>
                        </div>
                        <div className="profile-box">
                            <div className="info-row"><span className="info-label">Account ID</span><span className="info-value" style={{color: '#94a3b8', fontSize: '0.75rem'}}>{userId}</span></div>
                            <div className="info-row"><span className="info-label">Username</span><span className="info-value">{username}</span></div>
                            <div className="info-row"><span className="info-label">Email Address</span><span className="info-value">{email}</span></div>
                            <div className="info-row"><span className="info-label">Role</span><span className="info-value" style={{color: '#2563eb', textTransform: 'uppercase'}}>{userRole}</span></div>
                            <div className="info-row"><span className="info-label">Member Since</span><span className="info-value">{new Date(createdAt).toLocaleDateString()}</span></div>
                            
                            <div className="info-row" style={{border: 'none', marginTop: '10px', display: 'flex', justifyContent: 'center'}}>
                                <button onClick={handleLogout} className="btn-logout" style={{width: 'auto', padding: '10px 20px', background: '#fee2e2', color: '#991b1b', border: 'none'}}>
                                    <FaSignOutAlt /> Sign Out
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}

            </div>

            {/* --- ADMIN VOTERS SLIDE-OVER PANEL --- */}
            <AnimatePresence>
                {votersPanel.isOpen && (
                    <div className="voters-overlay" onClick={() => setVotersPanel({ ...votersPanel, isOpen: false })}>
                        <motion.div 
                            initial={{ x: 400 }} 
                            animate={{ x: 0 }} 
                            exit={{ x: 400 }} 
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="voters-panel" 
                            onClick={e => e.stopPropagation()}
                        >
                            <div className="voters-header">
                                <div>
                                    <h3>Voters List</h3>
                                    <p style={{fontSize: '0.75rem', color: '#64748b', margin: '4px 0 0 0'}}>{votersPanel.featureTitle}</p>
                                </div>
                                <button className="btn-close" onClick={() => setVotersPanel({ ...votersPanel, isOpen: false })}><FaTimes /></button>
                            </div>
                            <div className="voters-body">
                                {votersPanel.loading ? (
                                    <p style={{padding: '20px', textAlign: 'center', color: '#64748b'}}>Loading voters...</p>
                                ) : votersPanel.voters.length === 0 ? (
                                    <p style={{padding: '20px', textAlign: 'center', color: '#64748b'}}>No one has voted for this yet.</p>
                                ) : (
                                    votersPanel.voters.map(v => (
                                        <div key={v._id} className="voter-item">
                                            <div className="avatar">{v.username.charAt(0).toUpperCase()}</div>
                                            <div className="details">
                                                <h5>{v.username} <span style={{fontSize: '0.65rem', color: '#94a3b8', fontWeight: 'normal'}}>({v.role})</span></h5>
                                                <p>{v.email}</p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* --- MOBILE FROSTED GLASS BOTTOM NAV --- */}
            <div className="bottom-nav">
                {userRole === 'admin' ? (
                    <>
                        <button className={`bottom-nav-item ${currentView === 'admin-home' ? 'active' : ''}`} onClick={() => { setCurrentView('admin-home'); setActiveFilter('all'); }}>
                            <FaChartBar /> <span>Dash</span>
                        </button>
                        <button className={`bottom-nav-item ${currentView === 'admin-requests' ? 'active' : ''}`} onClick={() => { setCurrentView('admin-requests'); setActiveFilter('all'); }}>
                            <FaClipboardList /> <span>Requests</span>
                        </button>
                        <button className={`bottom-nav-item ${currentView === 'admin-users' ? 'active' : ''}`} onClick={() => { setCurrentView('admin-users'); }}>
                            <FaUsers /> <span>Users</span>
                        </button>
                        <button className={`bottom-nav-item ${currentView === 'team' ? 'active' : ''}`} onClick={() => setCurrentView('team')}>
                            <FaUserFriends /> <span>Team</span>
                        </button>
                        <button className={`bottom-nav-item ${currentView === 'profile' ? 'active' : ''}`} onClick={() => setCurrentView('profile')}>
                            <FaUserAlt /> <span>Profile</span>
                        </button>
                    </>
                ) : (
                    <>
                        <button className={`bottom-nav-item ${currentView === 'user-home' ? 'active' : ''}`} onClick={() => { setCurrentView('user-home'); setActiveFilter('all'); }}>
                            <FaHome /> <span>Home</span>
                        </button>
                        <button className={`bottom-nav-item ${currentView === 'user-submit' ? 'active' : ''}`} onClick={() => setCurrentView('user-submit')}>
                            <FaPlus /> <span>New</span>
                        </button>
                        <button className={`bottom-nav-item ${currentView === 'user-community' ? 'active' : ''}`} onClick={() => { setCurrentView('user-community'); setActiveFilter('all'); }}>
                            <FaListAlt /> <span>Board</span>
                        </button>
                        <button className={`bottom-nav-item ${currentView === 'team' ? 'active' : ''}`} onClick={() => setCurrentView('team')}>
                            <FaUserFriends /> <span>Team</span>
                        </button>
                        <button className={`bottom-nav-item ${currentView === 'profile' ? 'active' : ''}`} onClick={() => setCurrentView('profile')}>
                            <FaUserAlt /> <span>Profile</span>
                        </button>
                    </>
                )}
            </div>

        </div>
    );
};

export default Dashboard;