"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { validateContact } from "@/lib/validation";

type FormState = {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
};

export function ContactForm() {
  const [form, setForm] = useState<FormState>({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof FormState, string>>
  >({});
  const [status, setStatus] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");

  function validate(values: FormState) {
    return validateContact(values);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setStatus("submitting");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Request failed");
      setStatus("success");
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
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
      <Input
        type="tel"
        placeholder="Phone (optional)"
        aria-label="Phone"
        value={form.phone}
        onChange={(e) => setForm({ ...form, phone: e.target.value })}
      />
      <Input
        placeholder="Subject (optional)"
        aria-label="Subject"
        value={form.subject}
        onChange={(e) => setForm({ ...form, subject: e.target.value })}
      />
      <div>
        <Textarea
          placeholder="Message"
          aria-label="Message"
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
        />
        {errors.message ? (
          <p className="text-error mt-1 text-xs">{errors.message}</p>
        ) : null}
      </div>
      <Button
        type="submit"
        disabled={status === "submitting"}
        className="w-full"
      >
        {status === "submitting" ? "Sending..." : "Send Message"}
      </Button>
      {status === "success" ? (
        <Alert className="border-success/30 bg-success/5 text-success">
          Your message was received (demo). No email was sent.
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
