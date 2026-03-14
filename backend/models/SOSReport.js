const mongoose = require('mongoose');

const sosReportSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  message: { type: String, required: true },
  people_count: { type: Number, default: 1 },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  priority_score: { type: Number, default: 0 },
  priority_level: { type: String, enum: ['Critical', 'High', 'Medium', 'Low', 'Pending', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'], default: 'Pending' },
  ai_analysis: {
    injury_detected: { type: Boolean, default: false },
    has_critical_injury: { type: Boolean, default: false },
    has_vulnerable: { type: Boolean, default: false },
    is_trapped: { type: Boolean, default: false },
    situation: { type: String, default: '' },
    first_aid_instructions: { type: String, default: '' }
  },
  status: { type: String, enum: ['Pending', 'Assigned', 'Rescued'], default: 'Pending' },
  rescuer_name: { type: String, default: '' },
  rescuer_eta: { type: String, default: '' },
  rescuer_location: {
    lat: { type: Number, default: 0 },
    lng: { type: Number, default: 0 }
  },
  video_front: { type: String, default: '' },
  video_rear: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('SOSReport', sosReportSchema);
