require("dotenv").config({
  path: require("path").resolve(__dirname, "../../.env"),
});

const baseConfig = {
  url: process.env.DATABASE_URL,
  dialect: "mysql",
  dialectOptions: {
    ssl: {
      minVersion: "TLSv1.2",
      rejectUnauthorized: true,
    },
  },
};

module.exports = {
  development: baseConfig,
  test: baseConfig,
  production: baseConfig,
};
