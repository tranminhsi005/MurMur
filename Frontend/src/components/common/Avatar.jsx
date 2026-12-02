import { useState } from "react";

function Avatar({ src, name, size = "h-11 w-11", className = "" }) {
  const [failedSrc, setFailedSrc] = useState(null);

  const ten = name?.trim() || "MurMur";

  const vietTat = ten
    .split(/\s+/)
    .slice(-2)
    .map(function (tu) {
      return tu.charAt(0).toUpperCase();
    })
    .join("");

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt={ten}
        onError={function () {
          setFailedSrc(src);
        }}
        className={`${size} shrink-0 rounded-full border border-border-subtle bg-surface-subtle object-cover ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={ten}
      className={`${size} flex shrink-0 select-none items-center justify-center rounded-full bg-accent-solid font-bold text-on-accent ring-1 ring-border-subtle ${className}`}
    >
      {vietTat}
    </div>
  );
}

export default Avatar;
