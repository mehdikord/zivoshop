"use client";

import { useState } from "react";
import { ArrowLeft, Check, Loader2, Truck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { allowedTransitions, type OrderStatusValue } from "@/lib/order-status";
import { StatusPill, getStatusMeta } from "@/components/admin/orders/order-ui";

interface OrderStatusDialogProps {
  orderId: string;
  orderNumber?: string;
  currentStatus: string;
  currentTrackNo?: string | null;
  /** Pre-select a target status when the dialog opens. */
  initialStatus?: OrderStatusValue | "";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const fieldClass =
  "w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-text placeholder:text-text-muted transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15";

export function OrderStatusDialog({
  orderId,
  orderNumber,
  currentStatus,
  currentTrackNo,
  initialStatus = "",
  open,
  onOpenChange,
  onSuccess,
}: OrderStatusDialogProps) {
  const [newStatus, setNewStatus] = useState<OrderStatusValue | "">(initialStatus);
  const [note, setNote] = useState("");
  const [trackNo, setTrackNo] = useState(currentTrackNo ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const allowed = allowedTransitions(currentStatus);
  const showTrackNo = newStatus === "shipped" || Boolean(currentTrackNo) || currentStatus === "shipped";
  const trackChanged = trackNo.trim() !== (currentTrackNo ?? "");
  const canSubmit = Boolean(newStatus) || trackChanged;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus || undefined,
          note: note.trim() || undefined,
          trackNo: trackChanged ? trackNo.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        onSuccess();
        onOpenChange(false);
      } else {
        setError(data.message || "خطا در تغییر وضعیت");
      }
    } catch {
      setError("خطای شبکه");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-md overflow-y-auto p-0 sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader className="border-b border-border px-6 py-5 text-start sm:text-start">
            <DialogTitle className="text-base font-bold">
              تغییر وضعیت سفارش
              {orderNumber ? (
                <span className="ms-1.5 font-mono text-sm text-text-muted" dir="ltr">
                  #{orderNumber}
                </span>
              ) : null}
            </DialogTitle>
            <DialogDescription className="flex items-center gap-2 text-xs text-text-muted">
              وضعیت فعلی:
              <StatusPill status={currentStatus} />
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 px-6 py-5">
            <div>
              <p className="mb-2 text-sm font-medium text-text">وضعیت جدید</p>
              {allowed.length === 0 ? (
                <p className="rounded-xl bg-surface-secondary px-3 py-3 text-xs text-text-secondary">
                  این سفارش در وضعیت نهایی است و وضعیت آن قابل تغییر نیست.
                </p>
              ) : (
                <div className="grid gap-2" role="radiogroup" aria-label="وضعیت جدید">
                  {allowed.map((s) => {
                    const meta = getStatusMeta(s);
                    const Icon = meta.icon;
                    const active = newStatus === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setNewStatus(active ? "" : s)}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border px-3.5 py-3 text-start transition-colors",
                          active
                            ? "border-primary bg-surface-secondary ring-2 ring-primary/10"
                            : "border-border hover:border-primary/40"
                        )}
                      >
                        <span
                          className="flex size-9 shrink-0 items-center justify-center rounded-lg"
                          style={{ backgroundColor: meta.soft, color: meta.color }}
                        >
                          <Icon className="size-4" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5 text-sm font-semibold text-text">
                            <span className="text-text-muted">{getStatusMeta(currentStatus).label}</span>
                            <ArrowLeft className="size-3.5 text-text-muted" aria-hidden />
                            {meta.label}
                          </span>
                          <span className="block text-[11px] text-text-muted">{meta.hint}</span>
                        </span>
                        <span
                          className={cn(
                            "flex size-5 shrink-0 items-center justify-center rounded-full border",
                            active ? "border-primary bg-primary text-primary-foreground" : "border-border"
                          )}
                          aria-hidden
                        >
                          {active ? <Check className="size-3" /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {showTrackNo && (
              <div>
                <label htmlFor="osd-track" className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-text">
                  <Truck className="size-4 text-text-muted" aria-hidden />
                  کد رهگیری پستی
                </label>
                <input
                  id="osd-track"
                  value={trackNo}
                  onChange={(e) => setTrackNo(e.target.value)}
                  placeholder="مثلاً 123456789012345678"
                  dir="ltr"
                  className={cn(fieldClass, "text-left font-mono")}
                />
                <p className="mt-1 text-[11px] text-text-muted">
                  کد رهگیری در پنل کاربری مشتری نمایش داده می‌شود.
                </p>
              </div>
            )}

            <div>
              <label htmlFor="osd-note" className="mb-1.5 block text-sm font-medium text-text">
                یادداشت <span className="text-xs font-normal text-text-muted">(اختیاری)</span>
              </label>
              <textarea
                id="osd-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="مثلاً دلیل لغو یا توضیح برای تاریخچه سفارش..."
                rows={3}
                className={cn(fieldClass, "resize-none")}
              />
            </div>

            {error && (
              <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive-light p-3 text-sm text-destructive">
                {error}
              </div>
            )}
          </div>

          <DialogFooter className="border-t border-border px-6 py-4">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={loading}>
              انصراف
            </Button>
            <Button
              type="submit"
              size="sm"
              variant={newStatus === "cancelled" ? "destructive" : "default"}
              disabled={loading || !canSubmit}
            >
              {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
              {loading ? "در حال ثبت..." : "ثبت تغییرات"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
