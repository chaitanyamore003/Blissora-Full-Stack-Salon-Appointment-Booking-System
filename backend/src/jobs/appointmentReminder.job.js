"use strict";

const cron = require("node-cron");
const { Op } = require("sequelize");

const { Appointment } = require("../models");

const { APPOINTMENT_STATUS } = require("../constants/appointment.constants");

const {
  sendAppointmentNotification,
} = require("../services/notification.service");

const REMINDER_WINDOW_HOURS = 24;
const CRON_EXPRESSION = "*/15 * * * *";

// Send reminders for upcoming confirmed appointments
const sendAppointmentReminders = async () => {
  try {
    const now = new Date();

    const upcoming = new Date(
      now.getTime() + REMINDER_WINDOW_HOURS * 60 * 60 * 1000,
    );

    const appointments = await Appointment.findAll({
      where: {
        status: APPOINTMENT_STATUS.CONFIRMED,
        reminderSent: false,

        startDateTime: {
          [Op.gt]: now,
          [Op.lte]: upcoming,
        },
      },

      order: [["startDateTime", "ASC"]],
    });

    for (const appointment of appointments) {
      try {
        if (new Date(appointment.startDateTime) <= new Date()) {
          continue;
        }

        await sendAppointmentNotification(appointment, "reminder");
        // Mark the same confirmed appointment as reminded.
        await Appointment.update(
          { reminderSent: true },
          {
            where: {
              id: appointment.id,
              startDateTime: appointment.startDateTime,
              status: APPOINTMENT_STATUS.CONFIRMED,
              reminderSent: false,
            },
          },
        );

        console.log(`Reminder sent for appointment #${appointment.id}`);
      } catch (err) {
        console.error(
          `Reminder failed for appointment #${appointment.id}:`,
          err.message,
        );
      }
    }
  } catch (err) {
    console.error("Reminder job failed:", err.message);
  }
};

// Start the appointment reminder cron job
const startAppointmentReminderJob = () => {
  return cron.schedule(CRON_EXPRESSION, sendAppointmentReminders, {
    timezone: "Asia/Kolkata",
    noOverlap: true,
  });
};

module.exports = {
  startAppointmentReminderJob,
};
