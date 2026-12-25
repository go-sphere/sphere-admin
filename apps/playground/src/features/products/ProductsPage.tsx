import {
  type Column,
  ConfirmButton,
  type CsvColumns,
  DataTable,
  DateRangeFilter,
  downloadCsv,
  EmptyState,
  IconButton,
  loadAllPages,
  localeTag,
  PageHeader,
  parseDateRange,
  RowActions,
  RowLink,
  runAll,
  SaveSwitch,
  SearchFilter,
  SelectFilter,
  StatusBadge,
  statusOptions,
  Thumbnail,
  TimeAgo,
  useFilters,
  usePagedList,
  useSort,
} from "@sphere/admin";
import { Button } from "@sphere/ui/button";
import { Spinner } from "@sphere/ui/spinner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Download, Package, Pencil, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router";
import {
  categoryName,
  deleteProduct,
  listProducts,
  type Product,
  productStatus,
  updateProducts,
} from "./products";

const money = new Intl.NumberFormat(localeTag(), { style: "currency", currency: "USD" });

const csvColumns: CsvColumns<Product> = {
  ID: (product) => product.id,
  Name: (product) => product.name,
  Status: (product) => productStatus[product.status].label,
  Price: (product) => product.price,
  Stock: (product) => product.stock,
};

/** A list with everything DataTable can do. */
export function ProductsPage() {
  const queryClient = useQueryClient();
  const filters = useFilters(["search", "status", "created"]);
  const sort = useSort();
  const { search, status, created } = filters.values;
  const range = parseDateRange(created);
  const request = {
    search,
    status,
    created_from: range.from,
    created_to: range.to,
    order_by: sort.orderBy,
  };
  const list = usePagedList(
    ["products", request],
    (page) => listProducts({ ...page, ...request }),
    {
      autoRefresh: true,
    },
  );

  const reload = () => queryClient.invalidateQueries({ queryKey: ["products"] });
  async function update(products: Product[], change: Partial<Product>) {
    await updateProducts(
      products.map(({ id }) => id),
      change,
    );
    await reload();
  }
  async function remove(products: Product[]) {
    await runAll(products, ({ id }) => deleteProduct(id)).finally(reload);
  }

  const exportAll = useMutation({
    mutationFn: async () => {
      const all = await loadAllPages((page) => listProducts({ ...page, ...request }));
      downloadCsv("products.csv", all, csvColumns);
    },
  });

  const columns: Column<Product>[] = [
    {
      header: "Product",
      sortBy: "name",
      cell: (product) => (
        <div className="flex items-center gap-3">
          <Thumbnail src={product.image} alt={product.name} className="size-10" />
          <div>
            <RowLink to={`/products/${product.id}`}>{product.name}</RowLink>
            <div className="text-muted-foreground text-xs">{categoryName(product.categoryId)}</div>
          </div>
        </div>
      ),
    },
    {
      header: "Status",
      cell: (product) => <StatusBadge map={productStatus} value={product.status} />,
    },
    {
      header: "Featured",
      optional: true,
      cell: (product) => (
        <SaveSwitch
          label={`Feature ${product.name}`}
          checked={product.featured}
          onSave={(featured) => update([product], { featured })}
        />
      ),
    },
    {
      header: "Price",
      sortBy: "price",
      className: "text-right tabular-nums",
      cell: (product) => money.format(product.price),
    },
    {
      header: "Stock",
      sortBy: "stock",
      optional: true,
      className: "text-right tabular-nums",
      cell: (product) => product.stock,
    },
    {
      header: "Audience",
      optional: "hidden",
      className: "text-muted-foreground",
      cell: (product) => (product.audience === "members" ? "Members" : "Everyone"),
    },
    {
      header: "Created",
      sortBy: "createdAt",
      optional: true,
      className: "text-muted-foreground",
      cell: (product) => <TimeAgo seconds={product.createdAt} />,
    },
    {
      header: "Actions",
      className: "text-right text-muted-foreground",
      cell: (product) => (
        <>
          <IconButton
            icon={Pencil}
            label={`Edit ${product.name}`}
            to={`/products/${product.id}/edit`}
          />
          <RowActions
            label={product.name}
            actions={[
              product.status !== "draft" && {
                label: "Back to draft",
                run: () => update([product], { status: "draft" }),
              },
              {
                label: "Delete",
                icon: Trash2,
                destructive: true,
                confirm: {
                  title: `Delete ${product.name}?`,
                  description: "The product cannot be restored.",
                },
                run: () => remove([product]),
              },
            ]}
          />
        </>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Products" description="An example list with pretend data.">
        <Button variant="outline" disabled={exportAll.isPending} onClick={() => exportAll.mutate()}>
          {exportAll.isPending ? <Spinner /> : <Download />}
          Export
        </Button>
        <Button asChild>
          <Link to="/products/new">
            <Plus />
            New product
          </Link>
        </Button>
      </PageHeader>
      <DataTable
        {...list}
        columns={columns}
        rowKey={(product) => product.id}
        filters={filters}
        toolbar={
          <>
            <SearchFilter filters={filters} name="search" label="Search products" />
            <SelectFilter
              filters={filters}
              name="status"
              label="Status"
              options={statusOptions(productStatus)}
            />
            <DateRangeFilter filters={filters} name="created" label="Created" />
          </>
        }
        sort={sort}
        bulkActions={(products) => (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => downloadCsv("products.csv", products, csvColumns)}
            >
              <Download />
              Export
            </Button>
            <ConfirmButton
              variant="ghost"
              size="sm"
              title={`Delete ${products.length} products?`}
              description="They cannot be restored."
              onConfirm={() => remove(products)}
            >
              <Trash2 />
              Delete
            </ConfirmButton>
          </>
        )}
        empty={<EmptyState icon={Package} title="No products yet" />}
      />
    </>
  );
}
