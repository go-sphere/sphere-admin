import { Tabs, TabsContent, TabsList, TabsTrigger } from "@sphere/ui/tabs";
import type { ReactNode } from "react";
import { useSearchParams } from "react-router";

export interface PageTab {
  value: string;
  label: string;
  content: ReactNode;
}

/** Divides a record's page. The open tab is in the URL; the first one is open without it. */
export function PageTabs({ tabs }: { tabs: readonly PageTab[] }) {
  const [params, setParams] = useSearchParams();
  const wanted = params.get("tab");
  const current = tabs.find((tab) => tab.value === wanted) ?? tabs[0];
  return (
    <Tabs
      value={current?.value}
      onValueChange={(tab) => setParams({ tab }, { replace: true })}
      className="gap-4"
    >
      <TabsList variant="line" className="w-full justify-start overflow-x-auto border-b">
        {tabs.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value} className="flex-none">
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent key={tab.value} value={tab.value}>
          {tab.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
