const { Wallet, Transaction, User } = require('../models');

const walletController = {
  dashboard: async (req, res) => {
    try {
      const wallet = await Wallet.findOne({
        where: { userId: req.session.user.id },
        include: [{
          model: Transaction,
          limit: 5,
          separate: true,
          order: [['createdAt', 'DESC']]
        }]
      });

      if (!wallet) {
        req.flash('error', 'Кошелек не найден');
        return res.redirect('/');
      }

      res.render('dashboard', { wallet });
    } catch (error) {
      console.error('Dashboard error:', error);
      req.flash('error', 'Ошибка при загрузке панели управления');
      res.redirect('/');
    }
  },

  deposit: async (req, res) => {
    await handleTransaction(req, res, 'deposit');
  },

  payment: async (req, res) => {
    await handleTransaction(req, res, 'payment');
  },

  transfer: async (req, res) => {
    try {
      const { amount, recipientEmail, description } = req.body;
      const userId = req.session.user.id;

      const validationError = validateTransfer(req);
      if (validationError) return res.redirect('/wallet/dashboard');

      const amountNum = parseFloat(amount);

      const [senderWallet, recipient] = await Promise.all([
        Wallet.findOne({ where: { userId } }),
        User.findOne({
          where: { email: recipientEmail },
          include: [Wallet]
        })
      ]);

      if (!senderWallet) {
        req.flash('error', 'Кошелек не найден');
        return res.redirect('/wallet/dashboard');
      }

      if (!recipient?.Wallet) {
        req.flash('error', 'Получатель не найден');
        return res.redirect('/wallet/dashboard');
      }

      if (senderWallet.balance < amountNum) {
        req.flash('error', 'Недостаточно средств на счете');
        return res.redirect('/wallet/dashboard');
      }

      await require('../models').sequelize.transaction(async (t) => {
        senderWallet.balance -= amountNum;
        recipient.Wallet.balance += amountNum;

        await senderWallet.save({ transaction: t });
        await recipient.Wallet.save({ transaction: t });

        await Transaction.create({
          walletId: senderWallet.id,
          type: 'transfer',
          amount: amountNum,
          description: description || `Перевод пользователю ${recipientEmail}`,
          recipientEmail
        }, { transaction: t });

        await Transaction.create({
          walletId: recipient.Wallet.id,
          type: 'deposit',
          amount: amountNum,
          description: description || `Перевод от пользователя ${req.session.user.email}`
        }, { transaction: t });
      });

      req.flash('success', `Перевод на сумму ${amount} руб. выполнен успешно`);
      res.redirect('/wallet/dashboard');

    } catch (error) {
      console.error('Transfer error:', error);
      req.flash('error', 'Ошибка при переводе денег');
      res.redirect('/wallet/dashboard');
    }
  }
};

async function handleTransaction(req, res, type) {
  try {
    const { amount, description } = req.body;
    const userId = req.session.user.id;

    if (!amount || amount <= 0) {
      req.flash('error', 'Введите корректную сумму');
      return res.redirect('/wallet/dashboard');
    }

    const wallet = await Wallet.findOne({ where: { userId } });
    if (!wallet) {
      req.flash('error', 'Кошелек не найден');
      return res.redirect('/wallet/dashboard');
    }

    const amountNum = parseFloat(amount);

    if (type === 'payment' && wallet.balance < amountNum) {
      req.flash('error', 'Недостаточно средств на счете');
      return res.redirect('/wallet/dashboard');
    }

    if (type === 'deposit') {
      wallet.balance += amountNum;
    } else {
      wallet.balance -= amountNum;
    }

    await wallet.save();

    await Transaction.create({
      walletId: wallet.id,
      type,
      amount: amountNum,
      description: description || getDefaultDescription(type)
    });

    req.flash('success', getSuccessMessage(type, amount));
    res.redirect('/wallet/dashboard');

  } catch (error) {
    console.error(`${type} error:`, error);
    req.flash('error', `Ошибка при выполнении операции`);
    res.redirect('/wallet/dashboard');
  }
}

function validateTransfer(req) {
  const { amount, recipientEmail } = req.body;

  if (!amount || amount <= 0) {
    req.flash('error', 'Введите корректную сумму');
    return true;
  }

  if (!recipientEmail) {
    req.flash('error', 'Введите email получателя');
    return true;
  }

  if (recipientEmail === req.session.user.email) {
    req.flash('error', 'Нельзя переводить деньги самому себе');
    return true;
  }

  return false;
}

function getDefaultDescription(type) {
  const descriptions = {
    deposit: 'Пополнение счета',
    payment: 'Оплата покупки',
    transfer: 'Перевод средств'
  };
  return descriptions[type];
}

function getSuccessMessage(type, amount) {
  const messages = {
    deposit: `Кошелек пополнен на ${amount} руб.`,
    payment: `Оплата на сумму ${amount} руб. прошла успешно`
  };
  return messages[type];
}

module.exports = walletController;