const express = require('express');
const axios = require('axios');
const SOSReport = require('../models/SOSReport');
const auth = require('../middleware/auth');

const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.fieldname + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

const router = express.Router();

// Create new SOS
router.post('/', async (req, res) => {
  const { name, phone, message, location, photo } = req.body;
  try {
    // 1. Send to AI Service for analysis
    let aiData = {
      injury_detected: false,
      people_count: 1,
      situation: 'General Emergency',
      urgency_level: 'Pending',
      priority_score: 0,
      first_aid_instructions: ''
    };

    try {
      const aiResponse = await axios.post('http://127.0.0.1:8000/analyze', { message });
      aiData = aiResponse.data;
    } catch (aiErr) {
      console.error('AI Service Error:', aiErr.message);
      // Fallback if AI service fails... Defaults kept.
    }

    // 2. Save to DB
    const report = new SOSReport({
      name,
      phone,
      message,
      people_count: aiData.people_count || 1,
      location,
      priority_score: aiData.priority_score || 0,
      priority_level: aiData.urgency_level ? (aiData.urgency_level.charAt(0).toUpperCase() + aiData.urgency_level.slice(1).toLowerCase()) : 'Pending',
      ai_analysis: {
        injury_detected: aiData.injury_detected || false,
        has_critical_injury: aiData.has_critical_injury || false,
        has_vulnerable: aiData.has_vulnerable || false,
        is_trapped: aiData.is_trapped || false,
        situation: aiData.situation || '',
        first_aid_instructions: aiData.first_aid_instructions || ''
      }
    });

    await report.save();

    // 3. Emit Socket event for real-time map updates
    const io = req.app.get('io');
    if (io) {
      io.emit('new_sos', report);
    }

    res.json(report);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Get all active SOS for map (Rescuers and Admins usually)
router.get('/', async (req, res) => {
  try {
    const reports = await SOSReport.find({ status: { $ne: 'Rescued' } }).sort({ priority_score: -1 });
    res.json(reports);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Update SOS status
router.put('/:id/status', auth, async (req, res) => {
  try {
    const report = await SOSReport.findById(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });

    // Validate role
    if (req.user.role === 'Victim') {
        return res.status(403).json({ message: 'Not authorized' });
    }

    report.status = req.body.status;
    await report.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('update_sos', report);
    }

    res.json(report);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Upload video
router.post('/:id/upload-video', upload.fields([{ name: 'video_front', maxCount: 1 }, { name: 'video_rear', maxCount: 1 }]), async (req, res) => {
  try {
    const report = await SOSReport.findById(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });

    if (req.files && req.files['video_front']) {
      report.video_front = `/uploads/${req.files['video_front'][0].filename}`;
    }
    if (req.files && req.files['video_rear']) {
      report.video_rear = `/uploads/${req.files['video_rear'][0].filename}`;
    }

    await report.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('update_sos', report);
    }

    res.json(report);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Process incoming SMS (e.g., from Twilio) for Offline SOS
router.post('/sms-webhook', async (req, res) => {
  try {
    // Twilio sends the message body in req.body.Body
    const smsBody = req.body.Body || req.body.body || '';
    
    // Example format: "SOS! Name: John Doe, Msg: Need help, Loc: 23.45,-45.67"
    if (!smsBody.toUpperCase().startsWith('SOS!')) {
      return res.status(400).send('Not an SOS message');
    }

    // Basic regex to extract data (can be refined based on exact SMS format)
    const nameMatch = smsBody.match(/Name:\s*([^,]+)/i);
    const msgMatch = smsBody.match(/Msg:\s*([^,]+)/i);
    const locMatch = smsBody.match(/Loc:\s*([0-9.-]+)\s*,\s*([0-9.-]+)/i);

    const name = nameMatch ? nameMatch[1].trim() : 'Unknown';
    const message = msgMatch ? msgMatch[1].trim() : 'Emergency reported via SMS';
    
    let location = { lat: 0, lng: 0 };
    if (locMatch) {
      location = {
        lat: parseFloat(locMatch[1]),
        lng: parseFloat(locMatch[2])
      };
    }

    // Attempt AI analysis if possible, otherwise default values
    let aiData = {
      injury_detected: false,
      people_count: 1,
      situation: 'Emergency via SMS',
      urgency_level: 'High', // Default to High for offline SOS
      priority_score: 80,
      first_aid_instructions: 'Seek safety immediately.'
    };

    try {
      const aiResponse = await axios.post('http://127.0.0.1:8000/analyze', { message });
      aiData = aiResponse.data;
    } catch (aiErr) {
      console.error('AI Service Error (SMS Webhook):', aiErr.message);
    }

    // Save to DB
    const report = new SOSReport({
      name,
      phone: req.body.From || 'Unknown', // Twilio sends sender number in req.body.From
      message,
      people_count: aiData.people_count || 1,
      location,
      priority_score: aiData.priority_score || 80,
      priority_level: aiData.urgency_level ? (aiData.urgency_level.charAt(0).toUpperCase() + aiData.urgency_level.slice(1).toLowerCase()) : 'High',
      ai_analysis: {
        injury_detected: aiData.injury_detected || false,
        has_critical_injury: aiData.has_critical_injury || false,
        has_vulnerable: aiData.has_vulnerable || false,
        is_trapped: aiData.is_trapped || false,
        situation: aiData.situation || 'Emergency via SMS',
        first_aid_instructions: aiData.first_aid_instructions || ''
      }
    });

    await report.save();

    // Emit Socket event for real-time map updates
    const io = req.app.get('io');
    if (io) {
      io.emit('new_sos', report);
    }

    // Twilio expects TwiML in response (XML)
    res.type('text/xml');
    res.send('<Response><Message>Rescue network received your SOS.</Message></Response>');
  } catch (err) {
    console.error('SMS Webhook Error:', err);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
