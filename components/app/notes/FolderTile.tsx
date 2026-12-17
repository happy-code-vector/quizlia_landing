"use client";

import Link from "next/link";
import { Icon } from "@/components/app/Icon";

interface FolderTileProps {
  href: string;
  name: string;
  count: number;
  icon?: string;          // emoji for user folders
  materialIcon?: string;  // Material Symbols name for the special tiles
}

export function FolderTile({ href, name, count, icon, materialIcon }: FolderTileProps) {
  return (
    <Link
      href={href}
      className="ds-card ds-card-link group flex flex-col items-center gap-3 p-5 text-label"
    >
      <div className="flex size-14 items-center justify-center rounded-2xl bg-rust-wash text-rust transition-transform duration-150 group-hover:scale-105">
        {materialIcon ? (
          <Icon name={materialIcon} className="text-3xl text-rust" />
        ) : (
          <span className="text-3xl">{icon}</span>
        )}
      </div>
      <div className="w-full min-w-0 text-center">
        <p className="truncate text-subheadline font-semibold text-label">{name}</p>
        <p className="tabular text-footnote text-supporting">
          {count} note{count !== 1 ? "s" : ""}
        </p>
      </div>
    </Link>
  );
}
