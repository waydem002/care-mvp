"use client";

import { useEffect, useState } from "react";

// Time field you can simply type into: 730, 7.30, 7:30 or 0730 all become 07:30.
export function parseTime(raw: string): string | null {
  const t = raw.trim().replace(/[.,;]/g, ":");
  if (!t) return "";
  let h: number, m: number;
  if (t.includes(":")) {
    const [a, b] = t.split(":");
    h = Number(a);
    m = b === "" || b === undefined ? 0 : Number(b);
  } else {
    const d = t.replace(/\D/g, "");
    if (d.length <= 2) {
      h = Number(d);
      m = 0;
    } else {
      h = Number(d.slice(0, d.length - 2));
      m = Number(d.slice(-2));
    }
  }
  if (!Number.isFinite(h) || !Number.isFinite(m) || h > 23 || m > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export default function TimeInput({
  value,
  onChange,
  className,
  placeholder = "hh:mm",
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  const [text, setText] = useState(value);
  const [invalid, setInvalid] = useState(false);
  useEffect(() => setText(value), [value]);

  function commit() {
    const parsed = parseTime(text);
    if (parsed === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setText(parsed);
    if (parsed !== value) onChange(parsed);
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder={placeholder}
      disabled={disabled}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commit();
        }
      }}
      className={`${className ?? ""} ${invalid ? "border-red-500" : ""}`}
    />
  );
}
