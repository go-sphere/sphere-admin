import type { StatusMap } from "@sphere/admin";

// A pretend server in memory, like products.ts. A real feature calls unwrap(api.xxx()) instead.

export const customerPlan = {
  business: { label: "Business", tone: "success" },
  team: { label: "Team" },
  free: { label: "Free" },
  overdue: { label: "Payment overdue", tone: "warning" },
} satisfies StatusMap;
export type CustomerPlan = keyof typeof customerPlan;

export interface Customer {
  id: number;
  name: string;
  email: string;
  plan: CustomerPlan;
  seats: number;
  contacts: { name: string; phone: string }[];
  newsletter: boolean;
  notes: string;
  createdAt: number;
}

const DAY = 86_400;
const names =
  "Alder & Finch, Bright Harbor, Copperline, Dovetail Studio, Eastgate Foods, Fernway, Goldcrest, Hollow Oak, Inkwell Press, Juniper Labs, Kestrel, Lantern Works, Millbrook, Northwind".split(
    ", ",
  );
const plans = Object.keys(customerPlan) as CustomerPlan[];
const now = Math.floor(Date.now() / 1000);

let customers: Customer[] = Array.from({ length: 42 }, (_, index) => {
  const name = `${names[index % names.length]}${index < names.length ? "" : ` ${1 + Math.floor(index / names.length)}`}`;
  return {
    id: index + 1,
    name,
    email: `office@${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.example`,
    plan: plans[index % 7] ?? "team",
    seats: 1 + ((index * 17) % 90),
    contacts: [],
    newsletter: index % 3 === 0,
    notes: "",
    createdAt: now - (41 - index) * 9 * DAY,
  };
});

const answer = async <T>(value: T): Promise<T> => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return structuredClone(value);
};

export function listCustomers(request: {
  page: number;
  page_size: number;
  order_by?: string;
  search?: string;
  plan?: string;
  created_from?: number;
  created_to?: number;
}) {
  const { page, page_size, order_by = "id desc", search = "", plan } = request;
  const { created_from = 0, created_to = Number.POSITIVE_INFINITY } = request;
  const text = search.toLowerCase();
  const [field, direction] = order_by.split(" ");
  const key = field as "id" | "name" | "seats" | "createdAt";
  const found = customers
    .filter(
      (one) =>
        (one.name.toLowerCase().includes(text) || one.email.includes(text)) &&
        (!plan || one.plan === plan) &&
        one.createdAt >= created_from &&
        one.createdAt <= created_to,
    )
    .sort((a, b) => (a[key] < b[key] ? -1 : 1) * (direction === "desc" ? -1 : 1));
  const start = page * page_size;
  return answer({ rows: found.slice(start, start + page_size), total: found.length });
}

export async function getCustomer(id: number): Promise<Customer> {
  const customer = customers.find((one) => one.id === id);
  if (!customer) throw new Error("There is no such customer");
  return answer(customer);
}

type Fields = Omit<Customer, "id" | "createdAt">;

export function createCustomer(fields: Fields) {
  const id = Math.max(0, ...customers.map((one) => one.id)) + 1;
  customers = [{ ...fields, id, createdAt: Math.floor(Date.now() / 1000) }, ...customers];
  return answer({ id });
}

export function updateCustomer(id: number, change: Partial<Fields>) {
  customers = customers.map((one) => (one.id === id ? { ...one, ...change } : one));
  return answer(null);
}

export function deleteCustomer(id: number) {
  customers = customers.filter((one) => one.id !== id);
  return answer(null);
}
