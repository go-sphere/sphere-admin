import { unwrap } from "@sphere/client";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api";

export function useAdmin(id: number) {
  return useQuery({
    queryKey: ["admins", "detail", id],
    queryFn: async () => (await unwrap(api.adminDetailDetail(id))).admin ?? {},
  });
}
