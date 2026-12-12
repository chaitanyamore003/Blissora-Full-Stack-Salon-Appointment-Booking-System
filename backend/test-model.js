require("dotenv").config();
const { Staff, Service } = require("./src/models");

(async () => {
  try {
    // These should just not throw — we're proving association methods exist
    console.log(
      "Staff.getServices:",
      typeof Staff.prototype.getServices === "function",
    );
    console.log(
      "Staff.setServices:",
      typeof Staff.prototype.setServices === "function",
    );
    console.log(
      "Service.getStaff:",
      typeof Service.prototype.getStaff === "function",
    );
  } catch (err) {
    console.error(err);
  }
})();
