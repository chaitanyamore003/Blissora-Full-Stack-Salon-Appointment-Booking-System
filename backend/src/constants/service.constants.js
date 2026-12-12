"use strict";

const SORT_OPTIONS = {
  // Each sort has a unique column as final tiebreaker (id)
  default: [
    ["name", "ASC"],
    ["id", "ASC"],
  ],
  name: [
    ["name", "ASC"],
    ["id", "ASC"],
  ],
  "-name": [
    ["name", "DESC"],
    ["id", "ASC"],
  ],
  price: [
    ["price", "ASC"],
    ["id", "ASC"],
  ],
  "-price": [
    ["price", "DESC"],
    ["id", "ASC"],
  ],
  duration: [
    ["durationMinutes", "ASC"],
    ["id", "ASC"],
  ],
  "-duration": [
    ["durationMinutes", "DESC"],
    ["id", "ASC"],
  ],
};

module.exports = { SORT_OPTIONS };
