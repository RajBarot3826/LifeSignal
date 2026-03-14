const express = require('express');
const RescueTask = require('../models/RescueTask');
const SOSReport = require('../models/SOSReport');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Assign a task
router.post('/assign', auth, async (req, res) => {
  console.log('--- ASSIGN MISSION CALLED ---');
  console.log('Payload:', req.body);
  
  const { victim_id, rescuer_eta, rescuer_location } = req.body;
  try {
    if (req.user.role !== 'Admin') {
      console.log('Failed: Not an Admin');
      return res.status(403).json({ message: 'Only Government Admins can accept tasks' });
    }

    const rescuer = await User.findById(req.user.id);
    const rescuerName = rescuer ? rescuer.name : 'Rescue Unit';

    const report = await SOSReport.findById(victim_id);
    if (!report) return res.status(404).json({ message: 'SOS not found' });

    if (report.status === 'Assigned' || report.status === 'Rescued') {
        return res.status(400).json({ message: 'Task is already assigned or completed' });
    }

    const task = new RescueTask({
      victim_id,
      rescue_team: req.user.id
    });
    await task.save();

    report.status = 'Assigned';
    report.rescuer_eta = rescuer_eta || '';
    report.rescuer_name = rescuerName;
    if (rescuer_location) {
        report.rescuer_location = rescuer_location;
    }
    await report.save();

    const io = req.app.get('io');
    if (io) {
      console.log('Emitting update_sos event for report:', report._id);
      io.emit('update_sos', report);
      io.emit('new_task', task);
    }

    console.log('--- ASSIGN MISSION SUCCESS ---');
    res.json(task);
  } catch (err) {
    console.error('Assign Mission Error:', err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
