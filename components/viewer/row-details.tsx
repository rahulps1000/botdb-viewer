import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import type { Column, Row } from "@/lib/api";
import { CellValue } from "./cell-value";

type Props = {
  description: string;
  columns: Column[];
  row?: Row;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Puts keyboard focus back on the row. The side panel has no trigger button to return to by itself. */
  onClosed: () => void;
};

export function RowDetails({ description, columns, row, onClosed, ...dialog }: Props) {
  const isMobile = useIsMobile();
  const title = "Row details";
  const fields = row && (
    <dl
      // Lets the keyboard scroll a long row.
      tabIndex={0}
      className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
    >
      {columns.map(({ name, type }) => (
        <div key={name} className="border-t py-3 first:border-t-0">
          <dt className="text-muted-foreground">
            {name} {type && <span className="text-xs">{type.toLowerCase()}</span>}
          </dt>
          <dd className="mt-1 text-base wrap-anywhere whitespace-pre-wrap">
            <CellValue value={row[name]} />
          </dd>
        </div>
      ))}
    </dl>
  );

  if (isMobile) {
    return (
      <Drawer {...dialog}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription>{description}</DrawerDescription>
          </DrawerHeader>
          {fields}
          <DrawerClose asChild>
            <Button variant="ghost" size="icon" aria-label="Close" className="absolute top-3 right-3">
              <XIcon />
            </Button>
          </DrawerClose>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Sheet {...dialog}>
      <SheetContent className="gap-0" onCloseAutoFocus={onClosed}>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        {fields}
      </SheetContent>
    </Sheet>
  );
}
