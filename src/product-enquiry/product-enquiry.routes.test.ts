import { beforeEach, describe, expect, it } from "@jest/globals";
import process from "node:process";
import request from "supertest";
import { createApp } from "../app.js";

const app = createApp();

const validEnquiry = {
  customerName: "Priya Sharma",
  customerEmail: "priya@example.com",
  customerPhone: "+919876543210",
  message: "Please share availability.",
  products: [
    {
      productId: "hoodie",
      size: "L",
      color: "Black",
      quantity: 1,
    },
  ],
};

describe("Product enquiry API", () => {
  beforeEach(() => {
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    delete process.env.TO_EMAIL;
  });

  it("accepts public requests without authentication", async () => {
    const response = await request(app)
      .post("/api/product-enquiry")
      .send(validEnquiry);

    expect(response.status).toBe(503);
    expect(response.body.error).toBe("Email service is not configured");
  });

  it("validates the submitted product enquiry", async () => {
    const response = await request(app)
      .post("/api/product-enquiry")
      .send({ customerEmail: "not-an-email", products: [] });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("returns 400 for malformed JSON", async () => {
    const response = await request(app)
      .post("/api/product-enquiry")
      .set("Content-Type", "application/json")
      .send('{"products":[}');

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid JSON request body");
  });

  it("does not expose the old email routes", async () => {
    const oldEmailRoute = await request(app).post("/api/email").send(validEnquiry);
    const oldSendRoute = await request(app)
      .post("/api/product-enquiry/send")
      .send(validEnquiry);

    expect(oldEmailRoute.status).toBe(404);
    expect(oldSendRoute.status).toBe(404);
  });
});
