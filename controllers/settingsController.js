import settingsServices from '../services/settingsServices.js';
import languageUtility from '../utilities/languageUtility.js';

export const settingsController = {
  // Get platform settings
  getSettings: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const settings = await settingsServices.getSettings();
      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(settings);
    } catch (error) {
      console.error('error on settingsController.getSettings:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Update platform settings (Admin only)
  updateSettings: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { siteTitle, adminHeaderText, adminHeaderColor, faviconUrl, logoUrl, primaryColor } = req.body;
    let response = {};

    try {
      const updateData = {};
      if (siteTitle !== undefined) updateData.siteTitle = siteTitle;
      if (adminHeaderText !== undefined) updateData.adminHeaderText = adminHeaderText;
      if (adminHeaderColor !== undefined) updateData.adminHeaderColor = adminHeaderColor;
      if (faviconUrl !== undefined) updateData.faviconUrl = faviconUrl;
      if (logoUrl !== undefined) updateData.logoUrl = logoUrl;
      if (primaryColor !== undefined) updateData.primaryColor = primaryColor;

      const updated = await settingsServices.updateSettings(updateData);
      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(updated);
    } catch (error) {
      console.error('error on settingsController.updateSettings:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  }
};

export const {
  getSettings,
  updateSettings
} = settingsController;

export default settingsController;
