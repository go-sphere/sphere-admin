import {
  BackLink,
  CodeBlock,
  CopyButton,
  Facts,
  FormDialog,
  formatDate,
  formatTime,
  PageHeader,
  PageTabs,
  Panel,
  QueryView,
  StatusBadge,
  useAdminForm,
} from "@sphere/admin";
import { Alert, AlertDescription, AlertTitle } from "@sphere/ui/alert";
import { Badge } from "@sphere/ui/badge";
import { Button } from "@sphere/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import { z } from "zod";
import { categoryName, type Product, productStatus, saveProduct, supplierName } from "./products";
import { useProduct } from "./useProduct";

/** One record: its state above, then tabs whose content has grown too long for one page. */
export function ProductPage() {
  const query = useProduct(Number(useParams().id));
  return (
    <>
      <BackLink to="/examples">Products</BackLink>
      <QueryView query={query}>
        {(product) => (
          <>
            <PageHeader title={product.name} description={categoryName(product.categoryId)}>
              {product.status !== "recalled" && <Recall product={product} />}
              <Button asChild>
                <Link to={`/examples/${product.id}/edit`}>
                  <Pencil />
                  Edit
                </Link>
              </Button>
            </PageHeader>
            {product.status === "recalled" && (
              <Alert variant="warning" className="mb-4">
                <TriangleAlert />
                <AlertTitle>This product is recalled</AlertTitle>
                <AlertDescription>{product.description || "No reason was given."}</AlertDescription>
              </Alert>
            )}
            <PageTabs
              tabs={[
                { value: "details", label: "Details", content: <Details product={product} /> },
                {
                  value: "data",
                  label: "Raw data",
                  content: (
                    <Panel title="JSON">
                      <CodeBlock text={JSON.stringify(product, null, 2)} />
                    </Panel>
                  ),
                },
              ]}
            />
          </>
        )}
      </QueryView>
    </>
  );
}

function Details({ product }: { product: Product }) {
  return (
    <Panel title="Product">
      <Facts
        items={[
          {
            label: "ID",
            value: (
              <span className="-my-1.5 flex items-center gap-1">
                {product.id}
                <CopyButton text={String(product.id)} label="Copy ID" />
              </span>
            ),
          },
          { label: "Status", value: <StatusBadge map={productStatus} value={product.status} /> },
          { label: "Suppliers", value: product.supplierIds.map(supplierName).join(", ") || "—" },
          {
            label: "Tags",
            value: product.tags.length
              ? product.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="mr-1">
                    {tag}
                  </Badge>
                ))
              : "—",
          },
          { label: "Released", value: formatDate(product.releasedAt) },
          { label: "Created", value: formatTime(product.createdAt) },
        ]}
      />
    </Panel>
  );
}

const recallSchema = z.object({
  reason: z.string().trim().min(10, "Say in at least 10 characters what is wrong"),
});

/** An action that needs one more answer than yes or no. */
function Recall({ product }: { product: Product }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const form = useAdminForm({
    defaultValues: { reason: "" },
    schema: recallSchema,
    onSave: async ({ reason }) => {
      await saveProduct({ ...product, status: "recalled", description: reason });
      await queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Product recalled");
    },
  });
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Recall
      </Button>
      <FormDialog
        form={form}
        title={`Recall ${product.name}?`}
        description="Customers see the reason."
        submitLabel="Recall"
        open={open}
        onOpenChange={setOpen}
      >
        <form.AppField name="reason">
          {(field) => <field.TextareaField label="Reason" />}
        </form.AppField>
      </FormDialog>
    </>
  );
}
