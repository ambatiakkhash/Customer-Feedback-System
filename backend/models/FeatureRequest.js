const mongoose = require('mongoose');

const FeatureRequestSchema = new mongoose.Schema({
    title: { type: String, required: true }, 
    description: { type: String, required: true }, 
    votes: { type: Number, default: 0 }, 
    status: { type: String, enum: ['pending', 'reviewed', 'implemented'], default: 'pending' }, 
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, 
    createdAt: { type: Date, default: Date.now } 
});

module.exports = mongoose.model('FeatureRequest', FeatureRequestSchema);