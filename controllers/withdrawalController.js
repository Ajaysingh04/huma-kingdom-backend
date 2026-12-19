import withdrawalServices from '../services/withdrawalServices.js';
import userServices from '../services/userServices.js';
import orderServices from '../services/orderServices.js';
import validators from '../validators/index.js';
import languageUtility from '../utilities/languageUtility.js';

export const withdrawalController = {
  // Request a withdrawal (Delivery partner)
  requestWithdrawal: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { amount, bankName, accountHolderName, accountNumber, ifscCode } = req.body;
    let response = {};

    try {
      const validationResult = await validators.requestWithdrawal({
        amount,
        bankName,
        accountHolderName,
        accountNumber,
        ifscCode
      });

      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const userId = req.user._id || res.locals.userData?._id;

      // Verify the partner has enough available balance (earnings - prior withdrawals)
      const deliveredOrders = await orderServices.findAll({
        where: { deliveryPartner: userId, status: 'delivered' }
      });
      const totalEarnings = deliveredOrders.reduce(
        (sum, o) => sum + (o.billDetails?.deliveryFee || 40), 0
      );
      const priorWithdrawals = await withdrawalServices.findAll({
        where: { deliveryPartner: userId, status: { $ne: 'rejected' } }
      });
      const totalWithdrawn = priorWithdrawals.reduce(
        (sum, w) => sum + (Number(w.amount) || 0), 0
      );
      const availableBalance = totalEarnings - totalWithdrawn;

      if (parseFloat(amount) > availableBalance) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = `Insufficient balance. Available: ₹${availableBalance}`;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      // Update user bank details
      await userServices.update({
        where: { _id: userId },
        updateEntity: {
          bankDetails: { bankName, accountHolderName, accountNumber, ifscCode }
        }
      });

      const withdrawal = await withdrawalServices.insert({
        deliveryPartner: userId,
        amount: parseFloat(amount),
        bankDetails: {
          bankName,
          accountHolderName,
          accountNumber,
          ifscCode
        }
      });

      res.statusCode = constants.CREATED_STATUS_CODE;
      return res.json(withdrawal);
    } catch (error) {
      console.error('error on withdrawalController.requestWithdrawal:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get all withdrawals (Admin)
  getWithdrawals: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const withdrawals = await withdrawalServices.findAll({
        populate: { path: 'deliveryPartner', select: 'name email phone' },
        sort: { createdAt: -1 }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(withdrawals);
    } catch (error) {
      console.error('error on withdrawalController.getWithdrawals:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Update withdrawal status (Admin)
  updateWithdrawalStatus: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { status } = req.body;
    let response = {};

    try {
      if (!['pending', 'approved', 'rejected'].includes(status)) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = 'Invalid status parameter.';
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const updated = await withdrawalServices.update({
        where: { _id: req.params.id },
        updateEntity: { status }
      });

      if (!updated) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.WITHDRAWAL_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(updated);
    } catch (error) {
      console.error('error on withdrawalController.updateWithdrawalStatus:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get delivery analytics for a partner (Admin)
  getWithdrawalAnalytics: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const partnerId = req.params.partnerId;
    let response = {};

    try {
      const orders = await orderServices.findAll({
        where: { deliveryPartner: partnerId, status: 'delivered' },
        populate: { path: 'restaurant', select: 'name deliveryAddress' },
        sort: { createdAt: -1 }
      });

      let totalDeliveries = orders.length;
      let totalRevenue = 0;
      let totalPayout = 0;

      const deliveryDetails = orders.map((order) => {
        const orderGrandTotal = order.billDetails?.grandTotal || 0;
        const payout = order.billDetails?.deliveryFee || 40;
        totalRevenue += orderGrandTotal;
        totalPayout += payout;

        let timeTaken = 0;
        if (order.deliveredAt && order.createdAt) {
          timeTaken = Math.round((new Date(order.deliveredAt) - new Date(order.createdAt)) / 60000);
        }

        return {
          orderId: order._id,
          restaurantName: order.restaurant?.name || 'Appsica Restaurant',
          customerAddress: `${order.deliveryAddress?.street || ''}, ${order.deliveryAddress?.city || ''}`,
          amount: orderGrandTotal,
          payout,
          timeTakenMinutes: timeTaken,
          date: order.deliveredAt || order.updatedAt
        };
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        totalDeliveries,
        totalRevenue,
        totalPayout,
        deliveryDetails
      });
    } catch (error) {
      console.error('error on withdrawalController.getWithdrawalAnalytics:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get my earnings (Delivery Partner)
  getMyEarnings: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const partnerId = req.user._id || res.locals.userData?._id;

      const orders = await orderServices.findAll({
        where: { deliveryPartner: partnerId, status: 'delivered' },
        populate: { path: 'restaurant', select: 'name' }
      });

      let totalEarnings = 0;
      let todayEarnings = 0;
      const todayInIndia = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
      }).format(new Date());
      const orderTransactions = orders.map(order => {
        const payout = order.billDetails?.deliveryFee || 40;
        totalEarnings += payout;
        const earnedAt = order.deliveredAt || order.updatedAt;
        if (earnedAt && new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
        }).format(new Date(earnedAt)) === todayInIndia) todayEarnings += payout;
        return {
          id: order._id.toString(),
          type: 'Delivery Earnings',
          res: order.restaurant?.name || 'Unknown',
          amt: payout,
          date: order.deliveredAt || order.updatedAt,
          isCredit: true
        };
      });

      const withdrawals = await withdrawalServices.findAll({
        where: { deliveryPartner: partnerId, status: { $ne: 'rejected' } }
      });

      let totalWithdrawn = 0;
      const withdrawalTransactions = withdrawals.map(w => {
        totalWithdrawn += w.amount;
        return {
          id: w._id.toString(),
          type: 'Bank Withdrawal',
          res: `Status: ${w.status}`,
          amt: -w.amount,
          date: w.createdAt,
          isCredit: false
        };
      });

      const availableBalance = totalEarnings - totalWithdrawn;

      // Combine and sort by date descending
      const transactions = [...orderTransactions, ...withdrawalTransactions].sort((a, b) => new Date(b.date) - new Date(a.date));

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        todayEarnings,
        totalEarnings,
        totalWithdrawn,
        availableBalance,
        totalDeliveries: orders.length,
        transactions
      });
    } catch (error) {
      console.error('error on withdrawalController.getMyEarnings:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  }
};

export const {
  requestWithdrawal,
  getWithdrawals,
  updateWithdrawalStatus,
  getWithdrawalAnalytics,
  getMyEarnings
} = withdrawalController;

export default withdrawalController;
