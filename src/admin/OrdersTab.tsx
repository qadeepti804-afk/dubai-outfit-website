import { AnimatePresence } from "framer-motion";
import { RefreshCw, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ORDER_STATUSES, type OrderPage, type OrderRecord, type OrderStatus } from "../lib/orders";
import { ApiError, deleteOrder, getOrders, setOrderStatus } from "./api";
import { ConfirmDialog } from "./ConfirmDialog";
import { formatMoney } from "./helpers";
import { useAdminI18n } from "./i18n";
import { useToast } from "./Toast";
import { btn, LoadState, Spinner } from "./ui";

type Props = {
  /** Loads the first time the tab is opened, and again each time it is opened after that. */
  visible: boolean;
  /** Login prompt on 401, a friendly message otherwise. */
  onError: (error: unknown) => void;
};

/** Colours per status: pending stands out, cancelled fades. */
const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "bg-accent/20 text-ink",
  paid: "bg-[#157a3c]/12 text-[#0f5c2c]",
  shipped: "bg-brand/12 text-brand-deep",
  cancelled: "bg-line text-muted",
};

/** "Pedidos": orders saved when customers send or copy them, newest first, with their status. */
export function OrdersTab({ visible, onError }: Props) {
  const { t, lang } = useAdminI18n();
  const { showToast } = useToast();
  const locale = lang === "es" ? "es-MX" : "en-US";

  const [filter, setFilter] = useState<OrderStatus | null>(null);
  const [page, setPage] = useState<OrderPage | null>(null);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [loadingMore, setLoadingMore] = useState(false);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<OrderRecord | null>(null);
  /** Ignores an answer that arrives after a newer request (quick filter changes). */
  const requestId = useRef(0);

  const load = useCallback(
    async (nextFilter: OrderStatus | null) => {
      const id = ++requestId.current;
      setStatus((current) => (current === "ready" ? current : "loading"));
      try {
        const result = await getOrders(nextFilter, null);
        if (id !== requestId.current) return;
        setPage(result);
        setStatus("ready");
      } catch (error) {
        if (id !== requestId.current) return;
        setStatus((current) => (current === "ready" ? current : "error"));
        onError(error);
      }
    },
    [onError]
  );

  // Fresh list each time the tab is opened (new orders arrive while the panel is open).
  useEffect(() => {
    if (visible) void load(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const chooseFilter = (next: OrderStatus | null) => {
    setFilter(next);
    void load(next);
  };

  const loadMore = async () => {
    if (!page?.nextBefore) return;
    setLoadingMore(true);
    try {
      const more = await getOrders(filter, page.nextBefore);
      setPage((current) => (current ? { orders: [...current.orders, ...more.orders], counts: more.counts, nextBefore: more.nextBefore } : more));
    } catch (error) {
      onError(error);
    } finally {
      setLoadingMore(false);
    }
  };

  const changeStatus = async (order: OrderRecord, next: OrderStatus) => {
    if (next === order.status) return;
    setBusyCode(order.code);
    try {
      await setOrderStatus(order.code, next);
      setPage((current) => {
        if (!current) return current;
        const counts = { ...current.counts, [order.status]: current.counts[order.status] - 1, [next]: current.counts[next] + 1 };
        // Filtered by the old status: the order leaves this view.
        const orders =
          filter && filter !== next
            ? current.orders.filter((o) => o.code !== order.code)
            : current.orders.map((o) => (o.code === order.code ? { ...o, status: next } : o));
        return { ...current, orders, counts };
      });
      showToast("success", t.orders.statusSaved(order.code, t.orders.status[next]));
    } catch (error) {
      reportOrderError(error);
    } finally {
      setBusyCode(null);
    }
  };

  const confirmDelete = async () => {
    const order = toDelete;
    if (!order) return;
    setBusyCode(order.code);
    try {
      await deleteOrder(order.code);
      setPage((current) =>
        current
          ? {
              ...current,
              orders: current.orders.filter((o) => o.code !== order.code),
              counts: { ...current.counts, [order.status]: Math.max(0, current.counts[order.status] - 1) },
            }
          : current
      );
      showToast("success", t.orders.deleted(order.code));
    } catch (error) {
      reportOrderError(error);
    } finally {
      setBusyCode(null);
      setToDelete(null);
    }
  };

  /** 401 = login again; anything else = "couldn't update". */
  const reportOrderError = (error: unknown) => {
    if (error instanceof ApiError && error.status === 401) onError(error);
    else showToast("error", t.orders.error);
  };

  const total = page ? ORDER_STATUSES.reduce((sum, s) => sum + page.counts[s], 0) : 0;
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  const money = (cents: number) => formatMoney(cents / 100, locale);

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[2.1rem] leading-[1.1] text-ink sm:text-[2.6rem]">{t.orders.title}</h1>
          <p className="mt-2 max-w-xl text-[15px] leading-snug text-muted">{t.orders.intro}</p>
        </div>
        <button
          type="button"
          onClick={() => void load(filter)}
          aria-label={t.orders.refresh}
          title={t.orders.refresh}
          className={btn.icon}
        >
          <RefreshCw className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>

      {/* Status filter with counts. */}
      <div role="group" aria-label={t.orders.statusLabel} className="mt-5 flex flex-wrap gap-2">
        {[null, ...ORDER_STATUSES].map((s) => {
          const selected = filter === s;
          const count = page ? (s ? page.counts[s] : total) : null;
          return (
            <button
              key={s ?? "all"}
              type="button"
              aria-pressed={selected}
              onClick={() => chooseFilter(s)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-[15px] font-bold transition-colors ${
                selected ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-brand/40"
              }`}
            >
              {s ? t.orders.status[s] : t.orders.all}
              {count !== null && <span className={selected ? "text-white/75" : "text-muted"}>{count}</span>}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {status !== "ready" ? (
          <LoadState status={status} onRetry={() => void load(filter)} />
        ) : page && page.orders.length === 0 ? (
          <p className="rounded-3xl border border-line bg-white p-6 text-center text-[15px] text-muted">
            {filter ? t.orders.emptyFiltered : t.orders.empty}
          </p>
        ) : (
          <ul className="space-y-3">
            {page?.orders.map((order) => (
              <li key={order.code} className="rounded-3xl border border-line bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <p className="font-display text-xl text-ink">#{order.code}</p>
                  <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-bold ${STATUS_STYLE[order.status]}`}>
                    {t.orders.status[order.status]}
                  </span>
                  <p className="text-sm text-muted">
                    {dateFormat.format(order.createdAt)} · {order.mode === "wholesale" ? t.orders.wholesale : t.orders.retail}
                    {order.salePct !== null && ` · ${t.orders.sale(order.salePct)}`}
                  </p>
                </div>

                <ul className="mt-3 space-y-1.5 border-t border-line pt-3 text-[15px] text-ink">
                  {order.items.map((item, i) => {
                    const details = [
                      item.size && `${t.orders.size} ${item.size === "Unitalla" ? t.orders.oneSize : item.size}`,
                      item.color && `${t.orders.color} ${item.color}`,
                    ].filter(Boolean);
                    return (
                      <li key={i} className="flex justify-between gap-3">
                        <span>
                          <span className="font-bold">{item.qty} ×</span> {item.name}
                          {details.length > 0 && <span className="text-muted"> ({details.join(", ")})</span>}
                        </span>
                        <span className="shrink-0 text-right text-muted">
                          {item.priceCents === null ? t.orders.priceTbd : `${money(item.priceCents)} ${t.orders.each}`}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                  <p className="text-[15px] font-bold text-ink">
                    {t.orders.total}: {money(order.totalCents)}
                    {order.items.some((item) => item.priceCents === null) && (
                      <span className="font-normal text-muted"> + {t.orders.priceTbd}</span>
                    )}
                  </p>
                  <div className="flex items-center gap-2">
                    {busyCode === order.code && <Spinner className="h-4 w-4 text-brand" />}
                    <label className="sr-only" htmlFor={`status-${order.code}`}>
                      {t.orders.statusLabel} #{order.code}
                    </label>
                    <select
                      id={`status-${order.code}`}
                      value={order.status}
                      disabled={busyCode === order.code}
                      onChange={(event) => void changeStatus(order, event.target.value as OrderStatus)}
                      className="min-h-11 rounded-full border border-line bg-white px-4 text-[15px] font-bold text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {t.orders.status[s]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setToDelete(order)}
                      disabled={busyCode === order.code}
                      aria-label={`${t.orders.delete} #${order.code}`}
                      title={t.orders.delete}
                      className={btn.icon}
                    >
                      <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        {status === "ready" && page?.nextBefore && (
          <button type="button" onClick={() => void loadMore()} disabled={loadingMore} className={`${btn.secondary} mt-4 w-full`}>
            {loadingMore && <Spinner className="h-4 w-4" />}
            {t.orders.more}
          </button>
        )}
      </div>

      <AnimatePresence>
        {toDelete && (
          <ConfirmDialog
            danger
            busy={busyCode === toDelete.code}
            title={t.orders.confirmDelete.title}
            text={t.orders.confirmDelete.text(toDelete.code)}
            confirmLabel={t.orders.confirmDelete.confirm}
            cancelLabel={t.orders.confirmDelete.cancel}
            onConfirm={() => void confirmDelete()}
            onCancel={() => setToDelete(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
