import validator from "validator";

const validateEmail = (email) => {
  if (!email) return false;

  const normalizedEmail = email.trim().toLowerCase();

  return validator.isEmail(normalizedEmail);
};

export default validateEmail;