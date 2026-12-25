import type { StatusMap, UploadedFile } from "@sphere/admin";

// A pretend server in memory, so that the examples work without a backend. A real feature calls
// unwrap(api.xxx()) in these places.

export const productStatus = {
  on_sale: { label: "On sale", tone: "success" },
  draft: { label: "Draft" },
  low_stock: { label: "Low stock", tone: "warning" },
  recalled: { label: "Recalled", tone: "destructive" },
} satisfies StatusMap;
export type ProductStatus = keyof typeof productStatus;

export interface Product {
  id: number;
  name: string;
  image: string;
  photos: string[];
  documents: UploadedFile[];
  status: ProductStatus;
  categoryId: number;
  price: number;
  stock: number;
  featured: boolean;
  audience: "everyone" | "members";
  channels: string[];
  tags: string[];
  supplierIds: number[];
  releasedAt: number | null;
  links: { label: string; url: string }[];
  description: string;
  /** JSON. */
  attributes: string;
  createdAt: number;
}

export interface Named {
  id: number;
  name: string;
}

const named = (names: string): Named[] =>
  names.split(", ").map((name, index) => ({ id: index + 1, name }));

const categories = named(
  "Audio, Bags, Bikes, Books, Cameras, Clothing, Coffee, Garden, Kitchen, Lamps, Office, Outdoor, Shoes, Tools, Toys, Watches",
);
const suppliers = named(
  "Aker, Birch & Co, Cobalt, Delta Trade, Ember, Fjord, Grove, Harbor, Iris, Juniper, Kite, Lumen",
);

const DAY = 86_400;
const statuses = Object.keys(productStatus) as ProductStatus[];
const adjectives = ["Quiet", "Bright", "Folding", "Heavy", "Little", "Northern", "Plain"];
const nouns = ["lantern", "backpack", "kettle", "notebook", "speaker", "jacket", "clock", "stool"];

/** A drawing in place of a photo. */
function draw(hue: number): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720"><rect width="960" height="720" fill="hsl(${hue} 35% 82%)"/><circle cx="480" cy="330" r="190" fill="hsl(${hue} 40% 58%)"/><rect y="560" width="960" height="160" fill="hsl(${hue} 30% 70%)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const now = Math.floor(Date.now() / 1000);
let products: Product[] = Array.from({ length: 137 }, (_, index) => ({
  id: index + 1,
  name: `${adjectives[index % adjectives.length]} ${nouns[index % nouns.length]}`,
  // Some have no picture, as in real data.
  image: index % 5 === 4 ? "" : draw((index * 47) % 360),
  photos: index % 5 === 4 ? [] : [0, 40, 80].map((turn) => draw((index * 47 + turn) % 360)),
  documents: [],
  // Mostly healthy, as real data would be.
  status: statuses[index % 9] ?? "on_sale",
  categoryId: (index % categories.length) + 1,
  price: 5 + ((index * 37) % 400) + 0.9,
  stock: (index * 53) % 240,
  featured: index % 6 === 0,
  audience: index % 4 === 0 ? "members" : "everyone",
  channels: index % 3 === 0 ? ["web", "app"] : ["web"],
  tags: index % 2 === 0 ? ["new"] : [],
  supplierIds: [(index % suppliers.length) + 1],
  releasedAt: now - index * DAY,
  links: [],
  description: "",
  attributes: '{"color":"oak","size":{"width":40,"height":62}}',
  createdAt: now - Math.floor(index * DAY * 0.7),
}));

const answer = async <T>(value: T): Promise<T> => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return structuredClone(value);
};

export interface ListProductsRequest {
  page: number;
  page_size: number;
  search?: string;
  status?: string;
  created_from?: number;
  created_to?: number;
  order_by?: string;
}

export function listProducts(request: ListProductsRequest) {
  const { page, page_size, search = "", status, created_from = 0, created_to, order_by } = request;
  const found = products.filter(
    (product) =>
      product.name.toLowerCase().includes(search.toLowerCase()) &&
      (!status || product.status === status) &&
      product.createdAt >= created_from &&
      product.createdAt <= (created_to ?? Number.POSITIVE_INFINITY),
  );
  const [field, direction] = (order_by || "id desc").split(" ");
  const key = field as "id" | "name" | "price" | "stock" | "createdAt";
  found.sort((a, b) => (a[key] < b[key] ? -1 : 1) * (direction === "desc" ? -1 : 1));
  const start = page * page_size;
  return answer({ rows: found.slice(start, start + page_size), total: found.length });
}

export async function getProduct(id: number): Promise<Product> {
  const product = products.find((candidate) => candidate.id === id);
  if (!product) throw new Error("There is no such product");
  return answer(product);
}

export function saveProduct(product: Omit<Product, "id" | "createdAt"> & { id?: number }) {
  const { id = Math.max(0, ...products.map((other) => other.id)) + 1 } = product;
  const createdAt =
    products.find((other) => other.id === id)?.createdAt ?? Math.floor(Date.now() / 1000);
  const saved: Product = { ...product, id, createdAt };
  products = [saved, ...products.filter((other) => other.id !== id)];
  return answer(saved);
}

export function updateProducts(ids: number[], change: Partial<Product>) {
  products = products.map((product) =>
    ids.includes(product.id) ? { ...product, ...change } : product,
  );
  return answer(null);
}

export async function deleteProduct(id: number) {
  await answer(null);
  if (id % 10 === 0) throw new Error("It is part of an open order");
  products = products.filter((product) => product.id !== id);
}

const search = (list: Named[], text: string) =>
  answer(list.filter(({ name }) => name.toLowerCase().includes(text.toLowerCase())).slice(0, 8));

export const searchCategories = (text: string) => search(categories, text);
export const searchSuppliers = (text: string) => search(suppliers, text);
export const categoryName = (id: number) => categories.find((one) => one.id === id)?.name ?? "—";
export const supplierName = (id: number) => suppliers.find((one) => one.id === id)?.name ?? "—";

/** Units sold in each month of this year and the last. */
export const productSales = (id: number) =>
  answer(
    Array.from({ length: 12 }, (_, month) => ({
      month,
      thisYear: 40 + ((id * 31 + month * 17) % 60) + month * 3,
      lastYear: 35 + ((id * 13 + month * 23) % 55),
    })),
  );

/** Stands in for uploadFile and shows the file from memory. */
export const upload = (file: File) => answer(URL.createObjectURL(file));
