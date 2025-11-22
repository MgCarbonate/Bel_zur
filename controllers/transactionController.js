const { Transaction, Wallet } = require('../models');

const transactionController = {
  history: async (req, res) => {
    try {
      const userId = req.session.user.id;
      const page = parseInt(req.query.page) || 1;
      const limit = 10;
      const offset = (page - 1) * limit;

      const wallet = await Wallet.findOne({ where: { userId } });
      if (!wallet) {
        req.flash('error', 'Кошелек не найден');
        return res.redirect('/wallet/dashboard');
      }

      const { count, rows: transactions } = await Transaction.findAndCountAll({
        where: { walletId: wallet.id },
        order: [['createdAt', 'DESC']],
        limit,
        offset
      });

      const totalPages = Math.ceil(count / limit);

      res.render('transactions', {
        transactions,
        currentPage: page,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      });
    } catch (error) {
      console.error('Transaction history error:', error);
      req.flash('error', 'Ошибка при загрузке истории транзакций');
      res.redirect('/wallet/dashboard');
    }
  }
};

module.exports = transactionController;