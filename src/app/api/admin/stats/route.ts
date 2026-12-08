import { sql } from "drizzle-orm";
import { guard, requireAdmin, rawRows, isMysql } from "@/lib/api";

export const dynamic = "force-dynamic";

type Row = Record<string, unknown>;
/** Run the dialect-appropriate SQL and return normalized rows. */
const q = (pgQuery: string, myQuery: string) =>
  rawRows(sql.raw(isMysql ? myQuery : pgQuery));
const num = (v: unknown) => Number(v ?? 0);
const str = (v: unknown) => String(v ?? "");

export async function GET() {
  return guard(async () => {
    await requireAdmin();

    const [orderAgg] = await q(
      `SELECT count(*) FILTER (WHERE status != 'cancelled') AS count,
              coalesce(sum(total) FILTER (WHERE status != 'cancelled'), 0) AS revenue,
              count(*) FILTER (WHERE status = 'pending') AS pending,
              count(*) FILTER (WHERE status = 'delivered') AS completed
       FROM orders`,
      `SELECT coalesce(sum(case when status != 'cancelled' then 1 else 0 end), 0) AS count,
              coalesce(sum(case when status != 'cancelled' then total else 0 end), 0) AS revenue,
              coalesce(sum(case when status = 'pending' then 1 else 0 end), 0) AS pending,
              coalesce(sum(case when status = 'delivered' then 1 else 0 end), 0) AS completed
       FROM orders`,
    );
    const [bookingAgg] = await q(
      `SELECT count(*) FILTER (WHERE status != 'cancelled') AS count,
              coalesce(sum(total_price) FILTER (WHERE status != 'cancelled'), 0) AS revenue,
              count(*) FILTER (WHERE status = 'pending') AS pending,
              count(*) FILTER (WHERE status = 'completed') AS completed
       FROM ceremony_bookings`,
      `SELECT coalesce(sum(case when status != 'cancelled' then 1 else 0 end), 0) AS count,
              coalesce(sum(case when status != 'cancelled' then total_price else 0 end), 0) AS revenue,
              coalesce(sum(case when status = 'pending' then 1 else 0 end), 0) AS pending,
              coalesce(sum(case when status = 'completed' then 1 else 0 end), 0) AS completed
       FROM ceremony_bookings`,
    );
    const [custAgg] = await q(
      `SELECT count(*) AS total, count(*) FILTER (WHERE active) AS active
       FROM users WHERE role = 'customer'`,
      `SELECT count(*) AS total, coalesce(sum(case when active then 1 else 0 end), 0) AS active
       FROM users WHERE role = 'customer'`,
    );
    const [payAgg] = await q(
      `SELECT coalesce(sum(p.amount) FILTER (WHERE p.status = 'paid'), 0) AS collected,
              coalesce(sum(p.amount) FILTER (WHERE p.status = 'pending'), 0) AS outstanding,
              coalesce(sum(p.amount) FILTER (WHERE p.status = 'refunded'), 0) AS refunded,
              count(*) FILTER (WHERE p.status = 'paid') AS paid_count,
              count(*) FILTER (WHERE p.status = 'pending') AS pending_count
       FROM payments p
       LEFT JOIN orders o ON o.id = p.order_id
       LEFT JOIN ceremony_bookings b ON b.id = p.booking_id
       WHERE (o.id IS NULL OR o.status != 'cancelled')
         AND (b.id IS NULL OR b.status != 'cancelled')`,
      `SELECT coalesce(sum(case when p.status = 'paid' then p.amount else 0 end), 0) AS collected,
              coalesce(sum(case when p.status = 'pending' then p.amount else 0 end), 0) AS outstanding,
              coalesce(sum(case when p.status = 'refunded' then p.amount else 0 end), 0) AS refunded,
              coalesce(sum(case when p.status = 'paid' then 1 else 0 end), 0) AS paid_count,
              coalesce(sum(case when p.status = 'pending' then 1 else 0 end), 0) AS pending_count
       FROM payments p
       LEFT JOIN orders o ON o.id = p.order_id
       LEFT JOIN ceremony_bookings b ON b.id = p.booking_id
       WHERE (o.id IS NULL OR o.status != 'cancelled')
         AND (b.id IS NULL OR b.status != 'cancelled')`,
    );

    const dailyOrders = await q(
      `SELECT to_char(created_at, 'YYYY-MM-DD') AS d, sum(total) AS v
       FROM orders WHERE status != 'cancelled' AND created_at > now() - interval '14 days' GROUP BY d`,
      `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, sum(total) AS v
       FROM orders WHERE status != 'cancelled' AND created_at > DATE_SUB(NOW(), INTERVAL 14 DAY) GROUP BY d`,
    );
    const dailyBookings = await q(
      `SELECT to_char(created_at, 'YYYY-MM-DD') AS d, sum(total_price) AS v
       FROM ceremony_bookings WHERE status != 'cancelled' AND created_at > now() - interval '14 days' GROUP BY d`,
      `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, sum(total_price) AS v
       FROM ceremony_bookings WHERE status != 'cancelled' AND created_at > DATE_SUB(NOW(), INTERVAL 14 DAY) GROUP BY d`,
    );
    const daily: { label: string; value: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
      const v =
        num(dailyOrders.find((r) => str(r.d) === d)?.v) +
        num(dailyBookings.find((r) => str(r.d) === d)?.v);
      daily.push({ label: d.slice(5), value: v });
    }

    const monthlyOrders = await q(
      `SELECT to_char(created_at, 'YYYY-MM') AS m, sum(total) AS v
       FROM orders WHERE status != 'cancelled' AND created_at > now() - interval '12 months' GROUP BY m`,
      `SELECT DATE_FORMAT(created_at, '%Y-%m') AS m, sum(total) AS v
       FROM orders WHERE status != 'cancelled' AND created_at > DATE_SUB(NOW(), INTERVAL 12 MONTH) GROUP BY m`,
    );
    const monthlyBookings = await q(
      `SELECT to_char(created_at, 'YYYY-MM') AS m, sum(total_price) AS v
       FROM ceremony_bookings WHERE status != 'cancelled' AND created_at > now() - interval '12 months' GROUP BY m`,
      `SELECT DATE_FORMAT(created_at, '%Y-%m') AS m, sum(total_price) AS v
       FROM ceremony_bookings WHERE status != 'cancelled' AND created_at > DATE_SUB(NOW(), INTERVAL 12 MONTH) GROUP BY m`,
    );
    const monthly: { label: string; value: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const dt = new Date();
      dt.setMonth(dt.getMonth() - i);
      const m = dt.toISOString().slice(0, 7);
      monthly.push({
        label: dt.toLocaleString("en-US", { month: "short" }),
        value:
          num(monthlyOrders.find((r) => str(r.m) === m)?.v) +
          num(monthlyBookings.find((r) => str(r.m) === m)?.v),
      });
    }

    const yearlyOrders = await q(
      `SELECT to_char(created_at, 'YYYY') AS y, sum(total) AS v FROM orders
       WHERE status != 'cancelled' GROUP BY y ORDER BY y`,
      `SELECT DATE_FORMAT(created_at, '%Y') AS y, sum(total) AS v FROM orders
       WHERE status != 'cancelled' GROUP BY y ORDER BY y`,
    );
    const yearlyBookings = await q(
      `SELECT to_char(created_at, 'YYYY') AS y, sum(total_price) AS v FROM ceremony_bookings
       WHERE status != 'cancelled' GROUP BY y ORDER BY y`,
      `SELECT DATE_FORMAT(created_at, '%Y') AS y, sum(total_price) AS v FROM ceremony_bookings
       WHERE status != 'cancelled' GROUP BY y ORDER BY y`,
    );
    const years = [...new Set([...yearlyOrders, ...yearlyBookings].map((r) => str(r.y)))].sort();
    const yearly = years.map((y) => ({
      label: y,
      value:
        num(yearlyOrders.find((r) => str(r.y) === y)?.v) +
        num(yearlyBookings.find((r) => str(r.y) === y)?.v),
    }));

    const portable = (s: string) => q(s, s);
    const topProducts = await portable(
      `SELECT oi.name, sum(oi.quantity) AS qty, sum(oi.quantity * oi.unit_price) AS revenue
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       WHERE o.status != 'cancelled'
       GROUP BY oi.name ORDER BY qty DESC LIMIT 5`,
    );
    const topPackages = await portable(
      `SELECT package_name AS name, count(*) AS qty, sum(total_price) AS revenue
       FROM ceremony_bookings WHERE status != 'cancelled'
       GROUP BY package_name ORDER BY qty DESC LIMIT 5`,
    );
    const growth = await q(
      `SELECT to_char(created_at, 'YYYY-MM') AS m, count(*) AS v
       FROM users WHERE role = 'customer' AND created_at > now() - interval '12 months'
       GROUP BY m ORDER BY m`,
      `SELECT DATE_FORMAT(created_at, '%Y-%m') AS m, count(*) AS v
       FROM users WHERE role = 'customer' AND created_at > DATE_SUB(NOW(), INTERVAL 12 MONTH)
       GROUP BY m ORDER BY m`,
    );

    const recentOrders = await portable(
      `SELECT ref, customer_name AS name, total AS amount, status, created_at AS at, 'order' AS kind
       FROM orders ORDER BY created_at DESC LIMIT 6`,
    );
    const recentBookings = await portable(
      `SELECT b.ref, u.name, b.total_price AS amount, b.status, b.created_at AS at, 'booking' AS kind
       FROM ceremony_bookings b JOIN users u ON u.id = b.user_id
       ORDER BY b.created_at DESC LIMIT 6`,
    );
    const recent = [...recentOrders, ...recentBookings]
      .sort((a, b) => String(b.at).localeCompare(String(a.at)))
      .slice(0, 8);

    const orderStatusCounts = await portable(
      `SELECT status, count(*) AS count FROM orders GROUP BY status`,
    );
    const bookingStatusCounts = await portable(
      `SELECT status, count(*) AS count FROM ceremony_bookings GROUP BY status`,
    );

    return {
      totals: {
        revenue: num(orderAgg.revenue) + num(bookingAgg.revenue),
        orders: num(orderAgg.count),
        bookings: num(bookingAgg.count),
        pendingOrders: num(orderAgg.pending),
        pendingBookings: num(bookingAgg.pending),
        completedOrders: num(orderAgg.completed),
        completedBookings: num(bookingAgg.completed),
        customers: num(custAgg.total),
        activeCustomers: num(custAgg.active),
        collected: num(payAgg.collected),
        outstanding: num(payAgg.outstanding),
        refunded: num(payAgg.refunded),
        paidCount: num(payAgg.paid_count),
        pendingCount: num(payAgg.pending_count),
      },
      daily, monthly, yearly,
      topProducts: topProducts.map((p) => ({ name: str(p.name), qty: num(p.qty), revenue: num(p.revenue) })),
      topPackages: topPackages.map((p) => ({ name: str(p.name), qty: num(p.qty), revenue: num(p.revenue) })),
      growth: growth.map((g) => ({ label: str(g.m), value: num(g.v) })),
      recent: recent as unknown as {
        ref: string; name: string; amount: number; status: string; at: string; kind: "order" | "booking";
      }[],
      orderStatusCounts: orderStatusCounts.map((r) => ({ status: str(r.status), count: num(r.count) })),
      bookingStatusCounts: bookingStatusCounts.map((r) => ({ status: str(r.status), count: num(r.count) })),
    };
  });
}