"use client";

import { useState } from "react";
import type { Player } from "@/lib/types";
import { cn } from "@/lib/format";
import { PlayerSilhouette } from "@/components/PlayerSilhouette";

const INITIAL_COUNT = 12; // 3 rows of 4 on xl screens

interface SquadGridProps {
  players: Player[];
  variant?: "player" | "staff";
}

export function SquadGrid({ players, variant = "player" }: SquadGridProps) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? players : players.slice(0, INITIAL_COUNT);
  const isStaff = variant === "staff";

  return (
    <>
      <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 xl:grid-cols-4">
        {visible.map((player) => (
          <li
            key={player.id}
            className="group flex flex-col overflow-hidden border-2 border-navy/10 bg-white transition-colors hover:border-navy"
          >
            <div className={cn("relative aspect-[4/4.4] overflow-hidden", isStaff ? "bg-navy" : "bg-royal")}>
              <div className="absolute inset-x-0 bottom-0 top-4 mx-auto w-[88%] transition-transform duration-700 ease-out group-hover:scale-[1.06]">
                <PlayerSilhouette
                  jersey={isStaff ? "yellow" : "blue"}
                  imageUrl={(player as { image_url?: string | null }).image_url}
                  alt={player.name}
                />
              </div>
            </div>
            <div className="p-4">
              <p className="font-condensed text-[0.7rem] font-bold uppercase tracking-[0.16em] text-royal">
                {player.role}
                {player.position ? ` · ${player.position}` : ""}
              </p>
              <h3 className="display mt-1 text-xl leading-none text-navy sm:text-2xl">
                {player.name}
              </h3>
            </div>
          </li>
        ))}
      </ul>

      {players.length > INITIAL_COUNT && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            aria-expanded={showAll}
            className="btn btn-navy cursor-pointer"
          >
            {showAll ? "Show less" : `Show more (${players.length - INITIAL_COUNT} more)`}
          </button>
        </div>
      )}
    </>
  );
}
