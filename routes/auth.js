const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth, requireGuest } = require('../middleware');

router.get('/login', requireGuest, (req, res) => {
  res.render('login');
});

router.get('/register', requireGuest, (req, res) => {
  res.render('register');
});

router.post('/register', requireGuest, authController.register);
router.post('/login', requireGuest, authController.login);
router.post('/logout', requireAuth, authController.logout);

module.exports = router;