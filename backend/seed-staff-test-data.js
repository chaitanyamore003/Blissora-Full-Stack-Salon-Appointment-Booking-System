"use strict";

const path = require("path");

require("dotenv").config();

if (process.env.NODE_ENV !== "development") {
  throw new Error("This script is for development only");
}

const bcrypt = require("bcrypt");
const crypto = require("crypto");

const { Staff, Users, Service } = require("./src/models/index");

const sequelize = Staff.sequelize;

const seedStaffTestData = async () => {
  try {
    await sequelize.authenticate();

    await sequelize
      .transaction(async (transaction) => {
        // Prevent accidental duplicate seeding
        const existingStaff = await Staff.count({
          transaction,
        });

        if (existingStaff > 0) {
          throw new Error("Staff table is not empty. Seeding cancelled.");
        }

        // Generate a password that nobody needs to know
        const password = await bcrypt.hash(
          crypto.randomBytes(32).toString("hex"),
          10,
        );

        // 1. Create test services

        const hairSpa = await Service.create(
          {
            name: "Test Hair Spa",
            description: "Development test service",
            price: 1499.5,
            durationMinutes: 60,
            bufferMinutes: 15,
            category: "Staff API Test",
            isActive: true,
          },
          { transaction },
        );

        const haircut = await Service.create(
          {
            name: "Test Haircut",
            description: "Development test service",
            price: 499,
            durationMinutes: 30,
            bufferMinutes: 5,
            category: "Staff API Test",
            isActive: true,
          },
          { transaction },
        );

        const facial = await Service.create(
          {
            name: "Test Facial",
            description: "Inactive development test service",
            price: 799.75,
            durationMinutes: 45,
            bufferMinutes: 10,
            category: "Staff API Test",
            isActive: false,
          },
          { transaction },
        );

        // 2. Prepare staff fixtures

        const fixtures = [
          {
            key: "A",
            name: "Test Aanya",
            experienceYears: 5,
            staffActive: true,
            userActive: true,
            role: "STAFF",
            services: [hairSpa.id, haircut.id, facial.id],
          },
          {
            key: "B",
            name: "Test Meera",
            experienceYears: 2,
            staffActive: true,
            userActive: true,
            role: "STAFF",
            services: [facial.id],
          },
          {
            key: "C",
            name: "Test Meera",
            experienceYears: 5,
            staffActive: true,
            userActive: true,
            role: "STAFF",
            services: [haircut.id],
          },
          {
            key: "D",
            name: "Test Zoya",
            experienceYears: 0,
            staffActive: true,
            userActive: true,
            role: "STAFF",
            services: [],
          },
          {
            key: "E",
            name: "Test Karan",
            experienceYears: 8,
            staffActive: false,
            userActive: true,
            role: "STAFF",
            services: [],
          },
          {
            key: "F",
            name: "Test Riya",
            experienceYears: 4,
            staffActive: true,
            userActive: false,
            role: "STAFF",
            services: [],
          },
          {
            key: "G",
            name: "Test Neha",
            experienceYears: 3,
            staffActive: true,
            userActive: true,
            role: "CUSTOMER",
            services: [],
          },
        ];

        const createdStaff = [];

        // 3. Create users and staff profiles

        for (const fixture of fixtures) {
          const user = await Users.create(
            {
              name: fixture.name,
              email: `blissora.staff.test.${fixture.key.toLowerCase()}@example.com`,
              password,
              role: fixture.role,
              isActive: fixture.userActive,
            },
            { transaction },
          );

          const staff = await Staff.create(
            {
              userId: user.id,
              bio: `Test staff profile ${fixture.key}`,
              experienceYears: fixture.experienceYears,
              isActive: fixture.staffActive,
            },
            { transaction },
          );

          // 4. Assign services
          if (fixture.services.length > 0) {
            await staff.setServices(fixture.services, { transaction });
          }

          createdStaff.push({
            reference: fixture.key,
            staffId: String(staff.id),
            userId: String(user.id),
            name: fixture.name,
          });
        }

        return {
          staff: createdStaff,
          services: [
            {
              name: hairSpa.name,
              id: String(hairSpa.id),
            },
            {
              name: haircut.name,
              id: String(haircut.id),
            },
            {
              name: facial.name,
              id: String(facial.id),
            },
          ],
        };
      })
      .then((result) => {
        console.log("\nStaff test data seeded successfully!");

        console.table(result.staff);
        console.table(result.services);
      });
  } finally {
    await sequelize.close();
  }
};

seedStaffTestData().catch((err) => {
  console.error("Seeding failed:", err.message);
  process.exitCode = 1;
});
