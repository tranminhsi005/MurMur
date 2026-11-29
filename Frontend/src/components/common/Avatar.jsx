import { useState } from "react";

function Avatar({ src, name, size = "h-11 w-11", className = "" }) {
  const [loiAnh, setLoiAnh] = useState(false);

  const ten = name?.trim() || "MurMur";

  const vietTat = ten
    .split(/\s+/)
    .slice(-2)
    .map(function (tu) {
      return tu.charAt(0).toUpperCase();
    })
    .join("");

  if (src && !loiAnh) {
    return (
      <img
        src={src}
        alt={ten}
        onError={function () {
          setLoiAnh(true);
        }}
        className={`${size} shrink-0 rounded-full border border-neutral-200 object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-neutral-950 font-bold text-white ${className}`}
    >
      {vietTat}
    </div>
  );
}

export default Avatar;
