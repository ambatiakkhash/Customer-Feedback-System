const dotenv = require('dotenv');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs'); 
const jwt = require('jsonwebtoken'); 

const User = require('./models/User');
const Vote = require('./models/Vote');

dotenv.config();
const app = express();
app.use(express.json());
app.use(cors());

// MongoDB Connection
console.log('Attempting to connect to MongoDB...');
mongoose.connect(process.env.MONGO_URL)
.then(() => console.log('✅ MongoDB Successfully Connected!'))
.catch(err => {
    console.error('❌ MongoDB Connection Error:');
    console.error(err);
});

// Model: Feature Request
const FeatureRequestSchema = new mongoose.Schema({
    title: { type: String, required: true }, 
    description: { type: String, required: true }, 
    category: { type: String, enum: ['Feature Request', 'Bug Report', 'General Feedback'], required: true },
    votes: { type: Number, default: 0 }, 
    status: { type: String, enum: ['pending', 'reviewed', 'implemented'], default: 'pending' }, 
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, 
    createdAt: { type: Date, default: Date.now } 
});
const FeatureRequest = mongoose.models.FeatureRequest || mongoose.model('FeatureRequest', FeatureRequestSchema);

// Middleware
const authMiddleware = (req, res, next) => {
    const token = req.header('Authorization');
    if (!token) return res.status(401).json({ error: 'Access denied' });
    try {
        const verified = jwt.verify(token.replace('Bearer ', ''), process.env.JWT_SECRET);
        req.user = verified;
        next();
    } catch (err) {
        res.status(400).json({ error: 'Invalid token' });
    }
};

// Routes: Auth
app.post('/api/auth/signup', async (req, res) => {
    try {
        const { username, email, password, role, adminCode } = req.body;
        if (role === 'admin' && adminCode !== 'admin@123') return res.status(400).json({ error: 'Invalid Admin Code.' });
        const finalRole = role === 'admin' ? 'admin' : 'user';
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new User({ username, email, password: hashedPassword, role: finalRole });
        await user.save();
        res.status(201).json({ message: 'User registered successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Registration failed. Email or username might exist.' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ error: 'User not found' });
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ error: 'Invalid credentials' });
        const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });
        res.json({ token, user: { id: user._id, username: user.username, role: user.role, email: user.email, createdAt: user.createdAt } });
    } catch (error) {
        res.status(500).json({ error: 'Login failed' });
    }
});

// Routes: Features
app.post('/api/features', authMiddleware, async (req, res) => {
    try {
        const { title, description, category } = req.body;
        const newFeature = new FeatureRequest({ title, description, category, createdBy: req.user.id });
        await newFeature.save();
        res.status(201).json(newFeature);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create feature request' });
    }
});

app.get('/api/features', async (req, res) => {
    try {
        const features = await FeatureRequest.find().populate('createdBy', 'username email').sort({ createdAt: -1 });
        res.json(features);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch features' });
    }
});

// UPVOTE / UNVOTE TOGGLE
app.post('/api/features/:id/vote', authMiddleware, async (req, res) => {
    try {
        const existingVote = await Vote.findOne({ requestId: req.params.id, userId: req.user.id });
        
        if (existingVote) {
            // UNVOTE: Remove vote and decrement count
            await Vote.findByIdAndDelete(existingVote._id);
            const feature = await FeatureRequest.findByIdAndUpdate(req.params.id, { $inc: { votes: -1 } }, { returnDocument: 'after' });
            return res.json({ message: 'Unvoted', feature });
        } else {
            // UPVOTE: Add vote and increment count
            await new Vote({ requestId: req.params.id, userId: req.user.id }).save();
            const feature = await FeatureRequest.findByIdAndUpdate(req.params.id, { $inc: { votes: 1 } }, { returnDocument: 'after' });
            return res.json({ message: 'Voted', feature });
        }
    } catch (error) {
        res.status(500).json({ error: 'Voting action failed' });
    }
});

app.put('/api/features/:id/status', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only.' });
        const feature = await FeatureRequest.findByIdAndUpdate(req.params.id, { status: req.body.status }, { returnDocument: 'after' });
        res.json(feature);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update status' });
    }
});

app.delete('/api/features/:id', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only.' });
        await FeatureRequest.findByIdAndDelete(req.params.id);
        await Vote.deleteMany({ requestId: req.params.id }); 
        res.json({ message: 'Feature deleted' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete feature' });
    }
});

// Routes: Users & Votes & Stats
app.get('/api/my-votes', authMiddleware, async (req, res) => {
    try {
        const votes = await Vote.find({ userId: req.user.id });
        const votedFeatureIds = votes.map(v => v.requestId);
        res.json(votedFeatureIds);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch votes' });
    }
});

// NEW ROUTE: ADMIN - GET VOTERS FOR A SPECIFIC FEATURE
app.get('/api/features/:id/voters', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only.' });
        const votes = await Vote.find({ requestId: req.params.id }).populate('userId', 'username email role createdAt');
        const voters = votes.map(v => v.userId).filter(Boolean); // Extract user objects
        res.json(voters);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch voters' });
    }
});

app.get('/api/users', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only.' });
        const users = await User.find().select('-password').sort({ createdAt: -1 });
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

app.delete('/api/users/:id', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only.' });
        await User.findByIdAndDelete(req.params.id);
        res.json({ message: 'User deleted' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

app.get('/api/stats', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only.' });
        const totalUsers = await User.countDocuments();
        const totalRequests = await FeatureRequest.countDocuments();
        const pendingRequests = await FeatureRequest.countDocuments({ status: 'pending' });
        res.json({ totalUsers, totalRequests, pendingRequests });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));