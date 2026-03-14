const mongoose = require('mongoose');

const rescueTaskSchema = new mongoose.Schema({
  victim_id: { type: mongoose.Schema.Types.ObjectId, ref: 'SOSReport', required: true },
  rescue_team: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['Accepted', 'En Route', 'Completed'], default: 'Accepted' },
  assigned_time: { type: Date, default: Date.now },
  completed_time: { type: Date }
});

module.exports = mongoose.model('RescueTask', rescueTaskSchema);
