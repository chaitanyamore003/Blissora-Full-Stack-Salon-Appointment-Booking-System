"use strict";

const path = require("node:path");

require("dotenv").config({
  path: path.join(__dirname, "../.env"),
});

const bcrypt = require("bcrypt");
const { QueryTypes } = require("sequelize");

const {
  Users,
  Service,
  Staff,
  SalonHours,
  StaffSchedule,
  Holiday,
  StaffLeave,
  Appointment,
  Payment,
  Review,
} = require("../src/models");

const {
  getSalonDate,
  getDayOfWeek,
  toUTCDateTime,
  addMinutes,
} = require("../src/utils/time");

const sequelize = Appointment.sequelize;
const DEMO_PASSWORD = "Blissora@123";

// Delete dependent records before their parent records.
const TABLES = [
  "reviews",
  "payments",
  "appointments",
  "refresh_tokens",
  "staff_services",
  "staff_schedules",
  "staff_leaves",
  "holidays",
  "salon_hours",
  "staff",
  "services",
  "Users",
];

const SERVICE_DATA = [
  [
    "Classic Haircut",
    "Hair Care",
    499,
    30,
    15,
    "Consultation, precision haircut and a simple finish.",
  ],
  [
    "Nourishing Hair Spa",
    "Hair Care",
    1499,
    60,
    15,
    "Deep conditioning and a relaxing scalp massage.",
  ],
  [
    "Hair Colour",
    "Hair Care",
    1999,
    90,
    15,
    "Single-tone hair colour with a professional finish.",
  ],
  [
    "Glow Facial",
    "Skin Care",
    999,
    60,
    15,
    "Cleansing, exfoliation and a hydrating facial massage.",
  ],
  [
    "Face Cleanup",
    "Skin Care",
    599,
    30,
    15,
    "Gentle cleansing and exfoliation for refreshed skin.",
  ],
  [
    "Eyebrow Threading",
    "Skin Care",
    199,
    15,
    0,
    "Professional eyebrow shaping with threading.",
  ],
  [
    "Classic Manicure",
    "Nail Care",
    599,
    45,
    15,
    "Nail shaping, cuticle care and polish.",
  ],
  [
    "Spa Pedicure",
    "Nail Care",
    799,
    45,
    15,
    "Foot soak, exfoliation, nail care and polish.",
  ],
  [
    "Occasion Makeup",
    "Makeup",
    2499,
    60,
    15,
    "A polished makeup look for a special occasion.",
  ],
  [
    "Relaxation Massage",
    "Spa & Wellness",
    1299,
    60,
    15,
    "A relaxing salon wellness massage.",
  ],
  [
    "Keratin Treatment",
    "Hair Care",
    3499,
    120,
    15,
    "A smoothing and conditioning hair treatment.",
    false,
  ],
  [
    "Gel Nail Polish",
    "Nail Care",
    899,
    45,
    15,
    "Long-lasting gel colour for natural nails.",
    false,
  ],
];

const STAFF_DATA = [
  [
    "Aanya Sharma",
    "Haircuts, styling, colour and hair care.",
    6,
    "10:00",
    "18:00",
    [0, 1, 2, 10],
  ],
  [
    "Meera Joshi",
    "Facials, skin care and eyebrow styling.",
    5,
    "09:00",
    "17:00",
    [3, 4, 5],
  ],
  [
    "Kavya Patil",
    "Manicure, pedicure and nail treatments.",
    4,
    "11:00",
    "19:00",
    [6, 7, 11],
  ],
  [
    "Nisha Kapoor",
    "Occasion makeup and relaxing wellness treatments.",
    7,
    "10:00",
    "19:00",
    [8, 9],
  ],
  ["Rohan Shah", "Hair styling and grooming.", 3, "10:00", "18:00", [0], false],
];

const CUSTOMER_NAMES = [
  "Demo Customer",
  "Rahul Mehta",
  "Ananya Desai",
  "Ishita Rao",
  "Arjun Kulkarni",
  "Inactive Customer",
];

// Calculate dates in the salon timezone, skipping Sundays.
const workingDate = (now, offset, direction = 1) => {
  let date = getSalonDate(addMinutes(now, offset * 1440));

  while (getDayOfWeek(date) === 7) {
    offset += direction;
    date = getSalonDate(addMinutes(now, offset * 1440));
  }

  return date;
};

// Create a demo account with a pre-hashed password.
const createUser = (name, email, role, isActive, password, transaction) =>
  Users.unscoped().create(
    {
      name,
      email,
      role,
      isActive,
      password,
      phone: null,
    },
    {
      transaction,
      hooks: false,
    },
  );

// Create an appointment and its synthetic payment record.
const seedAppointment = async ({
  customer,
  staff,
  service,
  date,
  time,
  status,
  now,
  transaction,
}) => {
  const startDateTime = toUTCDateTime(date, time);

  const endDateTime = addMinutes(
    startDateTime,
    Number(service.durationMinutes),
  );

  const occupiedUntil = addMinutes(endDateTime, Number(service.bufferMinutes));

  const paymentStatus =
    status === "PENDING_PAYMENT"
      ? "PENDING"
      : status === "EXPIRED"
        ? "EXPIRED"
        : "PAID";

  const createdAt =
    paymentStatus === "PENDING"
      ? now
      : paymentStatus === "EXPIRED"
        ? addMinutes(now, -30)
        : new Date(
            Math.min(
              addMinutes(now, -60).getTime(),
              addMinutes(startDateTime, -1440).getTime(),
            ),
          );

  const paidAt = paymentStatus === "PAID" ? addMinutes(createdAt, 2) : null;

  const cancelledAt =
    status === "CANCELLED"
      ? new Date(
          Math.min(now.getTime(), addMinutes(startDateTime, -180).getTime()),
        )
      : null;

  const updatedAt = ["COMPLETED", "NO_SHOW"].includes(status)
    ? endDateTime
    : cancelledAt ||
      paidAt ||
      (status === "EXPIRED" ? addMinutes(createdAt, 15) : createdAt);

  const appointment = await Appointment.create(
    {
      customerId: customer.id,
      staffId: staff.id,
      serviceId: service.id,
      serviceName: service.name,
      price: service.price,
      durationMinutes: service.durationMinutes,
      bufferMinutes: service.bufferMinutes,

      startDateTime,
      endDateTime,
      occupiedUntil,
      status,

      notes: "Seeded development appointment",

      cancellationReason: cancelledAt ? "Change of plans (demo)" : null,

      cancelledAt,
      rescheduledAt: null,
      reminderSent: false,
      createdAt,
      updatedAt,
    },
    {
      transaction,
      hooks: false,
    },
  );

  // Synthetic payment records, not actual Razorpay transactions.
  await Payment.create(
    {
      appointmentId: appointment.id,

      razorpayOrderId: `order_seed${appointment.id}`,

      razorpayPaymentId:
        paymentStatus === "PAID" ? `pay_seed${appointment.id}` : null,

      amountPaise: Math.round(Number(service.price) * 100),
      currency: "INR",
      status: paymentStatus,
      paidAt,
      createdAt,
      updatedAt,
    },
    {
      transaction,
      hooks: false,
    },
  );

  return appointment;
};

// Reset and seed all application tables in one transaction.
const resetAndSeed = async () => {
  if (
    process.env.NODE_ENV !== "development" ||
    !process.argv.includes("--reset")
  ) {
    throw new Error(
      "Refusing to reset. Use NODE_ENV=development and the explicit --reset flag.",
    );
  }

  await sequelize.authenticate();

  const [database] = await sequelize.query("SELECT DATABASE() AS db", {
    type: QueryTypes.SELECT,
  });

  const tableRows = await sequelize.query("SHOW TABLES", {
    type: QueryTypes.SELECT,
  });

  const existingTables = tableRows.map((row) => String(Object.values(row)[0]));

  const missing = TABLES.filter((table) => !existingTables.includes(table));

  const unexpected = existingTables.filter(
    (table) => !TABLES.includes(table) && table !== "SequelizeMeta",
  );

  if (
    missing.length ||
    unexpected.length ||
    !existingTables.includes("SequelizeMeta")
  ) {
    throw new Error(
      `Schema does not match expected Blissora tables.
      Missing: ${missing.join(", ") || "none"};
      Unexpected: ${unexpected.join(", ") || "none"}.
      Check migrations and table names before resetting.`,
    );
  }

  console.log(`Resetting development database: ${database.db}`);

  const customerEmail = (
    process.env.SEED_CUSTOMER_EMAIL || "customer@example.com"
  )
    .trim()
    .toLowerCase();

  const otherEmails = [
    "admin@example.com",

    ...STAFF_DATA.map((_, i) => `staff${i + 1}@example.com`),

    ...CUSTOMER_NAMES.slice(1).map((_, i) => `customer${i + 2}@example.com`),
  ];

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) ||
    otherEmails.includes(customerEmail)
  ) {
    throw new Error(
      "SEED_CUSTOMER_EMAIL must be a valid email distinct from the other demo accounts.",
    );
  }

  const password = await bcrypt.hash(DEMO_PASSWORD, 12);

  const now = new Date();

  const dates = {
    past1: workingDate(now, -3, -1),
    past2: workingDate(now, -7, -1),
    past3: workingDate(now, -10, -1),

    next1: workingDate(now, 2),
    next2: workingDate(now, 5),
    next3: workingDate(now, 8),

    holiday: workingDate(now, 12),
  };

  const result = await sequelize.transaction(async (transaction) => {
    // 1. Clear all existing application data.
    for (const table of TABLES) {
      await sequelize.query(`DELETE FROM \`${table}\``, { transaction });
    }

    const accounts = [];

    // 2. Create admin account.
    const admin = await createUser(
      "Blissora Admin",
      "admin@example.com",
      "ADMIN",
      true,
      password,
      transaction,
    );

    accounts.push({
      id: admin.id,
      email: admin.email,
      role: "ADMIN",
      active: true,
    });

    // 3. Create customer accounts.
    const customers = [];

    for (let i = 0; i < CUSTOMER_NAMES.length; i++) {
      const email = i === 0 ? customerEmail : `customer${i + 1}@example.com`;

      const isActive = i !== CUSTOMER_NAMES.length - 1;

      const user = await createUser(
        CUSTOMER_NAMES[i],
        email,
        "CUSTOMER",
        isActive,
        password,
        transaction,
      );

      customers.push(user);

      accounts.push({
        id: user.id,
        email,
        role: "CUSTOMER",
        active: isActive,
      });
    }

    // 4. Create salon services.
    const services = [];

    for (const [
      name,
      category,
      price,
      durationMinutes,
      bufferMinutes,
      description,
      isActive = true,
    ] of SERVICE_DATA) {
      const service = await Service.create(
        {
          name,
          category,
          price,
          durationMinutes,
          bufferMinutes,
          description,
          imageUrl: null,
          isActive,
        },
        { transaction },
      );

      services.push(service);
    }

    // 5. Create staff profiles, assignments and schedules.
    const staff = [];

    for (let i = 0; i < STAFF_DATA.length; i++) {
      const [
        name,
        bio,
        experienceYears,
        startTime,
        endTime,
        serviceIndexes,
        isActive = true,
      ] = STAFF_DATA[i];

      const email = `staff${i + 1}@example.com`;

      const user = await createUser(
        name,
        email,
        "STAFF",
        isActive,
        password,
        transaction,
      );

      const profile = await Staff.create(
        {
          userId: user.id,
          bio,
          experienceYears,
          isActive,
        },
        { transaction },
      );

      await profile.setServices(
        serviceIndexes.map((index) => services[index].id),
        { transaction },
      );

      staff.push(profile);

      accounts.push({
        id: user.id,
        email,
        role: "STAFF",
        staffId: profile.id,
        active: isActive,
      });

      await StaffSchedule.bulkCreate(
        Array.from({ length: 7 }, (_, index) => ({
          staffId: profile.id,
          dayOfWeek: index + 1,

          startTime: index === 6 ? null : startTime,

          endTime: index === 6 ? null : endTime,

          isWorking: index !== 6,
        })),
        { transaction },
      );
    }

    // 6. Configure salon operating hours.
    await SalonHours.bulkCreate(
      Array.from({ length: 7 }, (_, index) => ({
        dayOfWeek: index + 1,

        openTime: index === 6 ? null : "09:00",

        closeTime: index === 6 ? null : "20:00",

        isClosed: index === 6,
      })),
      { transaction },
    );

    // 7. Create a future salon holiday.
    await Holiday.create(
      {
        date: dates.holiday,
        reason: "Demo salon holiday",
      },
      { transaction },
    );

    // 8. Create staff leaves.
    await StaffLeave.bulkCreate(
      [
        {
          staffId: staff[0].id,

          startDateTime: toUTCDateTime(dates.next1, "13:00"),

          endDateTime: toUTCDateTime(dates.next1, "15:00"),

          reason: "Demo personal leave",
        },
        {
          staffId: staff[1].id,

          startDateTime: toUTCDateTime(dates.next2, "10:00"),

          endDateTime: toUTCDateTime(dates.next2, "11:30"),

          reason: "Demo training leave",
        },
      ],
      { transaction },
    );

    // 9. Prepare appointment and review fixtures.
    // Format:
    // customerIndex, staffIndex, serviceIndex,
    // date, localTime, status, rating?, comment?

    const fixtures = [
      [
        0,
        0,
        0,
        dates.past3,
        "10:00",
        "COMPLETED",
        5,
        "Loved my haircut! The stylist understood exactly what I wanted.",
      ],

      [0, 1, 3, dates.past2, "11:00", "COMPLETED"],

      [
        1,
        0,
        1,
        dates.past2,
        "10:00",
        "COMPLETED",
        4,
        "Very relaxing hair spa and friendly service.",
      ],

      [
        2,
        2,
        6,
        dates.past2,
        "12:00",
        "COMPLETED",
        5,
        "My nails looked lovely. Clean and comfortable salon.",
      ],

      [
        3,
        3,
        8,
        dates.past1,
        "10:00",
        "COMPLETED",
        5,
        "Beautiful makeup for my special occasion.",
      ],

      [
        4,
        1,
        4,
        dates.past1,
        "13:00",
        "COMPLETED",
        4,
        "A refreshing cleanup and professional staff.",
      ],

      [0, 0, 0, dates.next1, "10:00", "CONFIRMED"],

      [0, 1, 3, dates.next2, "12:00", "CONFIRMED"],

      [1, 2, 7, dates.next1, "11:00", "CONFIRMED"],

      [2, 3, 9, dates.next2, "11:00", "CONFIRMED"],

      [0, 0, 0, dates.next3, "11:00", "CANCELLED"],

      [3, 1, 3, dates.past1, "11:00", "CANCELLED"],

      [4, 0, 2, dates.past1, "14:00", "NO_SHOW"],

      [0, 3, 9, dates.next1, "16:00", "EXPIRED"],

      [0, 2, 6, dates.next3, "14:00", "PENDING_PAYMENT"],
    ];

    // 10. Create appointments, payments and reviews.
    const appointments = [];

    for (const [
      customerIndex,
      staffIndex,
      serviceIndex,
      date,
      time,
      status,
      rating,
      comment,
    ] of fixtures) {
      const appointment = await seedAppointment({
        customer: customers[customerIndex],
        staff: staff[staffIndex],
        service: services[serviceIndex],
        date,
        time,
        status,
        now,
        transaction,
      });

      appointments.push({
        id: appointment.id,
        status,
        customer: customers[customerIndex].email,
        date,
        time,
      });

      if (rating !== undefined) {
        const reviewedAt = addMinutes(new Date(appointment.endDateTime), 30);

        await Review.create(
          {
            appointmentId: appointment.id,
            rating,
            comment,
            staffReply: null,
            repliedAt: null,
            createdAt: reviewedAt,
            updatedAt: reviewedAt,
          },
          { transaction },
        );
      }
    }

    // 11. Verify seeded record counts.
    const counts = [];

    for (const table of TABLES) {
      const [row] = await sequelize.query(
        `SELECT COUNT(*) AS total FROM \`${table}\``,
        {
          type: QueryTypes.SELECT,
          transaction,
        },
      );

      counts.push({
        table,
        rows: Number(row.total),
      });
    }

    return {
      accounts,
      appointments,
      counts,
      firstServiceId: services[0].id,
      firstStaffId: staff[0].id,
    };
  });

  // 12. Display test credentials and useful information.
  console.log("\nReset and seed committed successfully.");

  console.log("\nDatabase record counts:");
  console.table(result.counts);

  console.log(`\nAll demo accounts use password: ${DEMO_PASSWORD}`);

  console.log("\nTest accounts:");
  console.table(result.accounts);

  console.log("\nTest appointments:");
  console.table(result.appointments);

  console.log(
    `\nFirst availability test: GET /api/v1/availability?date=${dates.next1}&serviceId=${result.firstServiceId}&staffId=${result.firstStaffId}`,
  );

  console.log(`Holiday test date: ${dates.holiday}`);

  console.log(`Staff 1 leave: ${dates.next1}, 13:00-15:00 IST`);

  console.log(
    "\nPayment IDs beginning with order_seed/pay_seed are synthetic.",
  );

  console.log("Create a fresh booking to test actual Razorpay checkout.");

  console.log("No email or Razorpay API calls were made by this script.");

  console.log("Clear old frontend sessions before signing in.");
};

resetAndSeed()
  .catch((error) => {
    console.error("Reset/seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await sequelize.close();
  });
