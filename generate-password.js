
const bcrypt = require("bcryptjs");

async function generateHash() {
  const password = "YourActualPasswordHere";

  const hash = await bcrypt.hash(password, 12);

  console.log("Password Hash:");
  console.log(hash);
}

generateHash();
