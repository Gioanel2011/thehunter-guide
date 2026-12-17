import { useState } from "react";
import { PawPrint } from "lucide-react";
import type { Animal } from "../types";
import { ANIMAL_IMAGES } from "../data/media";
import { GREAT_ONE_IMAGES } from "../data/greatOneMedia";
import { classTone, cn } from "../lib/helpers";

/**
 * Tierbild aus dem lokalen Wiki-Paket. Fehlt ein Bild, wird eine
 * farbige Kachel mit Pfoten-Symbol im Klassen-Farbton angezeigt.
 */
export function AnimalPhoto({
  animal,
  className,
  imgClassName,
  iconSize = "sm",
}: {
  animal: Animal;
  className?: string;
  imgClassName?: string;
  iconSize?: "sm" | "lg";
}) {
  const [failed, setFailed] = useState(false);
  // Great Ones bekommen ihr eigenes Fabled-Bild; fehlt es, greift das normale Tierfoto.
  const src = (animal.greatOne && GREAT_ONE_IMAGES[animal.id]) || ANIMAL_IMAGES[animal.id];
  const tone = classTone(animal.ammoClass);

  if (!src || failed) {
    return (
      <div
        className={cn("grid place-items-center overflow-hidden", className)}
        style={{
          background: `radial-gradient(circle at 32% 24%, ${tone.bg}, #0b1411 72%)`,
        }}
        aria-hidden
      >
        <PawPrint
          size={iconSize === "lg" ? 44 : 17}
          strokeWidth={1.5}
          style={{ color: tone.color }}
          className="opacity-50"
        />
      </div>
    );
  }

  return (
    <img
      src={`${import.meta.env.BASE_URL}${src}`}
      alt={animal.nameDe}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn("object-cover", className, imgClassName)}
    />
  );
}
