export const withdrawalValidator = {
  requestWithdrawal: async (data) => {
    const { amount, bankName, accountHolderName, accountNumber, ifscCode } = data;
    if (amount === undefined || isNaN(Number(amount)) || Number(amount) <= 0) {
      return { error: true, errorMessage: 'Valid withdrawal amount is required' };
    }
    if (!bankName || !accountHolderName || !accountNumber || !ifscCode) {
      return { error: true, errorMessage: 'Complete bank details (bankName, accountHolderName, accountNumber, ifscCode) are required' };
    }
    return { error: false };
  }
};

export default withdrawalValidator;
