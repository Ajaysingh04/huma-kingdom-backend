import userServices from '../services/userServices.js';
import couponServices from '../services/couponServices.js';
import languageUtility from '../utilities/languageUtility.js';

const SPIN_PRIZES = [
  { type: 'discount', label: '10% OFF', code: 'SPIN10', val: 10 },
  { type: 'free_delivery', label: 'Free Delivery', code: 'SPINFREE', val: 0 },
  { type: 'coins', label: '50 Coins', code: '', val: 50 },
  { type: 'coins', label: '100 Coins', code: '', val: 100 },
  { type: 'cashback', label: '15% Cashback', code: 'SPINCB', val: 15 }
];

export const rewardsController = {
  // Spin & Win Wheel
  spinWheel: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      const user = await userServices.findById(userId);

      if (!user) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = 'User not found.';
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const loyalty = user.loyalty || { coins: 0, level: 'Bronze', badges: [] };
      const now = new Date();

      if (loyalty.lastSpin) {
        const diffMs = now - new Date(loyalty.lastSpin);
        const diffHours = diffMs / (1000 * 60 * 60);
        if (diffHours < 24) {
          const hours = Math.floor(24 - diffHours);
          const mins = Math.floor((24 - diffHours - hours) * 60);
          response.error = constants.VALIDATION_TYPE_ERROR;
          response.errorMessage = `You have already spun the wheel today. Try again in ${hours}h ${mins}m.`;
          res.statusCode = constants.VALIDATION_STATUS_CODE;
          return res.json(response);
        }
      }

      const prize = SPIN_PRIZES[Math.floor(Math.random() * SPIN_PRIZES.length)];

      if (prize.type === 'coins') {
        loyalty.coins = (loyalty.coins || 0) + prize.val;
      } else if (prize.code) {
        const existingCoupon = await couponServices.find({ where: { code: prize.code } });
        if (!existingCoupon) {
          await couponServices.insert({
            code: prize.code,
            discountPercent: prize.val > 0 ? prize.val : 10,
            isActive: true,
            minOrderValue: 200,
            validTo: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          });
        }
      }

      const badges = loyalty.badges || [];
      if (!badges.includes('Lucky Spinner')) badges.push('Lucky Spinner');

      // Update level
      if (loyalty.coins >= 1000) {
        loyalty.level = 'Platinum';
        if (!badges.includes('Platinum Club')) badges.push('Platinum Club');
      } else if (loyalty.coins >= 500) {
        loyalty.level = 'Gold';
        if (!badges.includes('Gold VIP')) badges.push('Gold VIP');
      } else if (loyalty.coins >= 200) {
        loyalty.level = 'Silver';
        if (!badges.includes('Silver Rising')) badges.push('Silver Rising');
      } else {
        loyalty.level = 'Bronze';
      }

      loyalty.badges = badges;
      loyalty.lastSpin = now;

      await userServices.update({
        where: { _id: userId },
        updateEntity: { loyalty }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        success: true,
        message: `Congratulations! You won: ${prize.label}`,
        prize,
        loyalty
      });
    } catch (error) {
      console.error('error on rewardsController.spinWheel:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get rewards information
  getRewardsInfo: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      const user = await userServices.findById(userId);

      if (!user) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = 'User not found.';
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        success: true,
        loyalty: user.loyalty || { coins: 0, level: 'Bronze', badges: [] }
      });
    } catch (error) {
      console.error('error on rewardsController.getRewardsInfo:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  }
};

export const {
  spinWheel,
  getRewardsInfo
} = rewardsController;

export default rewardsController;
