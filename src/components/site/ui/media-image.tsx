import Image, { type ImageProps } from "next/image";

/**
 * Inline previews and files stored by the system (/api/site-files/..., which redirect to
 * short-lived signed links) are shown with a plain <img> so they skip the image optimiser.
 */
function isInlineSrc(src: ImageProps["src"]): src is string {
  return typeof src === "string" && (src.startsWith("blob:") || src.startsWith("data:") || src.startsWith("/api/"));
}

export function MediaImage({ src, alt, className, ...props }: ImageProps) {
  if (isInlineSrc(src)) {
    const fill = props.fill === true;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        className={className}
        loading={props.priority ? "eager" : "lazy"}
        decoding="async"
        style={
          fill
            ? { position: "absolute", inset: 0, width: "100%", height: "100%", ...props.style }
            : props.style
        }
      />
    );
  }

  return <Image src={src} alt={alt} className={className} {...props} />;
}
