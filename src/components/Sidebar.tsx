import { forwardRef } from "react";
import { LayoutSidebar, type LayoutSidebarProps, type ColorBy } from "@/components/LayoutSidebar";

export type { ColorBy };
export type SidebarProps = LayoutSidebarProps;

export const Sidebar = forwardRef<HTMLInputElement, SidebarProps>(function Sidebar(props, ref) {
  return <LayoutSidebar ref={ref} {...props} />;
});
