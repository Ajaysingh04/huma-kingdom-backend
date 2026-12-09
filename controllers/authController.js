import userServices from '../services/userServices.js';
import restaurantServices from '../services/restaurantServices.js';
import validators from '../validators/index.js';
import languageUtility from '../utilities/languageUtility.js';
import jwtUtility from '../utilities/jwtUtility.js';
import passwordUtility from '../utilities/passwordUtility.js';
import uuidUtility from '../utilities/uuidUtility.js';
import sendEmail, { generateOtpEmailHtml, generateWelcomeEmailHtml } from '../utilities/emailUtility.js';

export const authController = {
  // Register new account & dispatch OTP
  signup: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let { name, email, password, role } = req.body;
    let response = {};

    try {
      const validationResult = await validators.signUp({ name, email, password });
      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      // Check existing account (case-insensitive)
      const cleanEmail = (email || '').trim().toLowerCase();
      const existingUser = await userServices.find({ 
        where: { email: { $regex: new RegExp(`^${cleanEmail}$`, 'i') } } 
      });

      if (existingUser) {
        if (!existingUser.isVerified) {
          // Unverified account: refresh details, generate fresh OTP, and resend
          const otpCode = uuidUtility.generateOtp(6);
          const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

          await userServices.update({
            where: { _id: existingUser._id },
            updateEntity: {
              name: name || existingUser.name,
              phone: req.body.phone || existingUser.phone,
              password, // Pre-save hook hashes password
              otp: { code: otpCode, expiresAt: otpExpires }
            }
          });

          try {
            await sendEmail({
              email: existingUser.email,
              subject: 'Appsica Food - Your 6-Digit Verification OTP 🍽️',
              html: generateOtpEmailHtml({ name: existingUser.name, otp: otpCode, type: 'Account Verification' })
            });
          } catch (e) {
            console.warn('Signup resend OTP email warning:', e.message);
          }

          res.statusCode = constants.SUCCESS_STATUS_CODE;
          return res.json({
            success: true,
            requireOtp: true,
            message: 'A fresh 6-digit verification code has been sent to your email.',
            email: existingUser.email,
            name: existingUser.name
          });
        }

        // Account is already verified
        response.error = constants.DUPLICATE_ACCOUNT_EXIST_ERROR;
        response.errorMessage = 'An account with this email already exists. Please Sign In.';
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const otpCode = uuidUtility.generateOtp(6);
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      const newUser = await userServices.insert({
        name,
        email: cleanEmail,
        phone: req.body.phone,
        password, // Pre-save hook hashes password
        role: role || 'user',
        isVerified: false,
        otp: { code: otpCode, expiresAt: otpExpires }
      });

      if (!newUser) {
        response.error = constants.SOMETHING_WENT_WRONG_TYPE;
        response.errorMessage = constants.SOMETHING_WENT_WRONG;
        res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
        return res.json(response);
      }

      // If registered as restaurant partner, auto-create restaurant entity
      if (role === 'partner') {
        const restName = req.body.restaurantName || `${name}'s Kitchen`;
        try {
          await restaurantServices.insert({
            name: restName,
            description: 'Authentic Food & Specialities',
            bannerImage: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200&q=80',
            image: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200&q=80',
            owner: newUser._id,
            phone: req.body.phone || '9876543210',
            address: { street: 'Main Commercial Hub', city: 'Indore', state: 'MP', zipCode: '452001' },
            cuisineTypes: ['North Indian', 'Fast Food'],
            costForTwo: 350,
            deliveryTime: 25,
            isActive: true,
            rating: 4.8,
            reviewsCount: 1
          });
        } catch (rErr) {
          console.warn('Auto restaurant creation warning:', rErr.message);
        }
      }

      // Send branded verification OTP email
      try {
        await sendEmail({
          email: newUser.email,
          subject: 'Appsica Food - Your 6-Digit Verification OTP 🍽️',
          html: generateOtpEmailHtml({ name: newUser.name, otp: otpCode, type: 'Account Verification' })
        });
      } catch (e) {
        console.warn('Signup OTP email dispatch error:', e.message);
      }

      res.statusCode = constants.CREATED_STATUS_CODE;
      return res.json({
        success: true,
        requireOtp: true,
        message: 'A 6-digit verification code has been sent to your email address.',
        email: newUser.email,
        name: newUser.name
      });
    } catch (error) {
      console.error('error on authController.signup:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Verify OTP code
  verifyOtp: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let { email, code } = req.body;
    let response = {};

    try {
      const cleanEmail = (email || '').trim().toLowerCase();
      const validationResult = await validators.verifyOtp({ email: cleanEmail, code });
      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const user = await userServices.find({ 
        where: { email: { $regex: new RegExp(`^${cleanEmail}$`, 'i') } } 
      });
      if (!user) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.NO_ACCOUNT_WITH_EMAIL;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const cleanCode = String(code || '').trim();
      if (!user.otp || String(user.otp.code).trim() !== cleanCode || new Date() > new Date(user.otp.expiresAt)) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = constants.OTP_INVALID_OR_EXPIRED || 'Invalid or expired verification code';
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const accessToken = jwtUtility.generateAccessToken(user);
      const refreshToken = jwtUtility.generateRefreshToken(user);

      await userServices.update({
        where: { _id: user._id },
        updateEntity: {
          isVerified: true,
          otp: undefined,
          refreshToken
        }
      });

      // Send branded welcome email upon successful verification
      try {
        sendEmail({
          email: user.email,
          subject: 'Welcome to Appsica Food! 🍽️',
          html: generateWelcomeEmailHtml({ name: user.name, role: user.role || 'customer' })
        }).catch((e) => console.warn('Welcome email error:', e.message));
      } catch (e) {}

      jwtUtility.sendRefreshTokenCookie(res, refreshToken);

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        success: true,
        message: constants.ACCOUNT_VERIFIED_SUCCESS || 'Account verified successfully!',
        token: accessToken,
        user: {
          _id: user._id,
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role
        }
      });
    } catch (error) {
      console.error('error on authController.verifyOtp:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Resend verification OTP
  resendOtp: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let { email } = req.body;
    let response = {};

    try {
      const cleanEmail = (email || '').trim().toLowerCase();
      const user = await userServices.find({ 
        where: { email: { $regex: new RegExp(`^${cleanEmail}$`, 'i') } } 
      });
      if (!user) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.NO_ACCOUNT_WITH_EMAIL;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const otpCode = uuidUtility.generateOtp(6);
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

      await userServices.update({
        where: { _id: user._id },
        updateEntity: {
          isVerified: false,
          otp: { code: otpCode, expiresAt: otpExpires }
        }
      });

      await sendEmail({
        email: user.email,
        subject: 'Appsica Food - Your Verification OTP 🍽️',
        html: generateOtpEmailHtml({ name: user.name, otp: otpCode, type: 'Account Verification' })
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ 
        success: true,
        message: constants.OTP_SENT_SUCCESS || 'A fresh 6-digit OTP has been sent to your email.' 
      });
    } catch (error) {
      console.error('error on authController.resendOtp:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Login with credentials
  login: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let { email, password, portal } = req.body;
    let response = {};

    try {
      const validationResult = await validators.login({ email, password });
      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const cleanEmail = (email || '').trim().toLowerCase();

      // Fetch user with case-insensitive email search
      let user = await userServices.find({ 
        where: { email: { $regex: new RegExp(`^${cleanEmail}$`, 'i') } } 
      });

      if (!user) {
        response.error = constants.UNAUTHORIZED_TYPE_ERROR;
        response.errorMessage = constants.INVALID_CREDENTIALS;
        res.statusCode = constants.UNAUTHORIZED_STATUS_CODE;
        return res.json(response);
      }

      const isMatch = await passwordUtility.comparePassword(password, user.password);
      if (!isMatch) {
        response.error = constants.UNAUTHORIZED_TYPE_ERROR;
        response.errorMessage = constants.INVALID_CREDENTIALS;
        res.statusCode = constants.UNAUTHORIZED_STATUS_CODE;
        return res.json(response);
      }

      // Role is never escalated based on the login portal. A 'user' cannot become
      // 'partner'/'delivery' by logging in via that portal; role changes must be
      // admin-initiated after verification/KYC.
      let updatedRole = user.role;

      const accessToken = jwtUtility.generateAccessToken({ ...user.toObject ? user.toObject() : user, role: updatedRole });
      const refreshToken = jwtUtility.generateRefreshToken(user);

      await userServices.update({
        where: { _id: user._id },
        updateEntity: { 
          isVerified: true,
          role: updatedRole,
          refreshToken 
        }
      });

      // Ensure partner has a restaurant entity linked
      if (updatedRole === 'partner') {
        try {
          let rest = await restaurantServices.find({ where: { owner: user._id } });
          if (!rest) {
            await restaurantServices.insert({
              name: `${user.name}'s Kitchen`,
              description: 'Authentic Food & Specialities',
              bannerImage: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200&q=80',
              image: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200&q=80',
              owner: user._id,
              phone: user.phone || '9876543210',
              address: { street: 'Main Commercial Hub', city: 'Indore', state: 'MP', zipCode: '452001' },
              cuisineTypes: ['North Indian', 'Fast Food'],
              costForTwo: 350,
              deliveryTime: 25,
              isActive: true,
              rating: 4.8,
              reviewsCount: 1
            });
          }
        } catch (rErr) {
          console.warn('Auto restaurant check:', rErr.message);
        }
      }

      jwtUtility.sendRefreshTokenCookie(res, refreshToken);

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        success: true,
        message: constants.LOGIN_SUCCESS,
        token: accessToken,
        user: {
          _id: user._id,
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: updatedRole,
          avatar: user.avatar
        }
      });
    } catch (error) {
      console.error('error on authController.login:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Token refresh
  refresh: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const token = req.cookies?.refreshToken;
    let response = {};

    if (!token) {
      response.error = constants.UNAUTHORIZED_TYPE_ERROR;
      response.errorMessage = constants.NO_REFRESH_TOKEN;
      res.statusCode = constants.UNAUTHORIZED_STATUS_CODE;
      return res.json(response);
    }

    try {
      const decoded = jwtUtility.verifyRefreshToken(token);
      const user = await userServices.findById(decoded.id);

      if (!user || user.refreshToken !== token) {
        response.error = constants.FORBIDDEN_TYPE_ERROR;
        response.errorMessage = constants.INVALID_REFRESH_TOKEN;
        res.statusCode = constants.FORBIDDEN_STATUS_CODE;
        return res.json(response);
      }

      const newAccessToken = jwtUtility.generateAccessToken(user);
      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ token: newAccessToken });
    } catch (error) {
      response.error = constants.FORBIDDEN_TYPE_ERROR;
      response.errorMessage = constants.INVALID_REFRESH_TOKEN;
      res.statusCode = constants.FORBIDDEN_STATUS_CODE;
      return res.json(response);
    }
  },

  // Logout
  logout: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const token = req.cookies?.refreshToken;

    try {
      if (token) {
        await userServices.update({
          where: { refreshToken: token },
          updateEntity: { refreshToken: undefined }
        });
      }

      res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax'
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ message: constants.LOGOUT_SUCCESS });
    } catch (error) {
      console.error('error on authController.logout:', error);
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json({ message: constants.SOMETHING_WENT_WRONG });
    }
  },

  // Forgot password
  forgotPassword: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let { email } = req.body;
    let response = {};

    try {
      const validationResult = await validators.forgotPassword({ email });
      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const cleanEmail = (email || '').trim().toLowerCase();
      const user = await userServices.find({ 
        where: { email: { $regex: new RegExp(`^${cleanEmail}$`, 'i') } } 
      });
      if (!user) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.NO_ACCOUNT_WITH_EMAIL;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const resetOtp = uuidUtility.generateOtp(6);
      const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

      await userServices.update({
        where: { _id: user._id },
        updateEntity: {
          otp: { code: resetOtp, expiresAt: expires }
        }
      });

      await sendEmail({
        email: user.email,
        subject: 'Appsica Food - Password Reset OTP',
        html: generateOtpEmailHtml({ name: user.name, otp: resetOtp, type: 'Password Reset' })
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ message: constants.PASSWORD_RESET_OTP_SENT });
    } catch (error) {
      console.error('error on authController.forgotPassword:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Reset password
  resetPassword: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let { email, code, newPassword } = req.body;
    let response = {};

    try {
      const cleanEmail = (email || '').trim().toLowerCase();
      const validationResult = await validators.resetPassword({ email: cleanEmail, code, newPassword });
      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const user = await userServices.find({ 
        where: { email: { $regex: new RegExp(`^${cleanEmail}$`, 'i') } } 
      });
      if (!user) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.NO_ACCOUNT_WITH_EMAIL;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const cleanCode = String(code || '').trim();
      if (!user.otp || String(user.otp.code).trim() !== cleanCode || new Date() > new Date(user.otp.expiresAt)) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = constants.OTP_INVALID_OR_EXPIRED;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      // Hash password and save
      const hashedPassword = await passwordUtility.hashPassword(newPassword);
      await userServices.update({
        where: { _id: user._id },
        updateEntity: {
          password: hashedPassword,
          otp: undefined
        }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ message: constants.PASSWORD_RESET_SUCCESS });
    } catch (error) {
      console.error('error on authController.resetPassword:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Google OAuth Success redirect
  googleSuccess: async (req, res) => {
    if (req.user) {
      const user = req.user;
      const accessToken = jwtUtility.generateAccessToken(user);
      const refreshToken = jwtUtility.generateRefreshToken(user);

      await userServices.update({
        where: { _id: user._id },
        updateEntity: { refreshToken }
      });

      jwtUtility.sendRefreshTokenCookie(res, refreshToken);
      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
      res.redirect(`${clientUrl}/auth-callback?token=${accessToken}`);
    } else {
      res.status(401).json({ message: 'Google Authentication failed' });
    }
  },

  // Sync Clerk User with MongoDB
  clerkSync: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { clerkId, email, name, avatar, role } = req.body;
    let response = {};

    const effectiveRole = (role && ['user', 'customer', 'delivery', 'partner', 'admin'].includes(role)) 
      ? (role === 'customer' ? 'user' : role) 
      : 'user';

    try {
      let user = await userServices.find({ where: { clerkId } });
      if (!user) {
        user = await userServices.find({ where: { email } });
        if (user) {
          let targetRole = user.role;
          if (effectiveRole !== 'user' && user.role !== 'admin') {
            targetRole = effectiveRole;
          }
          user = await userServices.update({
            where: { _id: user._id },
            updateEntity: {
              clerkId,
              avatar: avatar || user.avatar,
              role: targetRole
            }
          });
        } else {
          user = await userServices.insert({
            clerkId,
            name: name || 'User',
            email,
            avatar,
            role: effectiveRole,
            isVerified: true,
            password: Math.random().toString(36).slice(-8)
          });
        }
      } else if (effectiveRole !== 'user' && user.role !== 'admin' && user.role !== effectiveRole) {
        user = await userServices.update({
          where: { _id: user._id },
          updateEntity: { role: effectiveRole }
        });
      }

      const activeRole = user.role || effectiveRole;

      if (activeRole === 'partner') {
        try {
          let rest = await restaurantServices.find({ where: { owner: user._id } });
          if (!rest) {
            await restaurantServices.insert({
              name: `${user.name || 'Partner'}'s Kitchen`,
              description: 'Authentic Food & Specialities',
              bannerImage: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200&q=80',
              image: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200&q=80',
              owner: user._id,
              phone: user.phone || '9876543210',
              address: { street: 'Main Commercial Hub', city: 'Indore', state: 'MP', zipCode: '452001' },
              cuisineTypes: ['North Indian', 'Fast Food'],
              costForTwo: 350,
              deliveryTime: 25,
              isActive: true,
              rating: 4.8,
              reviewsCount: 1
            });
          }
        } catch (rErr) {
          console.warn('Auto restaurant check on clerkSync:', rErr.message);
        }
      }

      const accessToken = jwtUtility.generateAccessToken({ ...user.toObject ? user.toObject() : user, role: activeRole });
      const refreshToken = jwtUtility.generateRefreshToken(user);

      await userServices.update({
        where: { _id: user._id },
        updateEntity: { refreshToken, role: activeRole }
      });

      jwtUtility.sendRefreshTokenCookie(res, refreshToken);

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        message: constants.CLERK_SYNC_SUCCESS,
        token: accessToken,
        user: {
          id: user._id,
          _id: user._id,
          name: user.name,
          email: user.email,
          role: activeRole,
          avatar: user.avatar
        }
      });
    } catch (error) {
      console.error('error on authController.clerkSync:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  }
};

// Also export individual named methods for compatibility
export const {
  signup,
  verifyOtp,
  resendOtp,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  googleSuccess,
  clerkSync
} = authController;

export default authController;
