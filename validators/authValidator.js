export const authValidator = {
  signUp: async (data) => {
    const { name, email, password } = data;
    if (!name || name.trim() === '') {
      return { error: true, errorMessage: 'Name is required' };
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { error: true, errorMessage: 'A valid email address is required' };
    }
    if (!password || password.length < 6) {
      return { error: true, errorMessage: 'Password must be at least 6 characters long' };
    }
    return { error: false };
  },

  login: async (data) => {
    const { email, password } = data;
    if (!email || !password) {
      return { error: true, errorMessage: 'Email and password are required' };
    }
    return { error: false };
  },

  verifyOtp: async (data) => {
    const { email, code } = data;
    if (!email || !code) {
      return { error: true, errorMessage: 'Email and 6-digit OTP code are required' };
    }
    return { error: false };
  },

  forgotPassword: async (data) => {
    const { email } = data;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { error: true, errorMessage: 'A valid email address is required' };
    }
    return { error: false };
  },

  resetPassword: async (data) => {
    const { email, code, newPassword } = data;
    if (!email || !code || !newPassword) {
      return { error: true, errorMessage: 'Email, OTP code, and new password are required' };
    }
    if (newPassword.length < 6) {
      return { error: true, errorMessage: 'New password must be at least 6 characters long' };
    }
    return { error: false };
  }
};

export default authValidator;
