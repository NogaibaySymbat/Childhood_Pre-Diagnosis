import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCatalog } from "../api";
import { measurePhoto, type PhotoQuality } from "../photo";
import { useLoad } from "../useLoad";
import { ProgressSteps, useProgress } from "./Progress";
import { Choice, ErrorNote } from "./ui";

export interface SkinRequest {
  fades: string; where: string; color: string; surface: string; edges: string; itch: string; child_name: string;
}

interface Props {
  url: string;
  childName: string;
  onSubmit: (request: SkinRequest) => Promise<void>;
  onRetake: () => void;
}

export function SkinCheck({ url, childName, onSubmit, onRetake }: Props) {
  const navigate = useNavigate();
  const { data: catalog, error: catalogError, reload } = useLoad(getCatalog);
  const [quality, setQuality] = useState<PhotoQuality>();
  const [photoError, setPhotoError] = useState("");
  const [measured, setMeasured] = useState(false);
  const [fades, setFades] = useState("");
  const [features, setFeatures] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    measurePhoto(url).then(
      (value) => active && setQuality(value),
      () => active && setPhotoError("This photo cannot be opened. Choose another one."),
    );
    return () => { active = false; };
  }, [url]);

  const steps = ["Photo opened", quality?.light ?? "Checking the light", quality?.sharpness ?? "Checking the sharpness"];
  const done = useProgress(steps.length, Boolean(quality) && !measured, () => setMeasured(true));

  function answerFades(value: string) {
    if (value === "no") navigate("/emergency");
    else setFades(value);
  }

  async function submit() {
    if (catalog!.skin_features.some((f) => !features[f.id])) {
      setError("Choose one answer in each row.");
      return;
    }
    setBusy(true);
    setError("");
    await onSubmit({ ...(features as Omit<SkinRequest, "fades" | "child_name">), fades, child_name: childName });
    setBusy(false);
  }

  return (
    <>
      <section className="bubble photo-check">
        <img src={url} alt="The photo being checked" />
        <div>
          <h3>Checking the photo</h3>
          <ProgressSteps steps={steps} done={measured ? steps.length : done} />
          <div className="bar"><span style={{ width: `${((measured ? steps.length : done) / steps.length) * 100}%` }} /></div>
          <ErrorNote text={photoError} />
          {(photoError || (measured && !quality?.good)) && (
            <p>A clearer photo makes the patch easier to describe.{" "}
              <button className="link-button" onClick={onRetake}>Choose another photo</button></p>
          )}
        </div>
      </section>
      {measured && !fades && (
        <section className="bubble">
          <p className="safety">One safety check first</p>
          <h3>Press the side of a clear glass on the patch. Does it fade?</h3>
          <p className="muted">A rash that does not fade can be an emergency, so I ask before showing any result.</p>
          <div className="pills">
            <button className="button outline" onClick={() => answerFades("yes")}>Yes, it fades</button>
            <button className="button outline" onClick={() => answerFades("no")}>No, it stays</button>
            <button className="button outline" onClick={() => answerFades("unsure")}>I’m not sure</button>
          </div>
        </section>
      )}
      {fades && (
        <section className="bubble stack">
          <div>
            <h3>What do you see?</h3>
            <p className="muted">I cannot diagnose from the photo itself. Your description gives the result.</p>
          </div>
          <ErrorNote text={catalogError} retry={reload} />
          {catalog?.skin_features.map((f) => (
            <Choice key={f.id} name={f.id} legend={f.label} value={features[f.id]}
              options={f.options.map(([value, label]) => ({ value, label }))}
              onChange={(value) => setFeatures((current) => ({ ...current, [f.id]: value }))} />
          ))}
          <div><button className="button primary" onClick={submit} disabled={busy || !catalog}>Show the result</button></div>
          <ErrorNote text={error} />
        </section>
      )}
    </>
  );
}
