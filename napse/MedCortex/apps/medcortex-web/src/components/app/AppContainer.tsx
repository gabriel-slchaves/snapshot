import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type AppContainerProps = HTMLAttributes<HTMLElement> & {
  as?: "main" | "div" | "section";
  width?: "narrow" | "default" | "wide";
  spacing?: "none" | "compact" | "default";
};

export default function AppContainer({
  as: Component = "main",
  width = "default",
  spacing = "default",
  className,
  ...props
}: AppContainerProps) {
  return (
    <Component
      className={cn(
        "cc-app-container",
        width === "narrow" && "cc-app-container--narrow",
        width === "wide" && "cc-app-container--wide",
        spacing === "none" && "cc-app-container--spacing-none",
        spacing === "compact" && "cc-app-container--spacing-compact",
        className
      )}
      {...props}
    />
  );
}
