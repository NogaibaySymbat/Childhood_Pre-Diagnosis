import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

const TIPS = ["Daylight, no flash", "15–20 cm from the skin", "The whole area is in the frame", "No face in the picture"];

interface Props { url: string; onUse: (caption: string) => void; onCancel: () => void }

export function PhotoDialog({ url, onUse, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [caption, setCaption] = useState("");
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog ref={dialog} className="photo-dialog" aria-labelledby="photo-title" onCancel={(e) => { e.preventDefault(); onCancel(); }}>
      <img src={url} alt="The photo you chose" />
      <form onSubmit={(e) => { e.preventDefault(); onUse(caption.trim()); }}>
        <h2 id="photo-title">Is the photo clear?</h2>
        <ul>{TIPS.map((tip) => <li key={tip}><Icon name="check" size={20} />{tip}</li>)}</ul>
        <label className="label" htmlFor="caption">What should I know? (optional)</label>
        <div className="input"><input id="caption" value={caption} maxLength={300} onChange={(e) => setCaption(e.target.value)} /></div>
        <p className="small muted">The photo stays on this device.</p>
        <div className="pills">
          <button className="button primary">Use this photo</button>
          <button type="button" className="button outline" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </dialog>
  );
}
