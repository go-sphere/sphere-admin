import { useQuery } from "@tanstack/react-query";
import { getProduct } from "./products";

export function useProduct(id: number) {
  return useQuery({ queryKey: ["products", "detail", id], queryFn: () => getProduct(id) });
}
