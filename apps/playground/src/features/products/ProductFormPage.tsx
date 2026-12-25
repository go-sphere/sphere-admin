import {
  BackLink,
  FieldGrid,
  FormCard,
  FormSection,
  jsonProblem,
  PageHeader,
  QueryView,
  statusOptions,
  useAdminForm,
} from "@sphere/admin";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { z } from "zod";
import {
  categoryName,
  type Named,
  type Product,
  type ProductStatus,
  productStatus,
  saveProduct,
  searchCategories,
  searchSuppliers,
  supplierName,
  upload,
} from "./products";
import { useProduct } from "./useProduct";

export function NewProductPage() {
  return (
    <>
      <BackLink to="/products">Products</BackLink>
      <PageHeader title="New product" />
      <ProductForm cancelTo="/products" />
    </>
  );
}

export function EditProductPage() {
  const id = Number(useParams().id);
  const query = useProduct(id);
  return (
    <>
      <BackLink to="/products">Products</BackLink>
      <QueryView query={query} fresh>
        {(product) => (
          <>
            <PageHeader title={`Edit ${product.name}`} />
            <ProductForm product={product} cancelTo={`/products/${id}`} />
          </>
        )}
      </QueryView>
    </>
  );
}

const schema = z.object({
  name: z.string().trim().min(1, "Enter a name"),
  image: z.string(),
  photos: z.array(z.string()),
  documents: z.array(z.object({ name: z.string(), url: z.string() })),
  status: z.enum(Object.keys(productStatus) as ProductStatus[]),
  categoryId: z.number("Choose a category"),
  price: z.number("Enter a price").positive("The price must be above 0"),
  stock: z.number("Enter the stock").int("Whole pieces only").min(0, "0 or more"),
  featured: z.boolean(),
  audience: z.enum(["everyone", "members"]),
  channels: z.array(z.string()).min(1, "Choose at least one channel"),
  tags: z.array(z.string()),
  supplierIds: z.array(z.number()),
  releasedAt: z.number().nullable(),
  links: z.array(
    z.object({ label: z.string().trim().min(1, "Enter a label"), url: z.url("Enter a full URL") }),
  ),
  description: z.string().max(500, "At most 500 characters"),
  attributes: z.string().superRefine((text, context) => {
    const problem = jsonProblem(text);
    if (problem) context.addIssue(problem);
  }),
});

const MB = 1024 ** 2;

const toOptions = (list: Named[]) => list.map(({ id, name }) => ({ value: id, label: name }));

/** A form with every kind of field. */
function ProductForm({ product, cancelTo }: { product?: Product; cancelTo: string }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const form = useAdminForm({
    defaultValues: {
      name: product?.name ?? "",
      image: product?.image ?? "",
      photos: product?.photos ?? [],
      documents: product?.documents ?? [],
      status: product?.status ?? "draft",
      categoryId: product?.categoryId ?? null,
      price: product?.price ?? null,
      stock: product?.stock ?? 0,
      featured: product?.featured ?? false,
      audience: product?.audience ?? "everyone",
      channels: product?.channels ?? ["web"],
      tags: product?.tags ?? [],
      supplierIds: product?.supplierIds ?? [],
      releasedAt: product?.releasedAt ?? null,
      links: product?.links ?? [],
      description: product?.description ?? "",
      attributes: product?.attributes ?? "{}",
    },
    schema,
    onSave: async (values) => {
      const { id } = await saveProduct({ ...values, id: product?.id });
      await navigate(`/products/${id}`, { replace: true });
      toast.success("Product saved");
      await queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });

  return (
    <FormCard form={form} cancelTo={cancelTo}>
      <FormSection title="Product" description="What customers see first.">
        <FieldGrid>
          <form.AppField name="name">{(field) => <field.TextField label="Name" />}</form.AppField>
          <form.AppField name="categoryId">
            {(field) => (
              <field.ComboboxField
                label="Category"
                source={{
                  optionsKey: ["categories"],
                  loadOptions: async (text) => toOptions(await searchCategories(text)),
                  chosen: product && [
                    { value: product.categoryId, label: categoryName(product.categoryId) },
                  ],
                }}
              />
            )}
          </form.AppField>
          <form.AppField name="image">
            {(field) => <field.ImageField label="Image" upload={upload} maxSize={5 * MB} />}
          </form.AppField>
          <form.AppField name="tags">
            {(field) => <field.TagsField label="Tags" description="Press Enter after each one." />}
          </form.AppField>
          <form.AppField name="photos">
            {(field) => (
              <field.ImagesField
                wide
                label="Photos"
                description="Up to 6. You can also drop or paste them here."
                upload={upload}
                max={6}
                maxSize={5 * MB}
              />
            )}
          </form.AppField>
          <form.AppField name="description">
            {(field) => <field.TextareaField label="Description" rows={4} wide />}
          </form.AppField>
        </FieldGrid>
      </FormSection>
      <FormSection title="Sale">
        <FieldGrid>
          <form.AppField name="price">
            {(field) => <field.NumberField label="Price" unit="USD" min={0} />}
          </form.AppField>
          <form.AppField name="stock">
            {(field) => <field.NumberField label="Stock" step={1} min={0} />}
          </form.AppField>
          <form.AppField name="status">
            {(field) => <field.SelectField label="Status" options={statusOptions(productStatus)} />}
          </form.AppField>
          <form.AppField name="releasedAt">
            {(field) => (
              <field.DateField label="Release" time description="Leave it empty for right away." />
            )}
          </form.AppField>
          <form.AppField name="audience">
            {(field) => (
              <field.RadioField
                wide
                label="Audience"
                options={[
                  { value: "everyone", label: "Everyone", description: "Also without an account." },
                  { value: "members", label: "Members", description: "Only when logged in." },
                ]}
              />
            )}
          </form.AppField>
          <form.AppField name="channels">
            {(field) => (
              <field.CheckboxesField
                wide
                label="Channels"
                options={[
                  { value: "web", label: "Website" },
                  { value: "app", label: "App" },
                ]}
              />
            )}
          </form.AppField>
          <form.AppField name="featured">
            {(field) => (
              <field.SwitchField wide label="Featured" description="Shows it on the home page." />
            )}
          </form.AppField>
        </FieldGrid>
      </FormSection>
      <FormSection title="Sources" description="For the purchasing team only.">
        <FieldGrid>
          <form.AppField name="supplierIds">
            {(field) => (
              <field.MultiComboboxField
                wide
                label="Suppliers"
                source={{
                  optionsKey: ["suppliers"],
                  loadOptions: async (text) => toOptions(await searchSuppliers(text)),
                  chosen: product?.supplierIds.map((id) => ({
                    value: id,
                    label: supplierName(id),
                  })),
                }}
              />
            )}
          </form.AppField>
          <form.AppField name="documents">
            {(field) => (
              <field.FilesField
                label="Documents"
                description="PDF files of up to 20 MB."
                upload={upload}
                accept={{ "application/pdf": [".pdf"] }}
                maxSize={20 * MB}
              />
            )}
          </form.AppField>
          <form.AppField name="attributes">
            {(field) => <field.JsonField label="Attributes" />}
          </form.AppField>
          <form.AppField name="links" mode="array">
            {(links) => (
              <links.RowsField
                wide
                label="Links"
                addLabel="Add link"
                empty={{ label: "", url: "" }}
              >
                {(index) => (
                  <>
                    <form.AppField name={`links[${index}].label`}>
                      {(field) => <field.TextField label="Label" />}
                    </form.AppField>
                    <form.AppField name={`links[${index}].url`}>
                      {(field) => <field.TextField label="URL" type="url" />}
                    </form.AppField>
                  </>
                )}
              </links.RowsField>
            )}
          </form.AppField>
        </FieldGrid>
      </FormSection>
    </FormCard>
  );
}
