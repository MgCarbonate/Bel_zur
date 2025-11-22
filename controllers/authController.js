const { User, Wallet } = require('../models');

const authController = {
  register: async (req, res) => {
    try {
      const { username, email, password, confirmPassword } = req.body;

      console.log('Registration attempt:', { username, email });

      if (password !== confirmPassword) {
        req.flash('error', 'Пароли не совпадают');
        return res.redirect('/register');
      }

      const existingUser = await User.findOne({ 
        where: { email } 
      }) || await User.findOne({ 
        where: { username } 
      });

      if (existingUser) {
        if (existingUser.email === email) {
          req.flash('error', 'Пользователь с таким email уже существует');
        } else {
          req.flash('error', 'Пользователь с таким именем уже существует');
        }
        return res.redirect('/register');
      }

      const user = await User.create({ 
        username, 
        email, 
        password 
      });
      
      await Wallet.create({ 
        userId: user.id,
        balance: 0.00,
        currency: 'RUB'
      });

      console.log('User created successfully:', user.id);
      req.flash('success', 'Регистрация прошла успешно! Теперь вы можете войти.');
      res.redirect('/login');
    } catch (error) {
      console.error('Registration error:', error);
      req.flash('error', 'Ошибка при регистрации: ' + error.message);
      res.redirect('/register');
    }
  },

  login: async (req, res) => {
    try {
      const { email, password } = req.body;

      const user = await User.findOne({ where: { email } });
      if (!user) {
        req.flash('error', 'Неверный email или пароль');
        return res.redirect('/login');
      }

      const isValidPassword = await user.validatePassword(password);
      if (!isValidPassword) {
        req.flash('error', 'Неверный email или пароль');
        return res.redirect('/login');
      }

      req.session.user = {
        id: user.id,
        username: user.username,
        email: user.email
      };

      req.flash('success', `Добро пожаловать, ${user.username}!`);
      res.redirect('/wallet/dashboard');
    } catch (error) {
      console.error('Login error:', error);
      req.flash('error', 'Ошибка при входе');
      res.redirect('/login');
    }
  },

  logout: (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        console.error('Logout error:', err);
      }
      res.redirect('/');
    });
  }
};

module.exports = authController;