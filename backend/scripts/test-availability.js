"use strict";

const assert = require("node:assert/strict");

const { generateAvailableSlots } = require("../src/utils/availability");

const { toUTCDateTime } = require("../src/utils/time");

const date = "2027-01-11";

// Convert local test time to UTC
const utc = (time) => toUTCDateTime(date, time);

// Build a blocked time interval
const interval = (start, end) => ({
  startDateTime: utc(start),
  endDateTime: utc(end),
});

const base = {
  date,

  salonHours: {
    openTime: "09:00:00",
    closeTime: "20:00:00",
    isClosed: false,
  },

  staffSchedule: {
    startTime: "10:00:00",
    endTime: "18:00:00",
    isWorking: true,
  },

  durationMinutes: 30,
  bufferMinutes: 5,

  blockedIntervals: [interval("13:00", "15:30")],

  now: new Date("2027-01-10T00:00:00Z"),
};

// Generate slots with test overrides
const run = (overrides = {}) =>
  generateAvailableSlots({
    ...base,
    ...overrides,
  });

// Check whether a start time exists
const hasStart = (slots, time) =>
  slots.some((slot) => slot.startDateTime === utc(time).toISOString());

const tests = [
  [
    "Haircut generates 18 slots",
    () => {
      assert.equal(run().length, 18);
    },
  ],

  [
    "Hair Spa generates 14 slots",
    () => {
      assert.equal(
        run({
          durationMinutes: 60,
          bufferMinutes: 15,
        }).length,
        14,
      );
    },
  ],

  [
    "Correct UTC timestamps",
    () => {
      assert.deepEqual(run()[0], {
        startDateTime: "2027-01-11T04:30:00.000Z",
        endDateTime: "2027-01-11T05:00:00.000Z",
        occupiedUntil: "2027-01-11T05:05:00.000Z",
      });
    },
  ],

  [
    "Correct leave and buffer boundaries",
    () => {
      const slots = run();

      assert.equal(hasStart(slots, "12:15"), true);
      assert.equal(hasStart(slots, "12:30"), false);
      assert.equal(hasStart(slots, "13:00"), false);
      assert.equal(hasStart(slots, "15:15"), false);
      assert.equal(hasStart(slots, "15:30"), true);

      const spaSlots = run({
        durationMinutes: 60,
        bufferMinutes: 15,
      });

      assert.equal(hasStart(spaSlots, "11:45"), true);
      assert.equal(hasStart(spaSlots, "12:00"), false);
      assert.equal(hasStart(spaSlots, "16:45"), true);
      assert.equal(hasStart(spaSlots, "17:00"), false);
    },
  ],

  [
    "Availability without leaves",
    () => {
      assert.equal(run({ blockedIntervals: [] }).length, 30);
    },
  ],

  [
    "Closed salon produces no slots",
    () => {
      assert.deepEqual(
        run({
          salonHours: {
            openTime: null,
            closeTime: null,
            isClosed: true,
          },
        }),
        [],
      );
    },
  ],

  [
    "Missing salon hours produces no slots",
    () => {
      assert.deepEqual(run({ salonHours: null }), []);
    },
  ],

  [
    "Missing staff schedule produces no slots",
    () => {
      assert.deepEqual(run({ staffSchedule: null }), []);
    },
  ],

  [
    "Non-working day produces no slots",
    () => {
      assert.deepEqual(
        run({
          staffSchedule: {
            startTime: null,
            endTime: null,
            isWorking: false,
          },
        }),
        [],
      );
    },
  ],

  [
    "Non-overlapping working hours",
    () => {
      assert.deepEqual(
        run({
          staffSchedule: {
            startTime: "20:00",
            endTime: "22:00",
            isWorking: true,
          },
        }),
        [],
      );
    },
  ],

  [
    "Salon and staff hours intersection",
    () => {
      const slots = run({
        salonHours: {
          openTime: "11:00",
          closeTime: "12:00",
          isClosed: false,
        },
      });

      assert.equal(slots.length, 2);
      assert.equal(hasStart(slots, "11:00"), true);
      assert.equal(hasStart(slots, "11:15"), true);
    },
  ],

  [
    "Align start to 15-minute grid",
    () => {
      const slots = run({
        staffSchedule: {
          startTime: "10:07",
          endTime: "18:00",
          isWorking: true,
        },
      });

      assert.equal(slots[0].startDateTime, utc("10:15").toISOString());
    },
  ],

  [
    "Service fits exactly within working hours",
    () => {
      const slots = run({
        staffSchedule: {
          startTime: "10:00",
          endTime: "10:35",
          isWorking: true,
        },
      });

      assert.equal(slots.length, 1);

      assert.equal(slots[0].occupiedUntil, utc("10:35").toISOString());
    },
  ],

  [
    "Full-day leave produces no slots",
    () => {
      assert.deepEqual(
        run({
          blockedIntervals: [
            {
              startDateTime: utc("00:00"),
              endDateTime: toUTCDateTime("2027-01-12", "00:00"),
            },
          ],
        }),
        [],
      );
    },
  ],

  [
    "Overlapping leaves combine correctly",
    () => {
      const slots = run({
        blockedIntervals: [
          interval("13:00", "15:30"),
          interval("15:00", "16:00"),
        ],
      });

      assert.equal(slots.length, 16);
      assert.equal(hasStart(slots, "15:30"), false);
      assert.equal(hasStart(slots, "16:00"), true);
    },
  ],

  [
    "Past and current start times excluded",
    () => {
      const slots = run({
        now: utc("10:00"),
      });

      assert.equal(slots.length, 17);
      assert.equal(hasStart(slots, "10:00"), false);
      assert.equal(hasStart(slots, "10:15"), true);
    },
  ],

  [
    "All elapsed working hours produce no slots",
    () => {
      assert.deepEqual(
        run({
          now: utc("18:00"),
        }),
        [],
      );
    },
  ],

  [
    "Additional occupied interval blocks slots",
    () => {
      const slots = run({
        blockedIntervals: [
          ...base.blockedIntervals,
          interval("10:30", "11:15"),
        ],
      });

      assert.equal(slots.length, 13);
      assert.equal(hasStart(slots, "10:00"), false);
      assert.equal(hasStart(slots, "11:15"), true);
    },
  ],

  [
    "Invalid service duration rejected",
    () => {
      assert.throws(() => run({ durationMinutes: 0 }), RangeError);
    },
  ],

  [
    "Invalid blocked interval rejected",
    () => {
      assert.throws(
        () =>
          run({
            blockedIntervals: [interval("15:00", "13:00")],
          }),
        RangeError,
      );
    },
  ],
];

let passed = 0;

for (const [name, test] of tests) {
  test();

  passed++;
  console.log(`PASS: ${name}`);
}

console.log(`\nTotal availability tests passed: ${passed}/${tests.length}`);
