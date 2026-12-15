"use client";

import * as React from "react";
import Image, { type ImageProps } from "next/image";
import { Pizza } from "lucide-react";

import { normalizeImageSrc } from "@/lib/images";
import { cn } from "@/lib/utils";

type SafeImageProps = Omit<ImageProps, "src" | "onError"> & {
  src?: string | null;
  /** Optional custom fallback rendered when the URL is invalid or fails to load. */
  fallback?: React.ReactNode;
  /** Extra classes applied to the fallback container. */
  fallbackClassName?: string;
  onError?: ImageProps["onError"];
};

/**
 * Drop-in replacement for `next/image` that validates the source URL before
 * requesting it and renders a safe local fallback when the image is missing,
 * malformed or fails to load (so the optimizer's 404 never leaves a broken image).
 */
export function SafeImage({
  src,
  alt,
  fill,
  fallback,
  fallbackClassName,
  className,
  onError,
  unoptimized,
  ...props
}: SafeImageProps) {
  const normalizedSrc = normalizeImageSrc(src);
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);

  if (!normalizedSrc || failedSrc === normalizedSrc) {
    return (
      <div
        role="img"
        aria-label={typeof alt === "string" ? alt : undefined}
        className={cn(
          "flex items-center justify-center overflow-hidden bg-gradient-to-br from-primary/15 via-orange-500/10 to-amber-400/20 text-primary",
          fill ? "absolute inset-0" : "relative size-full",
          fallbackClassName
        )}
      >
        {fallback ?? <Pizza className="size-8" aria-hidden="true" />}
      </div>
    );
  }

  const needsUnoptimized =
    unoptimized || normalizedSrc.startsWith("blob:") || normalizedSrc.startsWith("data:");

  return (
    <Image
      {...props}
      src={normalizedSrc}
      alt={alt}
      fill={fill}
      unoptimized={needsUnoptimized}
      className={className}
      onError={(event) => {
        setFailedSrc(normalizedSrc);
        onError?.(event);
      }}
    />
  );
}

export default SafeImage;
