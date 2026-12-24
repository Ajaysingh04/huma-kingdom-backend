import userServices from '../services/userServices.js';
import languageUtility from '../utilities/languageUtility.js';
import passwordUtility from '../utilities/passwordUtility.js';

export const userController = {
  // Get currently logged-in user profile
  getProfile: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id || res.locals.userData?.id;
      const user = await userServices.findById(userId, { select: '-password -otp -searchHistory' });

      if (!user) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = 'User profile not found.';
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(user);
    } catch (error) {
      console.error('error on userController.getProfile:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Update user profile details (name, email, phone, addresses)
  updateProfile: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let { name, email, phone, alternatePhone, addresses, bankDetails, deliveryDetails } = req.body;
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      const existingUser = await userServices.findById(userId);

      if (!existingUser) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = 'User not found.';
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      // If updating email, check for duplicates
      if (email && email !== existingUser.email) {
        const checkEmail = await userServices.find({ where: { email, _id: { $ne: userId } } });
        if (checkEmail) {
          response.error = constants.DUPLICATE_ACCOUNT_EXIST_ERROR;
          response.errorMessage = constants.DUPLICATE_EMAIL_EXIST;
          res.statusCode = constants.VALIDATION_STATUS_CODE;
          return res.json(response);
        }
      }

      const updateEntity = {};
      if (name !== undefined) updateEntity.name = name;
      if (email !== undefined) updateEntity.email = email;
      if (phone !== undefined) updateEntity.phone = phone;
      if (alternatePhone !== undefined) updateEntity.alternatePhone = alternatePhone;
      if (addresses !== undefined) updateEntity.addresses = addresses;
      if (bankDetails !== undefined) updateEntity.bankDetails = bankDetails;
      if (deliveryDetails !== undefined) updateEntity.deliveryDetails = deliveryDetails;

      const updatedUser = await userServices.update({
        where: { _id: userId },
        updateEntity
      });

      // Remove sensitive fields
      delete updatedUser.password;
      delete updatedUser.otp;

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(updatedUser);
    } catch (error) {
      console.error('error on userController.updateProfile:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Update user avatar
  updateProfilePicture: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      if (!req.fileUrl) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = constants.NO_IMAGE_UPLOADED;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const updatedUser = await userServices.update({
        where: { _id: userId },
        updateEntity: { avatar: req.fileUrl }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        avatar: updatedUser.avatar
      });
    } catch (error) {
      console.error('error on userController.updateProfilePicture:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Submit delivery partner KYC
  submitKyc: async (req, res) => {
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

      if (!['delivery', 'partner', 'user'].includes(user.role)) {
        response.error = constants.FORBIDDEN_TYPE_ERROR;
        response.errorMessage = constants.ONLY_DELIVERY_KYC;
        res.statusCode = constants.FORBIDDEN_STATUS_CODE;
        return res.json(response);
      }

      const fileUrls = req.fileUrls || {};
      const bodyDocs = req.body?.docs || {};
      const prevDocs = user.kyc?.docs || {};
      const mergeDoc = (key, fallbackUrl) => {
        const nextUrl = fallbackUrl || bodyDocs[key]?.url || prevDocs[key]?.url || '';
        const isReupload = Boolean(fallbackUrl || (bodyDocs[key]?.url && bodyDocs[key]?.url !== prevDocs[key]?.url));
        return {
          url: nextUrl,
          status: isReupload ? 'pending' : (prevDocs[key]?.status || 'pending'),
          reason: isReupload ? '' : (prevDocs[key]?.reason || '')
        };
      };

      const kycData = {
        status: 'pending',
        submittedAt: new Date(),
        pan: fileUrls.pan?.[0] || bodyDocs.passbook?.url || user.kyc?.pan,
        aadhar: fileUrls.aadhar?.[0] || bodyDocs.aadhaar?.url || user.kyc?.aadhar,
        license: fileUrls.license?.[0] || bodyDocs.licence?.url || user.kyc?.license,
        selfieVideo: fileUrls.video?.[0] || bodyDocs.selfie?.url || user.kyc?.selfieVideo,
        docs: {
          aadhaar: mergeDoc('aadhaar', fileUrls.aadhar?.[0]),
          licence: mergeDoc('licence', fileUrls.license?.[0]),
          passbook: mergeDoc('passbook', fileUrls.pan?.[0]),
          selfie: mergeDoc('selfie', fileUrls.video?.[0])
        }
      };

      const updatedUser = await userServices.update({
        where: { _id: userId },
        updateEntity: { kyc: kycData }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        message: constants.KYC_SUBMIT_SUCCESS,
        user: {
          _id: updatedUser._id,
          name: updatedUser.name,
          email: updatedUser.email,
          role: updatedUser.role,
          avatar: updatedUser.avatar,
          kyc: updatedUser.kyc
        }
      });
    } catch (error) {
      console.error('error on userController.submitKyc:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get all users (Admin only)
  getAllUsers: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const users = await userServices.findAll({
        select: '-password -otp -searchHistory',
        sort: { createdAt: -1 }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(users);
    } catch (error) {
      console.error('error on userController.getAllUsers:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Update KYC Status (Admin only)
  updateKycStatus: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { status } = req.body;
    let response = {};

    try {
      if (!['pending', 'pending_review', 'approved', 'rejected'].includes(status)) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = constants.INVALID_KYC_STATUS;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const targetId = req.params.id || req.params.userId;
      const updatePayload = { 'kyc.status': status };
      if (status === 'approved') {
        updatePayload['kyc.docs.aadhaar.status'] = 'verified';
        updatePayload['kyc.docs.licence.status'] = 'verified';
        updatePayload['kyc.docs.passbook.status'] = 'verified';
        updatePayload['kyc.docs.selfie.status'] = 'verified';
      }

      const updatedUser = await userServices.update({
        where: { _id: targetId },
        updateEntity: updatePayload
      });

      if (!updatedUser) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = 'User not found.';
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(updatedUser);
    } catch (error) {
      console.error('error on userController.updateKycStatus:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Verify or Reject an individual KYC document (1-by-1 Admin check)
  verifyKycDocument: async (req, res) => {
    try {
      const targetId = req.params.id || req.params.userId;
      const { docKey, status, reason = '' } = req.body;
      if (!['aadhaar', 'licence', 'passbook', 'selfie'].includes(docKey)) {
        return res.status(400).json({ errorMessage: 'Invalid document key' });
      }
      if (!['pending', 'verified', 'rejected'].includes(status)) {
        return res.status(400).json({ errorMessage: 'Invalid document status' });
      }

      const updateFields = {};
      updateFields[`kyc.docs.${docKey}.status`] = status;
      updateFields[`kyc.docs.${docKey}.reason`] = reason;
      if (status === 'rejected') {
        updateFields['kyc.status'] = 'rejected';
      }

      const updatedUser = await userServices.update({
        where: { _id: targetId },
        updateEntity: updateFields
      });
      if (!updatedUser) {
        return res.status(404).json({ errorMessage: 'User not found.' });
      }
      return res.status(200).json({ success: true, user: updatedUser });
    } catch (error) {
      console.error('error on userController.verifyKycDocument:', error);
      return res.status(500).json({ errorMessage: 'Something went wrong' });
    }
  },

  // Update user role (Admin only)
  updateUserRole: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { role } = req.body;
    let response = {};

    try {
      const updatedUser = await userServices.update({
        where: { _id: req.params.id || req.params.userId },
        updateEntity: { role }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(updatedUser);
    } catch (error) {
      console.error('error on userController.updateUserRole:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Toggle user active status (Admin only)
  toggleUserStatus: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { isActive } = req.body || {};
    let response = {};

    try {
      const targetId = req.params.id || req.params.userId;
      let nextActive = isActive;
      if (nextActive === undefined) {
        const existing = await userServices.findById(targetId);
        nextActive = existing ? existing.isActive === false : true;
      }
      const updatedUser = await userServices.update({
        where: { _id: targetId },
        updateEntity: { isActive: Boolean(nextActive), ...(nextActive ? {} : { isOnline: false }) }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(updatedUser);
    } catch (error) {
      console.error('error on userController.toggleUserStatus:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Toggle delivery rider online/offline status (Admin only)
  toggleUserOnline: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { isOnline } = req.body || {};
    let response = {};

    try {
      const targetId = req.params.id || req.params.userId;
      let nextOnline = isOnline;
      if (nextOnline === undefined) {
        const existing = await userServices.findById(targetId);
        nextOnline = existing ? !existing.isOnline : true;
      }
      const updatedUser = await userServices.update({
        where: { _id: targetId },
        updateEntity: { isOnline: Boolean(nextOnline) }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(updatedUser);
    } catch (error) {
      console.error('error on userController.toggleUserOnline:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Update user password
  updatePassword: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const { currentPassword, newPassword } = req.body;
      const userId = req.user._id || res.locals.userData?._id;

      if (!currentPassword || !newPassword) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = 'Please provide both current and new password.';
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const user = await userServices.findById(userId);
      if (!user) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = 'User not found.';
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      if (user.clerkId) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = 'Please change your password through your authentication provider.';
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const isMatch = await passwordUtility.comparePassword(currentPassword, user.password);
      if (!isMatch) {
        response.error = constants.UNAUTHORIZED_TYPE_ERROR;
        response.errorMessage = 'Incorrect current password.';
        res.statusCode = constants.UNAUTHORIZED_STATUS_CODE;
        return res.json(response);
      }

      const hashedPassword = await passwordUtility.hashPassword(newPassword);
      await userServices.update({
        where: { _id: userId },
        updateEntity: { password: hashedPassword }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ message: 'Password updated successfully' });
    } catch (error) {
      console.error('error on userController.updatePassword:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Delete user account permanently from MongoDB Database
  deleteProfile: async (req, res) => {
    const myLang = res.locals?.language || 'en';
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const userId = req.user?._id || res.locals?.userData?._id || res.locals?.userData?.id;
      if (!userId) {
        response.error = constants.UNAUTHORIZED_TYPE_ERROR || 'UNAUTHORIZED';
        response.errorMessage = 'Authentication required to delete account.';
        res.statusCode = 401;
        return res.json(response);
      }

      const deleted = await userServices.delete({ where: { _id: userId } });

      if (!deleted) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = 'User not found or already deleted.';
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      response.success = true;
      response.message = 'Account and user data permanently deleted from database.';
      return res.json(response);
    } catch (error) {
      console.error('error on userController.deleteProfile:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  }
};

export const {
  getProfile,
  updateProfile,
  updateProfilePicture,
  submitKyc,
  getAllUsers,
  verifyKycDocument,
  updateKycStatus,
  updateUserRole,
  toggleUserStatus,
  toggleUserOnline,
  updatePassword,
  deleteProfile
} = userController;

export default userController;
