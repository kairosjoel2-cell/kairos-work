"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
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

function SubmitButton({
  label,
  pendingLabel,
  className,
}: {
  label: string;
  pendingLabel?: string;
  className: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? (pendingLabel ?? "Working…") : label}
    </button>
  );
}

export function ActionForm({
  action,
  fields,
  submitLabel,
  pendingLabel,
  hidden = {},
  submitClassName = "btn-primary",
  resetOnSuccess = false,
  onSuccess,
  className = "",
}: ActionFormProps) {
  const [state, formAction] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);
  const handledRef = useRef<string | null>(null);

  useEffect(() => {
    if (state?.ok && resetOnSuccess && state.data && handledRef.current !== state.data) {
      handledRef.current = state.data;
      formRef.current?.reset();
    }
    if (state?.ok) {
      onSuccess?.(state);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className={`space-y-4 ${className}`}>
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

      {state && !state.ok && state.error ? (
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
          {state.error}
        </p>
      ) : null}

      <SubmitButton label={submitLabel} pendingLabel={pendingLabel} className={submitClassName} />
    </form>
  );
}