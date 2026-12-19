import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const inputClass = "w-full min-h-[48px] rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground placeholder:text-muted focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30 disabled:opacity-60";

export function AuthField({ id, label, hint, ...props }) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <input id={id} className={inputClass} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
      {hint && <p id={`${id}-hint`} className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function PasswordField({ id, label = "Password", hint, disabled, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <div className="relative">
        <input id={id} type={visible ? "text" : "password"} className={`${inputClass} pr-14`}
          aria-describedby={hint ? `${id}-hint` : undefined} disabled={disabled} {...props} />
        <button type="button" disabled={disabled} onClick={() => setVisible((value) => !value)}
          className="btn-icon absolute inset-y-0 right-1 my-auto h-11 w-11"
          aria-label={visible ? "Hide password" : "Show password"} aria-controls={id}>
          {visible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
        </button>
      </div>
      {hint && <p id={`${id}-hint`} className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function AuthError({ message }) {
  return message ? (
    <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-foreground">
      {message}
    </p>
  ) : null;
}

export function AuthSubmit({ busy, children, pendingLabel }) {
  return (
    <button type="submit" disabled={busy} className="btn-primary flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl font-semibold disabled:cursor-not-allowed disabled:opacity-60">
      {busy && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {busy ? pendingLabel : children}
    </button>
  );
}
