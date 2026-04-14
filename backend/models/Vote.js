const mongoose = require('mongoose');

const VoteSchema = new mongoose.Schema({
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'FeatureRequest' }, 
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } 
});

module.exports = mongoose.model('Vote', VoteSchema);