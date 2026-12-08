"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";
import { validateReservation } from "@/lib/validation";

type FormState = {
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  partySize: string;
  specialRequests: string;
};

const timeSlots = [
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "17:00",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
  "19:30",
  "20:00",
];

export function ReservationForm() {
  const [form, setForm] = useState<FormState>({
    name: "",
    email: "",
    phone: "",
    date: "",
    time: "",
    partySize: "2",
    specialRequests: "",
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof FormState, string>>
  >({});
  const [status, setStatus] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");

  const today = new Date().toISOString().split("T")[0];

  function validate(values: FormState) {
    return validateReservation(values);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setStatus("submitting");
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Request failed");
      setStatus("success");
      setForm({
        name: "",
        email: "",
        phone: "",
        date: "",
        time: "",
        partySize: "2",
        specialRequests: "",
      });
    } catch {
      setStatus("error");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <Input
          placeholder="Full name"
          aria-label="Full name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        {errors.name ? (
          <p className="text-error mt-1 text-xs">{errors.name}</p>
        ) : null}
      </div>
      <div>
        <Input
          type="email"
          placeholder="Email"
          aria-label="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        {errors.email ? (
          <p className="text-error mt-1 text-xs">{errors.email}</p>
        ) : null}
      </div>
      <div>
        <Input
          type="tel"
          placeholder="Phone"
          aria-label="Phone"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
        />
        {errors.phone ? (
          <p className="text-error mt-1 text-xs">{errors.phone}</p>
        ) : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Input
            type="date"
            aria-label="Reservation date"
            min={today}
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
          {errors.date ? (
            <p className="text-error mt-1 text-xs">{errors.date}</p>
          ) : null}
        </div>
        <div>
          <Select
            aria-label="Preferred time"
            value={form.time}
            onChange={(e) => setForm({ ...form, time: e.target.value })}
          >
            <option value="">Preferred time</option>
            {timeSlots.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
          {errors.time ? (
            <p className="text-error mt-1 text-xs">{errors.time}</p>
          ) : null}
        </div>
      </div>
      <div>
        <Input
          type="number"
          min={1}
          max={12}
          placeholder="Party size"
          aria-label="Party size"
          value={form.partySize}
          onChange={(e) => setForm({ ...form, partySize: e.target.value })}
        />
        {errors.partySize ? (
          <p className="text-error mt-1 text-xs">{errors.partySize}</p>
        ) : null}
      </div>
      <Textarea
        placeholder="Special requests (optional)"
        aria-label="Special requests"
        value={form.specialRequests}
        onChange={(e) => setForm({ ...form, specialRequests: e.target.value })}
      />
      <Button
        type="submit"
        disabled={status === "submitting"}
        className="w-full"
      >
        {status === "submitting" ? "Submitting..." : "Submit Enquiry"}
      </Button>
      {status === "success" ? (
        <Alert className="border-success/30 bg-success/5 text-success">
          Your reservation enquiry was received (demo). No real table has been
          reserved.
        </Alert>
      ) : null}
      {status === "error" ? (
        <Alert className="border-error/30 bg-error/5 text-error">
          Something went wrong. Please try again.
        </Alert>
      ) : null}
    </form>
  );
}
