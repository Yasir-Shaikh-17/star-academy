const generateID = (type, sequence) => {
  const prefixes = {
    student: "STU",
    parent: "PAR",
    teacher: "TCH"
  };

  const prefix = prefixes[type];

  if (!prefix) {
    throw new Error("Invalid ID type");
  }

  return `${prefix}-${String(sequence).padStart(4, "0")}`;
};

export default generateID;
