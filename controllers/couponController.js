import couponServices from '../services/couponServices.js';
import validators from '../validators/index.js';
import languageUtility from '../utilities/languageUtility.js';

export const couponController = {
  // Validate and calculate discount
  validateCoupon: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let { code, subtotal } = req.body;
    let response = {};

    try {
      const validationResult = await validators.validateCoupon({ code, subtotal });
      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      let coupon = await couponServices.find({
        where: { code: code.toUpperCase(), isActive: true }
      });

      if (!coupon && code.toUpperCase() === 'CASHBACK50') {
        try {
          const CouponModel = (await import('../models/Coupon.js')).default;
          coupon = await CouponModel.findOneAndUpdate(
            { code: 'CASHBACK50' },
            {
              $setOnInsert: {
                code: 'CASHBACK50',
                discountPercent: 20,
                maxDiscount: 50,
                minOrderValue: 199,
                validFrom: new Date('2026-01-01'),
                validTo: new Date('2028-12-31'),
                isActive: true,
                description: 'Flat ₹50 Cashback on orders above ₹199.'
              }
            },
            { new: true, upsert: true }
          );
        } catch (seedErr) {}
      }

      if (!coupon) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.COUPON_INVALID;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const now = new Date();
      if (now < new Date(coupon.validFrom) || now > new Date(coupon.validTo)) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = constants.COUPON_EXPIRED;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      if (subtotal < (coupon.minOrderValue || 0)) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = `Minimum order value of ₹${coupon.minOrderValue} required for this coupon.`;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      let discountAmount = Math.round((subtotal * coupon.discountPercent) / 100);
      if (coupon.maxDiscount && discountAmount > coupon.maxDiscount) {
        discountAmount = coupon.maxDiscount;
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        message: constants.COUPON_APPLIED,
        couponId: coupon._id,
        code: coupon.code,
        discountPercent: coupon.discountPercent,
        discountAmount
      });
    } catch (error) {
      console.error('error on couponController.validateCoupon:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get active coupons
  getCoupons: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const coupons = await couponServices.findAll({
        where: { isActive: true, validTo: { $gte: new Date() } }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(coupons);
    } catch (error) {
      console.error('error on couponController.getCoupons:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Create new coupon (Admin)
  createCoupon: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let { code, discountPercent, maxDiscount, minOrderValue, validFrom, validTo } = req.body;
    let response = {};

    try {
      const validationResult = await validators.createCoupon({ code, discountPercent, validTo });
      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const existing = await couponServices.find({ where: { code: code.toUpperCase() } });
      if (existing) {
        response.error = constants.DUPLICATE_ACCOUNT_EXIST_ERROR;
        response.errorMessage = constants.COUPON_EXISTS;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const coupon = await couponServices.insert({
        code: code.toUpperCase(),
        discountPercent: parseFloat(discountPercent),
        maxDiscount: maxDiscount ? parseFloat(maxDiscount) : undefined,
        minOrderValue: minOrderValue ? parseFloat(minOrderValue) : 0,
        validFrom: validFrom ? new Date(validFrom) : new Date(),
        validTo: new Date(validTo)
      });

      res.statusCode = constants.CREATED_STATUS_CODE;
      return res.json(coupon);
    } catch (error) {
      console.error('error on couponController.createCoupon:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Deactivate coupon (Admin)
  deleteCoupon: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const updated = await couponServices.update({
        where: { _id: req.params.id },
        updateEntity: { isActive: false }
      });

      if (!updated) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = 'Coupon not found.';
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ message: constants.COUPON_DEACTIVATED });
    } catch (error) {
      console.error('error on couponController.deleteCoupon:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  }
};

export const {
  validateCoupon,
  getCoupons,
  createCoupon,
  deleteCoupon
} = couponController;

export default couponController;
