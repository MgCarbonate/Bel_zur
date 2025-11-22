exports.requireAuth = (req, res, next) => {
  if (req.session.user) return next();
  req.flash('error', 'Требуется авторизация');
  res.redirect('/login');
};

exports.requireGuest = (req, res, next) => {
  if (!req.session.user) return next();
  res.redirect('/wallet/dashboard');
};