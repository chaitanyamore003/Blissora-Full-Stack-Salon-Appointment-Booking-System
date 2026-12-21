"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    // SHA-256 hash of the raw reset token. 64 hex chars.
    // The raw token is emailed to the user and never stored.
    await queryInterface.addColumn("Users", "resetTokenHash", {
      type: Sequelize.DataTypes.STRING(64),
      allowNull: true,
    });

    // Expiry timestamp for the reset token.
    await queryInterface.addColumn("Users", "resetTokenExpiresAt", {
      type: Sequelize.DataTypes.DATE,
      allowNull: true,
    });

    // Every reset attempt looks the user up by token hash,
    // so this column must be indexed.
    await queryInterface.addIndex("Users", ["resetTokenHash"], {
      name: "users_reset_token_hash_idx",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("Users", "users_reset_token_hash_idx");
    await queryInterface.removeColumn("Users", "resetTokenExpiresAt");
    await queryInterface.removeColumn("Users", "resetTokenHash");
  },
};
