import { unwrap } from "@sphere/client";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api";

export function useKeyValue(id: number) {
  return useQuery({
    queryKey: ["key-values", "detail", id],
    queryFn: async () => (await unwrap(api.keyValueStoreDetailDetail(id))).key_value_store ?? {},
  });
}
