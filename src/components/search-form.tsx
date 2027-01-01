"use client";

import { Search } from "lucide-react";

import { Label } from "@/components/ui/label";
import { SidebarGroup, SidebarGroupContent, SidebarInput } from "@/components/ui/sidebar";

interface SearchFormProps extends React.ComponentProps<"form"> {
  query: string;
  onQueryChange: (value: string) => void;
}

export function SearchForm({ query, onQueryChange, ...props }: SearchFormProps) {
  return (
    <form onSubmit={(e) => e.preventDefault()} {...props}>
      <SidebarGroup className="py-0 group-data-[collapsible=icon]:hidden">
        <SidebarGroupContent className="relative">
          <Label htmlFor="sidebar-search" className="sr-only">
            Search navigation
          </Label>
          <Search className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 opacity-50 select-none" />
          <SidebarInput
            id="sidebar-search"
            placeholder="Search workspace..."
            className="pl-8"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
          />
        </SidebarGroupContent>
      </SidebarGroup>
    </form>
  );
}
