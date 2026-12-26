const validatePakistaniId = (value) => {
  if (typeof value !== "string") return false;

  return (
    /^\d{13}$/.test(value) ||
    /^\d{5}-\d{7}-\d{1}$/.test(value)
  );
};

export default validatePakistaniId;