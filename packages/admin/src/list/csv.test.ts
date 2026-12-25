import { expect, test } from "vitest";
import { toCsv } from "./csv";

test("quotes what would break a line and leaves the rest alone", () => {
  const rows = [
    { name: 'A "big", one', price: 1.5 },
    { name: "two\nlines", price: undefined },
  ];
  expect(toCsv(rows, { Name: (row) => row.name, Price: (row) => row.price })).toBe(
    'Name,Price\r\n"A ""big"", one",1.5\r\n"two\nlines",',
  );
});

test("disarms formulas in text but keeps negative numbers", () => {
  const csv = toCsv(["=1+1", "@cmd"], { Text: (row) => row, Number: () => -5 });
  expect(csv).toBe("Text,Number\r\n'=1+1,-5\r\n'@cmd,-5");
});
