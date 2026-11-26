import { useEffect, useRef, useState } from "react";

const DELAY_MS = 300;

type TitleSearchProps = {
  value: string;
  onCommit: (value: string) => void;
};

/**
 * Champ de recherche « debounced » : la saisie vit dans un state local,
 * et n'est écrite dans l'URL (donc envoyée au serveur) qu'après 300 ms sans frappe.
 */
export function TitleSearch({ value, onCommit }: TitleSearchProps) {
  const [text, setText] = useState(value);
  const [lastValue, setLastValue] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // L'URL a changé sans nous (bouton Précédent, lien) : le champ suit.
  // Ajustement pendant le rendu, plutôt qu'un effet qui ferait un rendu de plus.
  if (value !== lastValue) {
    setLastValue(value);
    setText(value);
  }

  // Si la page est quittée avant les 300 ms, la saisie en attente est abandonnée.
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
