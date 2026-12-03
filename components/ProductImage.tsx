import Image from "next/image";
import {
  ILLUSTRATION_BY_CATEGORY,
  isCategory,
  isPlaceholderImage,
  parsePlaceholderImage,
  type ShoeShape,
} from "@/lib/catalog";
import { StudioShoe } from "./StudioShoe";

/**
 * One image contract for the whole storefront:
 *  - `placeholder://<shape>/<side|top>` -> inline studio SVG, tinted per colorway
 *  - anything else                      -> regular next/image (real photos)
 *
 * Swapping the placeholder catalog for real photography therefore requires no
 * component changes: just replace the URLs stored in `colorways.imagesJson`.
 */

export type ProductImageProps = {
  src: string;
  alt: string;
  /** Colorway hex used to tint SVG illustrations (ignored for real photos). */
  hexCode?: string;
  /** Persian category, used as a fallback when the placeholder URL has no shape. */
  category?: string;
  angle?: "side" | "top";
  priority?: boolean;
  sizes?: string;
  className?: string;
  imageClassName?: string;
  bare?: boolean;
};

const DEFAULT_TINT = "#87986A";

function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function ProductImage({
  src,
  alt,
  hexCode,
  category,
  angle,
  priority = false,
  sizes,
  className,
  imageClassName,
  bare = false,
}: ProductImageProps) {
  const wrapperClassName = cx(
    "relative aspect-[4/3] w-full overflow-hidden rounded-tile",
    !bare && "bg-sage-50",
    className,
  );

  if (isPlaceholderImage(src)) {
    const parsed = parsePlaceholderImage(src);
    const fallbackShape: ShoeShape =
      category && isCategory(category) ? ILLUSTRATION_BY_CATEGORY[category] : "sneaker";
    const shape = parsed.shape ?? fallbackShape;
    const resolvedAngle = parsed.angle ?? angle ?? "side";

    return (
      <div className={wrapperClassName}>
        <StudioShoe
          shape={shape}
          angle={resolvedAngle}
          tint={hexCode ?? DEFAULT_TINT}
          label={alt}
          bare={bare}
        />
      </div>
    );
  }

  return (
    <div className={wrapperClassName}>
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes={sizes ?? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"}
        className={cx("object-cover", imageClassName)}
      />
    </div>
  );
}
