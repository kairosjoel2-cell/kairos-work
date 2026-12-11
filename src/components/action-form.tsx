"use client";

import { useRef, useState } from "react";
import type { ActionResult } from "@/lib/types";

export interface FieldDef {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "date" | "url" | "textarea" | "select";
  required?: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
  defaultValue?: string;
  autoComplete?: string;
  rows?: number;
  min?: string;
}

interface ActionFormProps {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  fields: FieldDef[];
  submitLabel: string;
  pendingLabel?: string;
  hidden?: Record<string, string>;
  submitClassName?: string;
  resetOnSuccess?: boolean;
  onSuccess?: (result: ActionResult) => void;
  className?: string;
}

/**
 * Progressive-enhancement form for Next 14 server actions.
 * Uses stable React APIs only (no canary hooks): local state for
 * pending/error, direct server-action invocation, useFormStatus-free.
 */
export function ActionForm({
  action,
  fields,
  submitLabel,
  pendingLabel = "Working…",
  hidden = {},
  submitClassName = "btn-primary",
  resetOnSuccess = false,
  onSuccess,
  className = "",
}: ActionFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAction(formData: FormData) {
    setPending(true);
    setError(null);
    try {
      const result = await action(null, formData);
      if (!result.ok) {
        setError(result.error ?? "Something went wrong. Please try again.");
      } else {
        if (resetOnSuccess) formRef.current?.reset();
        onSuccess?.(result);
      }
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={formRef} action={handleAction} className={`space-y-4 ${className}`}>
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}

      {fields.map((f) => (
        <div key={f.name}>
          <label htmlFor={`af-${f.name}`} className="label">
            {f.label}
          </label>
          {f.type === "textarea" ? (
            <textarea
              id={`af-${f.name}`}
              name={f.name}
              rows={f.rows ?? 4}
              required={f.required}
              placeholder={f.placeholder}
              defaultValue={f.defaultValue}
              className="input"
            />
          ) : f.type === "select" ? (
            <select
              id={`af-${f.name}`}
              name={f.name}
              required={f.required}
              defaultValue={f.defaultValue}
              className="input"
            >
              {(f.options ?? []).map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              id={`af-${f.name}`}
              name={f.name}
              type={f.type ?? "text"}
              required={f.required}
              placeholder={f.placeholder}
              defaultValue={f.defaultValue}
              autoComplete={f.autoComplete}
              min={f.min}
              className="input"
            />
          )}
        </div>
      ))}

      {error ? (
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
          {error}
        </p>
      ) : null}

      <button type="submit" disabled={pending} className={submitClassName}>
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}