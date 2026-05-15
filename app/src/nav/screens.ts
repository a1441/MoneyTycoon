import shopIcon from "@/assets/shop.png";
import inventoryIcon from "@/assets/inventory.png";
import factoryIcon from "@/assets/factory.png";
import wrenchIcon from "@/assets/wrench.png";
import todoIcon from "@/assets/todo.png";

export type ScreenId =
  | "factory"
  | "shop"
  | "inventory"
  | "upgrades"
  | "missions";

export interface ScreenDef {
  id: ScreenId;
  label: string;
  path: string;
  /** Imported PNG asset URL for the nav icon. */
  icon: string;
  /** Rendered as the raised, emphasized center tab + default route. */
  center?: boolean;
}

/**
 * Single source of truth for navigation. Ordered left-to-right as they
 * appear in the bottom bar. Factory is the emphasized center tab and the
 * default route. (Screen IDs follow the AI_Engine Vertical 01 naming; the
 * full INavigationService/IScreenRegistry contract is out of scope here.)
 */
export const SCREENS: ScreenDef[] = [
  { id: "shop", label: "Shop", path: "/shop", icon: shopIcon },
  {
    id: "inventory",
    label: "Inventory",
    path: "/inventory",
    icon: inventoryIcon,
  },
  {
    id: "factory",
    label: "Factory",
    path: "/factory",
    icon: factoryIcon,
    center: true,
  },
  { id: "upgrades", label: "Upgrades", path: "/upgrades", icon: wrenchIcon },
  { id: "missions", label: "Missions", path: "/missions", icon: todoIcon },
];

export const DEFAULT_SCREEN: ScreenDef =
  SCREENS.find((s) => s.center) ?? SCREENS[0];
