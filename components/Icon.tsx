import type { SVGProps } from "react";

type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & { name: string };

export default function Icon({ name, className = "", ...props }: IconProps) {
  const variant = className.split(/\s+/).includes("icon-fill") ? "-fill" : "";

  return (
    <svg {...props} className={`material-icon ${className}`} aria-hidden="true" focusable="false">
      <use href={`/icons/material-symbols.svg#${name}${variant}`} />
    </svg>
  );
}
