import { describe, it, expect } from "vitest";
import { validateContact, validateReservation, isPastDate } from "./validation";

describe("validateContact", () => {
  it("requires name, email, message", () => {
    const errors = validateContact({ name: "", email: "", message: "" });
    expect(errors.name).toBeDefined();
    expect(errors.email).toBeDefined();
    expect(errors.message).toBeDefined();
  });
  it("accepts valid input", () => {
    const errors = validateContact({
      name: "Ada",
      email: "ada@example.com",
      message: "Hello there, this is a test message.",
    });
    expect(Object.keys(errors)).toHaveLength(0);
  });
});

describe("validateReservation", () => {
  it("rejects past date", () => {
    const errors = validateReservation({
      name: "Ada",
      email: "ada@example.com",
      phone: "123",
      date: "2020-01-01",
      time: "12:00",
      partySize: "2",
    });
    expect(errors.date).toBeDefined();
  });
  it("rejects invalid party size", () => {
    const errors = validateReservation({
      name: "Ada",
      email: "ada@example.com",
      phone: "123",
      date: "2099-01-01",
      time: "12:00",
      partySize: "0",
    });
    expect(errors.partySize).toBeDefined();
  });
  it("accepts valid input", () => {
    const errors = validateReservation({
      name: "Ada",
      email: "ada@example.com",
      phone: "123",
      date: "2099-01-01",
      time: "12:00",
      partySize: "2",
    });
    expect(Object.keys(errors)).toHaveLength(0);
  });
});

describe("isPastDate", () => {
  it("detects past", () => {
    expect(isPastDate("2020-01-01", "2026-12-04")).toBe(true);
  });
});
