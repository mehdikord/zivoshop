import { cn } from "@/lib/utils";

const LEVELS = [
  { label: "خیلی ضعیف", bar: "bg-destructive", text: "text-destructive" },
  { label: "ضعیف", bar: "bg-destructive", text: "text-destructive" },
  { label: "متوسط", bar: "bg-warning", text: "text-warning" },
  { label: "خوب", bar: "bg-gold-dark", text: "text-gold-dark" },
  { label: "قوی", bar: "bg-success", text: "text-success" },
] as const;

/** 0–4 score: length, length+, letters & digits, symbols or mixed case. */
export function passwordScore(value: string): number {
  if (!value) return 0;
  let score = 0;
  if (value.length >= 6) score++;
  if (value.length >= 10) score++;
  if (/\d/.test(value) && /\D/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value) || (/[a-z]/.test(value) && /[A-Z]/.test(value))) score++;
  return score;
}

/** Four-segment strength meter shown under new-password fields. */
export function PasswordStrength({ value }: { value: string }) {
  if (!value) return null;
  const score = passwordScore(value);
  const level = LEVELS[score] ?? LEVELS[0];

  return (
    <div className="flex animate-zivo-fade-in items-center gap-3 px-1" aria-live="polite">
      <div className="flex flex-1 gap-1" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors duration-500",
              i <= score ? level.bar : "bg-border/70",
            )}
          />
        ))}
      </div>
      <span className={cn("shrink-0 text-[11px] font-bold", level.text)}>
        امنیت گذرواژه: {level.label}
      </span>
    </div>
  );
}
