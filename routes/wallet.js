const express = require('express');
const router = express.Router();
const walletController = require('../controllers/walletController');
const { requireAuth } = require('../middleware');

router.get('/dashboard', requireAuth, walletController.dashboard);
router.post('/deposit', requireAuth, walletController.deposit);
router.post('/payment', requireAuth, walletController.payment);
router.post('/transfer', requireAuth, walletController.transfer);

module.exports = router;