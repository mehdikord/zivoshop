"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MapPin, Plus } from "lucide-react";
import { toast } from "sonner";
import { AddressForm } from "@/components/checkout/address-form";
import { AddressTile } from "@/components/account/address-tile";
import { AccountAddressesSkeleton } from "@/components/account/account-skeletons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ConfirmationDialog } from "@/components/feedback/confirmation-dialog";
import { useAuthStore } from "@/stores/auth-store";
import { useHydrated } from "@/hooks/use-hydrated";
import { useStaggerReveal } from "@/hooks/use-stagger-reveal";
import { formatNumber } from "@/lib/format";
import type { Address } from "@/types";

type ApiAddress = {
  id: string;
  title: string;
  provinceId: string;
  provinceName: string;
  cityId: string;
  cityName: string;
  postalCode: string;
  fullAddress: string;
  receiverName?: string | null;
  receiverPhone?: string | null;
  isDefault: boolean;
};

function mapApiAddress(a: ApiAddress): Address {
  return {
    id: a.id,
    title: a.title,
    province: a.provinceName,
    city: a.cityName,
    // Needed so the edit form opens with province / city pre-selected.
    provinceId: a.provinceId,
    cityId: a.cityId,
    postalCode: a.postalCode,
    fullAddress: a.fullAddress,
    receiverName: a.receiverName ?? undefined,
    receiverPhone: a.receiverPhone ?? undefined,
    isDefault: a.isDefault,
  };
}

export default function AccountAddresses() {
  const hydrated = useHydrated();
  const user = useAuthStore((s) => s.user);
  const root = useRef<HTMLDivElement>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Address | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<Address | undefined>(undefined);
  const [busyId, setBusyId] = useState<string | null>(null);

  /** Fetches the address book; resolves to null when the request fails. */
  const fetchAddresses = useCallback(async (): Promise<Address[] | null> => {
    try {
      const res = await fetch("/api/addresses");
      const data = await res.json();
      if (data.success) return (data.data as ApiAddress[]).map(mapApiAddress);
      toast.error(data.message || "خطا در دریافت آدرس‌ها");
    } catch {
      toast.error("خطای شبکه در دریافت آدرس‌ها");
    }
    return null;
  }, []);

  const load = useCallback(async () => {
    const list = await fetchAddresses();
    if (list) setAddresses(list);
  }, [fetchAddresses]);

  useEffect(() => {
    let cancelled = false;
    fetchAddresses().then((list) => {
      if (cancelled) return;
      if (list) setAddresses(list);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchAddresses]);

  useStaggerReveal(root, [loading]);

  const openForm = (address?: Address) => {
    setEditing(address);
    setFormOpen(true);
  };
  const closeForm = () => {
    setFormOpen(false);
    setEditing(undefined);
  };

  async function handleSave(addr: Omit<Address, "id"> & { id?: string }) {
    const body = JSON.stringify({
      title: addr.title,
      provinceId: addr.provinceId,
      cityId: addr.cityId,
      postalCode: addr.postalCode,
      fullAddress: addr.fullAddress,
      receiverName: addr.receiverName,
      receiverPhone: addr.receiverPhone,
      isDefault: addr.isDefault,
    });
    try {
      const res = editing
        ? await fetch(`/api/addresses/${editing.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body,
          })
        : await fetch("/api/addresses", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
          });
      const data = await res.json();
      if (data.success) {
        toast.success(editing ? "آدرس به‌روزرسانی شد" : "آدرس جدید اضافه شد");
        closeForm();
        await load();
      } else {
        toast.error(data.message || "ذخیره آدرس انجام نشد");
      }
    } catch {
      toast.error("خطای شبکه؛ دوباره تلاش کنید");
    }
  }

  async function handleDelete() {
    if (!deleteTarget?.id) return;
    try {
      const res = await fetch(`/api/addresses/${deleteTarget.id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        toast.success("آدرس حذف شد");
        await load();
      } else {
        toast.error(data.message || "حذف آدرس انجام نشد");
      }
    } catch {
      toast.error("خطای شبکه؛ دوباره تلاش کنید");
    } finally {
      setDeleteTarget(undefined);
    }
  }

  async function handleMakeDefault(address: Address) {
    if (!address.id) return;
    setBusyId(address.id);
    try {
      const res = await fetch(`/api/addresses/${address.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDefault: true }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("آدرس پیش‌فرض تغییر کرد");
        await load();
      } else {
        toast.error(data.message || "تغییر آدرس پیش‌فرض انجام نشد");
      }
    } catch {
      toast.error("خطای شبکه؛ دوباره تلاش کنید");
    } finally {
      setBusyId(null);
    }
  }

  if (!hydrated || loading) return <AccountAddressesSkeleton />;

  // Default first, then the rest in their saved order.
  const sorted = [...addresses].sort((a, b) => Number(!!b.isDefault) - Number(!!a.isDefault));

  return (
    <div ref={root} className="space-y-5">
      {addresses.length === 0 ? (
        <div className="rounded-[1.6rem] bg-surface ring-1 ring-border/60">
          <EmptyState
            icon={MapPin}
            title="هنوز آدرسی ذخیره نکرده‌اید"
            description="یک آدرس اضافه کنید تا هنگام خرید، سریع‌تر سفارش ثبت کنید."
            action={
              <button
                type="button"
                onClick={() => openForm()}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                <Plus className="size-4" aria-hidden />
                افزودن اولین آدرس
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-text-secondary">
              {formatNumber(addresses.length)} آدرس ذخیره‌شده
            </p>
            <button
              type="button"
              onClick={() => openForm()}
              className="inline-flex h-11 items-center gap-2 rounded-2xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow-soft transition-colors hover:bg-primary-hover focus-visible:ring-4 focus-visible:ring-gold/40 focus-visible:outline-none"
            >
              <Plus className="size-4" aria-hidden />
              افزودن آدرس
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {sorted.map((address) => (
              <AddressTile
                key={address.id}
                address={address}
                busy={busyId === address.id}
                onEdit={() => openForm(address)}
                onMakeDefault={() => handleMakeDefault(address)}
                onDelete={() => setDeleteTarget(address)}
              />
            ))}
            <button
              type="button"
              data-reveal
              onClick={() => openForm()}
              className="group flex min-h-48 flex-col items-center justify-center gap-3 rounded-[1.6rem] border-2 border-dashed border-gold-dark/30 bg-gold-light/10 p-6 text-gold-dark transition-all hover:border-gold-dark/60 hover:bg-gold-light/25 focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none"
            >
              <span className="grid size-12 place-items-center rounded-full bg-surface shadow-soft transition-transform duration-500 ease-out-expo group-hover:scale-110 group-hover:rotate-90">
                <Plus className="size-5" aria-hidden />
              </span>
              <span className="text-sm font-extrabold">افزودن آدرس جدید</span>
            </button>
          </div>
        </>
      )}

      <Dialog open={formOpen} onOpenChange={(open) => (open ? setFormOpen(true) : closeForm())}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[1.6rem] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "ویرایش آدرس" : "افزودن آدرس جدید"}</DialogTitle>
            <DialogDescription>
              {editing ? "اطلاعات آدرس را ویرایش کنید." : "آدرس جدیدی برای ارسال سفارش‌ها اضافه کنید."}
            </DialogDescription>
          </DialogHeader>
          <AddressForm
            key={editing?.id ?? "new"}
            initial={editing}
            defaultName={user?.name}
            defaultPhone={user?.mobile}
            onSave={handleSave}
            onCancel={closeForm}
          />
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(undefined);
        }}
        title="حذف آدرس"
        description={`آدرس «${deleteTarget?.title ?? ""}» حذف شود؟ این کار قابل بازگشت نیست.`}
        confirmLabel="حذف آدرس"
        confirmVariant="destructive"
        icon="destructive"
        onConfirm={handleDelete}
      />
    </div>
  );
}
