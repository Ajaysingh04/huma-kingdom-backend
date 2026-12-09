import Settings from '../models/Settings.js';

export const settingsServices = {
  getSettings: async () => {
    try {
      let settings = await Settings.findOne().lean();
      if (!settings) {
        const defaultSettings = new Settings({});
        const created = await defaultSettings.save();
        return created.toObject();
      }
      return settings;
    } catch (err) {
      console.error('DB:error Settings getSettings Failed.', err);
      return false;
    }
  },

  updateSettings: async (updateData) => {
    try {
      let settings = await Settings.findOne();
      if (!settings) {
        settings = new Settings(updateData);
      } else {
        Object.assign(settings, updateData);
      }
      const saved = await settings.save();
      return saved ? saved.toObject() : false;
    } catch (err) {
      console.error('DB:error Settings updateSettings Failed.', err);
      return false;
    }
  }
};

export default settingsServices;
