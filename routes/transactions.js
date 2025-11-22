const express = require('express');
const router = express.Router();
const transactionController = require('../controllers/transactionController');

const requireAuth = (req, res, next) => {
  if (req.session.user) {
    return next();
  }
  req.flash('error', 'Требуется авторизация');
  res.redirect('/login');
};

router.get('/history', requireAuth, transactionController.history);

module.exports = router;