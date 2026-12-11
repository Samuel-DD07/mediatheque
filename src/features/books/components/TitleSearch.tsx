import { useEffect, useRef, useState } from "react";

const DELAY_MS = 300;

type TitleSearchProps = {
  value: string;
  onCommit: (value: string) => void;
};

export function TitleSearch({ value, onCommit }: TitleSearchProps) {
  const [text, setText] = useState(value);
  const [lastValue, setLastValue] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  if (value !== lastValue) {
    setLastValue(value);
    setText(value);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <input
      type="search"
      className="rounded border px-2 py-1"
      value={text}
      onChange={(event) => {
        const next = event.target.value;
        setText(next);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => onCommit(next), DELAY_MS);
      }}
    />
  );
}
