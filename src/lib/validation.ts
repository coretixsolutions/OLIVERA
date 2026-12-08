export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function validateContact(values: {
  name: string;
  email: string;
  message: string;
}) {
  const errors: { name?: string; email?: string; message?: string } = {};
  if (!values.name.trim()) errors.name = "Name is required.";
  if (!values.email.trim()) errors.email = "Email is required.";
  else if (!isValidEmail(values.email)) errors.email = "Enter a valid email.";
  if (!values.message.trim()) errors.message = "Message is required.";
  else if (values.message.trim().length < 10)
    errors.message = "Message must be at least 10 characters.";
  return errors;
}

export function isPastDate(
  value: string,
  today = new Date().toISOString().split("T")[0],
) {
  return value < today;
}

export function validateReservation(values: {
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  partySize: string;
}) {
  const errors: {
    name?: string;
    email?: string;
    phone?: string;
    date?: string;
    time?: string;
    partySize?: string;
  } = {};
  if (!values.name.trim()) errors.name = "Name is required.";
  if (!values.email.trim()) errors.email = "Email is required.";
  else if (!isValidEmail(values.email)) errors.email = "Enter a valid email.";
  if (!values.phone.trim()) errors.phone = "Phone is required.";
  if (!values.date) errors.date = "Date is required.";
  else if (isPastDate(values.date))
    errors.date = "Please choose a future date.";
  if (!values.time) errors.time = "Time is required.";
  const size = Number(values.partySize);
  if (!size || size < 1 || size > 12)
    errors.partySize = "Party size must be between 1 and 12.";
  return errors;
}
