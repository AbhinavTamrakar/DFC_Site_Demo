"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, Info, LoaderCircle, Send, TriangleAlert } from "lucide-react";
import { ErrorNotice } from "@/components/ErrorNotice";
import { cn } from "@/lib/format";
import { api, USE_MOCK } from "@/lib/services";
import { getErrorMessage } from "@/lib/services/errors";
import type { ContactInput, ContactResult, ContactTopic } from "@/lib/types";

const TOPICS: Array<{ value: ContactTopic; label: string }> = [
  { value: "general", label: "General enquiry" },
  { value: "partnership", label: "Partnership & sponsorship" },
  { value: "store", label: "Store & order support" },
];

const MESSAGE_LIMIT = 1500;

type FieldErrors = Partial<Record<"name" | "email" | "phone" | "message", string>>;

export function ContactForm({ initialTopic }: { initialTopic: ContactTopic }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState<ContactTopic>(initialTopic);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ContactResult | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const clearError = (field: keyof FieldErrors) => {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: FieldErrors = {};
    if (name.trim().length < 2) nextErrors.name = "Enter your name (at least 2 characters).";
    if (!email.trim()) {
      nextErrors.email = "Enter your email address so the club can reply.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (phone.trim() && phone.replace(/\D/g, "").length < 7) {
      nextErrors.phone = "Enter a valid phone number, or leave this field blank.";
    }
    if (message.trim().length < 10) {
      nextErrors.message = "Write a message of at least 10 characters.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError("Please fix the highlighted fields before sending your message.");
      const first = (["name", "email", "phone", "message"] as const).find((field) => nextErrors[field]);
      if (first) {
        formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus();
      }
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const input: ContactInput = {
        name: name.trim(),
        email: email.trim(),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        topic,
        message: message.trim(),
      };
      const response = await api.contact.submitEnquiry(input);
      setResult(response);
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (cause: unknown) {
      setFormError(getErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setResult(null);
    setName("");
    setEmail("");
    setPhone("");
    setMessage("");
    setErrors({});
    setFormError(null);
  };

  if (result) {
    return (
      <div
        role="status"
        className="relative overflow-hidden border-2 border-navy bg-yellow p-5 text-navy shadow-[8px_8px_0_0_#07112B] sm:p-8"
      >
        <span
          className="flex h-14 w-14 items-center justify-center bg-navy text-yellow"
          aria-hidden="true"
        >
          <Check className="h-7 w-7" />
        </span>
        <h2 className="display mt-5 text-4xl leading-none sm:text-5xl">Message received.</h2>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-navy/80">{result.message}</p>
        <div className="mt-5 inline-flex flex-wrap items-center gap-2 border-2 border-navy bg-white px-3.5 py-2">
          <span className="font-condensed text-xs font-bold uppercase tracking-[0.16em] text-royal">
            Reference
          </span>
          <span className="font-condensed text-lg font-extrabold tracking-wide text-navy">
            {result.reference}
          </span>
        </div>
        <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-navy/70">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {USE_MOCK
            ? "This is the mock service, so no message was sent anywhere. With a connected backend, the club would receive your enquiry."
            : "Your enquiry was sent to the club's service. Replies usually take a few working days."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={resetForm} className="btn btn-navy">
            Send another message
          </button>
          <Link href="/" className="btn btn-outline-dark">
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      data-reveal
      noValidate
      onSubmit={handleSubmit}
      className="border-2 border-navy/10 bg-white p-5 sm:p-6 lg:p-7"
      aria-label="Contact form"
    >
      {formError ? <ErrorNotice title="Message not sent" message={formError} className="mb-6" /> : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="field-label">
            Your name <span className="font-semibold text-royal">*</span>
          </label>
          <input
            id="contact-name"
            name="name"
            data-field="name"
            type="text"
            autoComplete="name"
            className="field"
            placeholder="Full name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              clearError("name");
            }}
            aria-invalid={errors.name ? "true" : undefined}
            aria-describedby={errors.name ? "contact-name-error" : undefined}
            disabled={submitting}
            required
          />
          {errors.name ? (
            <p id="contact-name-error" role="alert" className="mt-2 flex items-start gap-1.5 text-sm font-medium text-royal">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {errors.name}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="contact-email" className="field-label">
            Email <span className="font-semibold text-royal">*</span>
          </label>
          <input
            id="contact-email"
            name="email"
            data-field="email"
            type="email"
            autoComplete="email"
            className="field"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              clearError("email");
            }}
            aria-invalid={errors.email ? "true" : undefined}
            aria-describedby={errors.email ? "contact-email-error" : undefined}
            disabled={submitting}
            required
          />
          {errors.email ? (
            <p id="contact-email-error" role="alert" className="mt-2 flex items-start gap-1.5 text-sm font-medium text-royal">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {errors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="contact-phone" className="field-label">
            Phone{" "}
            <span className="font-medium normal-case tracking-normal text-navy/45">(optional)</span>
          </label>
          <input
            id="contact-phone"
            name="phone"
            data-field="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className="field"
            placeholder="98XXXXXXXX"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
              clearError("phone");
            }}
            aria-invalid={errors.phone ? "true" : undefined}
            aria-describedby={errors.phone ? "contact-phone-error" : undefined}
            disabled={submitting}
          />
          {errors.phone ? (
            <p id="contact-phone-error" role="alert" className="mt-2 flex items-start gap-1.5 text-sm font-medium text-royal">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {errors.phone}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="contact-topic" className="field-label">
            Topic <span className="font-semibold text-royal">*</span>
          </label>
          <select
            id="contact-topic"
            name="topic"
            className="field"
            value={topic}
            onChange={(event) => setTopic(event.target.value as ContactTopic)}
            disabled={submitting}
          >
            {TOPICS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {topic === "partnership" ? (
            <p className="mt-2 text-xs leading-relaxed text-navy/55">
              Tell us about your brand and what kind of partnership you have in mind. No sponsors
              have been announced for 2027 yet.
            </p>
          ) : null}
        </div>

        <div className="sm:col-span-2">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="contact-message" className="field-label">
              Message <span className="font-semibold text-royal">*</span>
            </label>
            <span
              className={cn(
                "font-condensed text-xs font-semibold tracking-[0.08em] text-navy/45",
                message.length > MESSAGE_LIMIT && "text-royal",
              )}
            >
              {message.length} / {MESSAGE_LIMIT}
            </span>
          </div>
          <textarea
            id="contact-message"
            name="message"
            data-field="message"
            className="field"
            placeholder={
              topic === "partnership"
                ? "Tell us about your organisation and the partnership you would like to discuss…"
                : "How can we help?"
            }
            value={message}
            maxLength={MESSAGE_LIMIT}
            onChange={(event) => {
              setMessage(event.target.value);
              clearError("message");
            }}
            aria-invalid={errors.message ? "true" : undefined}
            aria-describedby={errors.message ? "contact-message-error" : "contact-message-hint"}
            disabled={submitting}
            required
          />
          {errors.message ? (
            <p id="contact-message-error" role="alert" className="mt-2 flex items-start gap-1.5 text-sm font-medium text-royal">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {errors.message}
            </p>
          ) : (
            <p id="contact-message-hint" className="mt-1.5 text-xs leading-relaxed text-navy/50">
              At least 10 characters. Please do not include passwords, PINs, OTPs or payment details.
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4 border-t-2 border-navy/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex max-w-md items-start gap-2 text-xs leading-relaxed text-navy/55">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-royal" aria-hidden="true" />
          {USE_MOCK
            ? "Demo form: in mock mode your message is validated locally and is not sent to anyone."
            : "Your message is sent to the club's service and handled under the privacy notice."}
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="btn btn-yellow shrink-0 border-navy shadow-[4px_4px_0_0_#07112B] hover:bg-white"
        >
          {submitting ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
              Sending…
            </>
          ) : (
            <>
              <Send className="h-4 w-4" aria-hidden="true" />
              Send message
            </>
          )}
        </button>
      </div>
    </form>
  );
}
