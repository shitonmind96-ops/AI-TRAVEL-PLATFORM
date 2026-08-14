const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  getTrips, getTrip, createTrip, updateTrip, deleteTrip,
  addCollaborator, addTimelineEvent, refreshAIInsights
} = require('../controllers/tripController');

router.use(authenticate);

router.get('/', getTrips);
router.post('/', createTrip);
router.get('/:id', getTrip);
router.put('/:id', updateTrip);
router.delete('/:id', deleteTrip);
router.post('/:id/collaborators', addCollaborator);
router.post('/:id/timeline', addTimelineEvent);
router.post('/:id/insights', refreshAIInsights);

module.exports = router;
