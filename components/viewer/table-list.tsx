import { Table2Icon } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import type { TablesResult } from "@/lib/api";

type Props = { database: TablesResult; selected?: string; onSelect: (table: string) => void };

export function TableList({ database: { tables, source }, selected, onSelect }: Props) {
  const { setOpenMobile } = useSidebar();
  return (
    // The generated sidebar covers the whole window. Here it stays between the header and footer.
    <Sidebar className="absolute h-full">
      <nav aria-label="Tables" className="flex h-full min-h-0 flex-col">
        <SidebarHeader className="px-4 pt-4 pb-0 max-md:min-h-14">
          <h2 className="text-sm font-medium">
            Tables <span className="font-normal text-muted-foreground">({tables.length})</span>
          </h2>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              {tables.map((table) => (
                <SidebarMenuItem key={table}>
                  <SidebarMenuButton
                    isActive={table === selected}
                    aria-current={table === selected || undefined}
                    title={table}
                    onClick={() => {
                      onSelect(table);
                      setOpenMobile(false);
                    }}
                  >
                    <Table2Icon className={table === selected ? undefined : "text-highlight"} />
                    <span>{table}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
            {source === "schema" && (
              <p className="p-2 text-sm text-muted-foreground">
                This list comes from your bot&apos;s deployed schema, so tables created another way are missing.
              </p>
            )}
          </SidebarGroup>
        </SidebarContent>
      </nav>
    </Sidebar>
  );
}
