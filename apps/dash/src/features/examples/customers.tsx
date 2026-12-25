import {
  createCrud,
  Facts,
  formatTime,
  NumberField,
  Panel,
  SelectField,
  StatusBadge,
  SwitchField,
  statusOptions,
  TextareaField,
  TextField,
  TimeAgo,
} from "@sphere/admin";
import { Building2 } from "lucide-react";
import { z } from "zod";
import {
  type CustomerPlan,
  createCustomer,
  customerPlan,
  deleteCustomer,
  getCustomer,
  listCustomers,
  updateCustomer,
} from "./customer-data";

/** A whole feature from one definition: the list, the page for a new record and the page of a record. */
export const customers = createCrud({
  key: "customers",
  title: "Customers",
  description: "An example of createCrud with pretend data.",
  name: "customer",
  icon: Building2,
  filters: {
    search: { type: "search", label: "Search customers" },
    plan: { type: "select", label: "Plan", options: statusOptions(customerPlan) },
    created: { type: "dates", label: "Created" },
  },
  api: {
    list: ({ filters: { search, plan, created }, ...page }) =>
      listCustomers({ ...page, search, plan, created_from: created.from, created_to: created.to }),
    get: (id) => getCustomer(Number(id)),
    create: createCustomer,
    update: ({ id }, values) => updateCustomer(id, values),
    remove: ({ id }) => deleteCustomer(id),
  },
  record: {
    header: "Customer",
    id: (customer) => customer.id,
    title: (customer) => customer.name,
    note: (customer) => customer.email,
    sortBy: "name",
  },
  columns: [
    {
      header: "Plan",
      cell: (customer) => <StatusBadge map={customerPlan} value={customer.plan} />,
    },
    {
      header: "Seats",
      sortBy: "seats",
      className: "text-right tabular-nums",
      cell: (customer) => customer.seats,
    },
    {
      header: "Created",
      sortBy: "createdAt",
      optional: true,
      className: "text-right text-muted-foreground",
      cell: (customer) => <TimeAgo seconds={customer.createdAt} />,
    },
  ],
  form: {
    schema: z.object({
      name: z.string().trim().min(1, "Enter a name"),
      email: z.email("Enter an email address"),
      plan: z.enum(Object.keys(customerPlan) as CustomerPlan[]),
      seats: z.number("Enter a number").int("Whole seats only").min(1, "At least 1"),
      contacts: z.array(
        z.object({ name: z.string().trim().min(1, "Enter a name"), phone: z.string() }),
      ),
      newsletter: z.boolean(),
      notes: z.string(),
    }),
    values: (customer) => ({
      name: customer?.name ?? "",
      email: customer?.email ?? "",
      plan: customer?.plan ?? "free",
      seats: customer?.seats ?? (null as number | null),
      contacts: customer?.contacts ?? [],
      newsletter: customer?.newsletter ?? false,
      notes: customer?.notes ?? "",
    }),
    sections: [
      {
        title: "Company",
        fields: {
          name: <TextField label="Name" />,
          email: <TextField label="Email" type="email" />,
          contacts: (form) => (
            <form.AppField name="contacts" mode="array">
              {(field) => (
                <field.RowsField
                  label="Contacts"
                  addLabel="Add a contact"
                  empty={{ name: "", phone: "" }}
                  wide
                >
                  {(index) => (
                    <>
                      <form.AppField name={`contacts[${index}].name`}>
                        {(cell) => <cell.TextField label="Name" />}
                      </form.AppField>
                      <form.AppField name={`contacts[${index}].phone`}>
                        {(cell) => <cell.TextField label="Phone" type="tel" />}
                      </form.AppField>
                    </>
                  )}
                </field.RowsField>
              )}
            </form.AppField>
          ),
        },
      },
      {
        title: "Contract",
        description: "Changes count from the next invoice.",
        fields: {
          plan: <SelectField label="Plan" options={statusOptions(customerPlan)} />,
          seats: <NumberField label="Seats" min={1} />,
          newsletter: <SwitchField label="Newsletter" description="News about the product" />,
          notes: <TextareaField label="Notes" wide />,
        },
      },
    ],
  },
  details: (customer) => (
    <Panel title="About this customer">
      <Facts
        items={[
          { label: "ID", value: customer.id },
          { label: "Created", value: formatTime(customer.createdAt) },
        ]}
      />
    </Panel>
  ),
  removeNote: "Their invoices stay.",
  bulkRemove: true,
  csv: {
    Name: (customer) => customer.name,
    Email: (customer) => customer.email,
    Plan: (customer) => customerPlan[customer.plan].label,
    Seats: (customer) => customer.seats,
  },
});
