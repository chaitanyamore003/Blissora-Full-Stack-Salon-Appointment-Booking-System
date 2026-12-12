"use strict";

const { Users } = require("../models");

const SORT_OPTIONS = {
  name: [
    [{ model: Users, as: "user" }, "name", "ASC"],
    ["id", "ASC"],
  ],
  "-name": [
    [{ model: Users, as: "user" }, "name", "DESC"],
    ["id", "ASC"],
  ],
  experience: [
    ["experienceYears", "ASC"],
    ["id", "ASC"],
  ],
  "-experience": [
    ["experienceYears", "DESC"],
    ["id", "ASC"],
  ],
  default: [
    [{ model: Users, as: "user" }, "name", "ASC"],
    ["id", "ASC"],
  ],
};

module.exports = { SORT_OPTIONS };
