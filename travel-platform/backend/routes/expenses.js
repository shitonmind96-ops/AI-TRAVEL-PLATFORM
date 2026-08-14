const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  getExpenses, createExpense, updateExpense, deleteExpense,
  settleExpense, voiceExpense
} = require('../controllers/expenseController');

router.use(authenticate);

router.get('/', getExpenses);
router.post('/', createExpense);
router.post('/voice', voiceExpense);
router.put('/:id', updateExpense);
router.delete('/:id', deleteExpense);
router.post('/:id/settle', settleExpense);

module.exports = router;
