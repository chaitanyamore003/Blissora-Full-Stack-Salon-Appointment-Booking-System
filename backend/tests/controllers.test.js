"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const req = {
  user: { id: 7 },
  validatedParams: { id: 12 },
  validatedQuery: { page: 2 },
  body: { value: 1 },
};

// Check the service arguments and HTTP status for each handler.
const suites = [
  [
    "adminUser",
    [
      [
        "listAdminUsersController",
        "listAdminUsers",
        [7, req.validatedQuery],
        200,
      ],
      ["getAdminUserController", "getAdminUser", [7, 12], 200],
      [
        "updateAdminUserStatusController",
        "updateAdminUserStatus",
        [7, 12, req.body],
        200,
      ],
    ],
  ],
  [
    "review",
    [
      ["createReviewController", "createReview", [7, req.body], 201],
      ["listCustomerReviewsController", "listCustomerReviews", [7], 200],
      ["updateReviewController", "updateReview", [7, 12, req.body], 200],
      ["deleteReviewController", "deleteReview", [7, 12], 200],
      [
        "listPublicReviewsController",
        "listPublicReviews",
        [req.validatedQuery],
        200,
      ],
      ["getAppointmentReviewController", "getAppointmentReview", [7, 12], 200],
      ["listStaffReviewsController", "listStaffReviews", [7], 200],
    ],
  ],
  [
    "appointment",
    [
      ["createAppointmentController", "createAppointment", [7, req.body], 201],
      [
        "listCustomerAppointmentsController",
        "listCustomerAppointments",
        [7, req.validatedQuery],
        200,
      ],
      [
        "getCustomerAppointmentController",
        "getCustomerAppointment",
        [7, 12],
        200,
      ],
      [
        "cancelAppointmentController",
        "cancelAppointment",
        [7, 12, req.body],
        200,
      ],
      [
        "rescheduleAppointmentController",
        "rescheduleAppointment",
        [7, 12, req.body],
        200,
      ],
    ],
  ],
  [
    "staffAppointment",
    [
      [
        "listStaffAppointmentsController",
        "listStaffAppointments",
        [7, req.validatedQuery],
        200,
      ],
      ["getStaffAppointmentController", "getStaffAppointment", [7, 12], 200],
      [
        "updateStaffAppointmentStatusController",
        "updateStaffAppointmentStatus",
        [7, 12, req.body],
        200,
      ],
    ],
    "appointment",
  ],
  [
    "adminAppointment",
    [
      [
        "listAdminAppointmentsController",
        "listAdminAppointments",
        [7, req.validatedQuery],
        200,
      ],
      ["getAdminAppointmentController", "getAdminAppointment", [7, 12], 200],
      [
        "cancelAdminAppointmentController",
        "cancelAdminAppointment",
        [7, 12, req.body],
        200,
      ],
      [
        "rescheduleAdminAppointmentController",
        "rescheduleAdminAppointment",
        [7, 12, req.body],
        200,
      ],
      [
        "updateAdminAppointmentStatusController",
        "updateAdminAppointmentStatus",
        [7, 12, req.body],
        200,
      ],
    ],
    "appointment",
  ],
];

// Stub the appointment controller's other services.
for (const name of [
  "staffAppointment",
  "adminAppointment",
  "notification",
  "invoice",
  "payment",
]) {
  const filename = require.resolve("../src/services/" + name + ".service.js");
  require.cache[filename] = {
    id: filename,
    filename,
    loaded: true,
    exports: { sendAppointmentNotification: async () => {} },
  };
}
for (const [name, cases, controllerFile = name] of suites) {
  const servicePath = require.resolve(
    "../src/services/" + name + ".service.js",
  );
  const controllerPath = require.resolve(
    "../src/controllers/" + controllerFile + ".controller.js",
  );
  for (const [controllerName, method, expectedArgs, status] of cases) {
    test(controllerName, async () => {
      let args;
      const result = { value: "ok" };
      const service = {
        [method]: async (...received) => {
          args = received;
          return result;
        },
      };
      require.cache[servicePath] = {
        id: servicePath,
        filename: servicePath,
        loaded: true,
        exports: service,
      };
      delete require.cache[controllerPath];
      const controller = require(controllerPath)[controllerName];
      let responseStatus, responseBody, forwardedError;
      const res = {
        status(code) {
          responseStatus = code;
          return this;
        },
        json(body) {
          responseBody = body;
          return body;
        },
      };
      await controller(req, res, (err) => {
        forwardedError = err;
      });
      assert.deepEqual(args, expectedArgs);
      assert.equal(responseStatus, status);
      assert.deepEqual(responseBody, { success: true, data: result });
      assert.equal(forwardedError, undefined);

      // Service errors should reach Express.
      const expectedError = new Error("failure");
      service[method] = async () => {
        throw expectedError;
      };
      await controller(req, res, (err) => {
        forwardedError = err;
      });
      assert.equal(forwardedError, expectedError);
    });
  }
}
test("cancellation stays successful if notification fails", async (t) => {
  const servicePath = require.resolve("../src/services/appointment.service.js");
  const notificationPath =
    require.resolve("../src/services/notification.service.js");
  const controllerPath =
    require.resolve("../src/controllers/appointment.controller.js");
  const result = { value: "ok" };
  let notice, status, body, forwarded;
  require.cache[servicePath] = {
    id: servicePath,
    filename: servicePath,
    loaded: true,
    exports: { cancelAppointment: async () => result },
  };
  require.cache[notificationPath] = {
    id: notificationPath,
    filename: notificationPath,
    loaded: true,
    exports: {
      sendAppointmentNotification: async (...args) => {
        notice = args;
        throw new Error("notification failed");
      },
    },
  };
  delete require.cache[controllerPath];
  const { cancelAppointmentController } = require(controllerPath);
  const res = {
    status(value) {
      status = value;
      return this;
    },
    json(value) {
      body = value;
    },
  };
  t.mock.method(console, "error", () => {});
  await cancelAppointmentController(req, res, (err) => {
    forwarded = err;
  });
  assert.deepEqual(notice, [result, "cancellation"]);
  assert.equal(status, 200);
  assert.deepEqual(body, { success: true, data: result });
  assert.equal(forwarded, undefined);
});
test("payment confirmation is only sent for a new confirmation", async () => {
  const paymentPath = require.resolve("../src/services/payment.service.js");
  const notificationPath =
    require.resolve("../src/services/notification.service.js");
  const controllerPath =
    require.resolve("../src/controllers/appointment.controller.js");
  const appointment = { id: 12 };
  const payment = { id: 99 };
  let newlyConfirmed = true;
  const calls = [];
  require.cache[paymentPath] = {
    id: paymentPath,
    filename: paymentPath,
    loaded: true,
    exports: {
      verifyAppointmentPayment: async (...args) => {
        assert.deepEqual(args, [7, 12, req.body]);
        return { appointment, payment, newlyConfirmed };
      },
    },
  };
  require.cache[notificationPath] = {
    id: notificationPath,
    filename: notificationPath,
    loaded: true,
    exports: {
      sendAppointmentNotification: async (...args) => {
        calls.push(args);
      },
    },
  };
  delete require.cache[controllerPath];
  const { verifyAppointmentPaymentController } = require(controllerPath);
  let status, body;
  const res = {
    status(value) {
      status = value;
      return this;
    },
    json(value) {
      body = value;
    },
  };
  await verifyAppointmentPaymentController(req, res, (err) => {
    throw err;
  });
  assert.equal(status, 200);
  assert.deepEqual(body, { success: true, data: { ...appointment, payment } });
  assert.deepEqual(calls, [[appointment, "confirmation"]]);
  newlyConfirmed = false;
  await verifyAppointmentPaymentController(req, res, (err) => {
    throw err;
  });
  assert.equal(calls.length, 1);
});
test("invoice download is private", async () => {
  const invoicePath = require.resolve("../src/services/invoice.service.js");
  const controllerPath =
    require.resolve("../src/controllers/appointment.controller.js");
  const pdf = Buffer.from("pdf");
  let args, header, filename, sent;
  require.cache[invoicePath] = {
    id: invoicePath,
    filename: invoicePath,
    loaded: true,
    exports: {
      getCustomerInvoice: async (...values) => {
        args = values;
        return { filename: "invoice.pdf", pdf };
      },
    },
  };
  delete require.cache[controllerPath];
  const { downloadAppointmentInvoiceController } = require(controllerPath);
  const res = {
    setHeader: (...values) => {
      header = values;
    },
    attachment: (value) => {
      filename = value;
    },
    send: (value) => {
      sent = value;
    },
  };
  await downloadAppointmentInvoiceController(req, res, (err) => {
    throw err;
  });
  assert.deepEqual(args, [7, 12]);
  assert.deepEqual(header, ["Cache-Control", "private, no-store"]);
  assert.equal(filename, "invoice.pdf");
  assert.equal(sent, pdf);
});
for (const [serviceName, method, handlerName] of [
  [
    "staffAppointment",
    "updateStaffAppointmentStatus",
    "updateStaffAppointmentStatusController",
  ],
  [
    "adminAppointment",
    "updateAdminAppointmentStatus",
    "updateAdminAppointmentStatusController",
  ],
]) {
  test(`${handlerName} keeps the update when invoice delivery fails`, async (t) => {
    const servicePath = require.resolve(
      "../src/services/" + serviceName + ".service.js",
    );
    const invoicePath = require.resolve("../src/services/invoice.service.js");
    const controllerPath =
      require.resolve("../src/controllers/appointment.controller.js");
    const result = { id: 12, status: "COMPLETED" };
    let args, status, body, forwarded;
    const calls = [];
    require.cache[servicePath] = {
      id: servicePath,
      filename: servicePath,
      loaded: true,
      exports: {
        [method]: async (...values) => {
          args = values;
          return result;
        },
      },
    };
    require.cache[invoicePath] = {
      id: invoicePath,
      filename: invoicePath,
      loaded: true,
      exports: {
        sendCompletedAppointmentInvoice: async (id) => {
          calls.push(id);
          throw new Error("delivery failed");
        },
      },
    };
    delete require.cache[controllerPath];
    const controller = require(controllerPath)[handlerName];
    const res = {
      status(value) {
        status = value;
        return this;
      },
      json(value) {
        body = value;
      },
    };
    t.mock.method(console, "error", () => {});
    await controller(req, res, (err) => {
      forwarded = err;
    });
    assert.deepEqual(args, [7, 12, req.body]);
    assert.deepEqual(calls, [12]);
    assert.equal(status, 200);
    assert.deepEqual(body, { success: true, data: result });
    assert.equal(forwarded, undefined);
    result.status = "CONFIRMED";
    await controller(req, res, (err) => {
      forwarded = err;
    });
    assert.deepEqual(calls, [12]);
  });
}
