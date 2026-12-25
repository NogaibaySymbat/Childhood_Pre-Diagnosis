import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorText, type Condition, type Level } from "../api";
import { useCheck } from "../CheckContext";
import { Icon } from "../components/icons";
import { PhotoDialog } from "../components/PhotoDialog";
import { SkinCheck, type SkinRequest } from "../components/SkinCheck";
import { ErrorNote, MatchRow } from "../components/ui";
import { useFamily } from "../FamilyContext";
import { photoError } from "../photo";
import { useLoad } from "../useLoad";

interface Chat { id: number; title: string; updated_at: string }
interface Reply { action: "emergency" | "check" | "photo" | "doctor" | "help"; text: string; symptoms?: string[] }
interface SkinResult {
  level: Level; title: string; conditions: Condition[]; home_advice: string[]; see_doctor_if: string[];
  request: SkinRequest;
}
type Message = { id: number; role: "user" | "assistant" } & (
  | { kind: "text" | "photo"; data: { text: string } }
  | { kind: "reply"; data: Reply }
  | { kind: "skin_result"; data: SkinResult }
);

const loadChats = () => api<Chat[]>("/chats");

function when(iso: string) {
  const date = new Date(iso);
  return date.toDateString() === new Date().toDateString()
    ? "Today" : date.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
}

export function Assistant() {
  const { data: chats, error: listError, reload } = useLoad(loadChats);
  const { check, update } = useCheck();
  const navigate = useNavigate();
  const [chatId, setChatId] = useState<number>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [chosen, setChosen] = useState("");
  // Photos exist only while this page is open.
  const [photos, setPhotos] = useState<Record<number, string>>({});
  const [activePhoto, setActivePhoto] = useState("");
  const { family, reload: reloadFamily } = useFamily();
  const children = family?.children ?? [];
  // Message id to the child whose record holds the result.
  const [savedFor, setSavedFor] = useState<Record<number, number>>({});
  const fileInput = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const childName = check.child?.name ?? "Your child";
  const started = messages.length > 0;

  useEffect(() => {
    if (started) end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, started]);

  const attempt = useCallback(async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setBusy(false);
    }
  }, []);

  function newChat() {
    setChatId(undefined);
    setMessages([]);
    setActivePhoto("");
    setError("");
  }

  const openChat = (id: number) => attempt(async () => {
    const chat = await api<Chat & { messages: Message[] }>(`/chats/${id}`);
    setChatId(id);
    setMessages(chat.messages);
    setActivePhoto("");
  });

  const removeChat = (id: number) => attempt(async () => {
    await api(`/chats/${id}`, "DELETE");
    if (id === chatId) newChat();
    reload();
  });

  const send = (body: { text: string; has_photo?: boolean }, photo = "") => attempt(async () => {
    let added: Message[];
    if (chatId) {
      added = await api<Message[]>(`/chats/${chatId}/messages`, "POST", body);
    } else {
      const chat = await api<Chat & { messages: Message[] }>("/chats", "POST", body);
      setChatId(chat.id);
      added = chat.messages;
    }
    setMessages((current) => [...current, ...added]);
    if (photo) {
      setPhotos((current) => ({ ...current, [added[0].id]: photo }));
      // One added message means that the caption named no danger sign.
      setActivePhoto(added.length === 1 ? photo : "");
    }
    setText("");
    reload();
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (text.trim()) send({ text: text.trim() });
  }

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const problem = photoError(file);
    setError(problem);
    if (!problem) setChosen(URL.createObjectURL(file));
  }

  function usePhoto(caption: string) {
    setChosen("");
    send({ text: caption, has_photo: true }, chosen);
  }

  function cancelPhoto() {
    URL.revokeObjectURL(chosen);
    setChosen("");
  }

  const submitSkin = (request: SkinRequest) => attempt(async () => {
    const added = await api<Message[]>(`/chats/${chatId}/skin-checks`, "POST", request);
    setActivePhoto("");
    setMessages((current) => [...current, ...added]);
  });

  const saveSkin = (id: number, request: SkinRequest, childId: number) => attempt(async () => {
    await api("/record/skin-checks", "POST", { ...request, child_id: childId });
    setSavedFor((current) => ({ ...current, [id]: childId }));
    reloadFamily();
  });

  const pickPhoto = () => fileInput.current?.click();

  function startCheck(symptoms: string[] = []) {
    update({ symptoms: [...new Set([...check.symptoms, ...symptoms])], result: undefined, savedChildId: undefined });
    navigate("/check/child");
  }

  function replyButton(reply: Reply) {
    switch (reply.action) {
      case "emergency": return <Link className="button red" to="/emergency">Get help now</Link>;
      case "photo": return <button className="button primary" onClick={pickPhoto}>Add a photo</button>;
      case "doctor": return <Link className="button primary" to="/doctors">Book a doctor</Link>;
      default: return <button className="button primary" onClick={() => startCheck(reply.symptoms)}>Start a symptom check</button>;
    }
  }

  function renderMessage(m: Message) {
    if (m.kind === "reply") {
      return (
        <section key={m.id} className={`bubble ${m.data.action === "emergency" ? "alarm" : ""}`}>
          <p>{m.data.text}</p>
          <div className="pills">{replyButton(m.data)}</div>
        </section>
      );
    }
    if (m.kind === "skin_result") {
      const { data } = m;
      return (
        <section key={m.id} className="bubble skin-result">
          <h2>{data.title}</h2>
          <p className="muted">A preliminary answer from your description. It is not a diagnosis.</p>
          {data.level === "today" && <p className="alarm-note">See a doctor today. This needs an examination.</p>}
          <ol>{data.conditions.map((c) => <li key={c.id}><MatchRow condition={c} /></li>)}</ol>
          <div className="advice">
            <div className="lavender"><h3>What helps at home</h3><ul>{data.home_advice.map((a) => <li key={a}>{a}</li>)}</ul></div>
            <div className="amber"><h3>See a doctor soon if</h3><ul>{data.see_doctor_if.map((a) => <li key={a}>{a}</li>)}</ul></div>
          </div>
          <div className="pills">
            <Link className="button primary" to={`/doctors${data.conditions[0] ? `?condition=${data.conditions[0].id}` : ""}`}>Book a doctor</Link>
            {savedFor[m.id] ? <Link className="button outline" to={`/children/${savedFor[m.id]}`}>Saved. Open health record</Link>
              : children.length ? children.map((c) => (
                <button key={c.id} className="button outline" disabled={busy} onClick={() => saveSkin(m.id, data.request, c.id)}>Save for {c.name}</button>
              )) : <Link className="button outline" to="/children/new">Add a child to save this</Link>}
            <button className="button outline" onClick={pickPhoto}>Check another photo</button>
          </div>
        </section>
      );
    }
    if (m.kind === "photo") {
      return (
        <div key={m.id} className="bubble mine with-photo">
          {photos[m.id] ? <img src={photos[m.id]} alt="Your photo" /> : <p className="no-photo">The photo was not stored.</p>}
          {m.data.text && <p>{m.data.text}</p>}
        </div>
      );
    }
    return <div key={m.id} className="bubble mine"><p>{m.data.text}</p></div>;
  }

  return (
    <div className="assistant">
      <h1 className="visually-hidden">AI assistant</h1>
      <aside className="card panel chat-list">
        <button className="button primary" onClick={newChat}>New chat</button>
        <p className="small muted">Your chats</p>
        <ErrorNote text={listError} retry={reload} />
        <ul>
          {chats?.map((c) => (
            <li key={c.id} className={c.id === chatId ? "current" : ""}>
              <button onClick={() => openChat(c.id)} aria-current={c.id === chatId}>
                <strong>{c.title}</strong><span className="small muted">{when(c.updated_at)}</span>
              </button>
              {c.id === chatId && <button className="link-button small" onClick={() => removeChat(c.id)}>Delete</button>}
            </li>
          ))}
        </ul>
      </aside>
      <section className="card sky chat">
        {started ? (
          <div className="messages" aria-live="polite">
            {messages.map(renderMessage)}
            {activePhoto && <SkinCheck key={activePhoto} url={activePhoto} childName={childName} onSubmit={submitSkin} onRetake={pickPhoto} />}
            <div ref={end} />
          </div>
        ) : (
          <div className="chat-start">
            <img src="/images/bear.webp" alt="" />
            <h2>What is worrying you?</h2>
            <p className="lead">Send a photo of a rash, spot or swelling, or tell me what you see. I will explain what it may be and what to do next.</p>
            <div className="chat-options">
              <button className="blue" onClick={pickPhoto}><Icon name="camera" size={30} /><h3>Check a photo</h3><span>Rash, spot or swelling</span></button>
              <button onClick={() => startCheck()}><Icon name="stethoscope" size={30} /><h3>Describe symptoms</h3><span>Four short steps</span></button>
              <button onClick={() => navigate("/doctors")}><Icon name="calendar" size={30} /><h3>Talk to a doctor</h3><span>Book a visit</span></button>
            </div>
          </div>
        )}
        <ErrorNote text={error} />
        <form className="composer" onSubmit={submit}>
          <button type="button" className="add-photo" onClick={pickPhoto}><Icon name="camera" /><span>Add a photo</span></button>
          <input aria-label="Message" placeholder="Write a message" value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} />
          <button className="send" aria-label="Send" disabled={busy || !text.trim()}><Icon name="up" /></button>
        </form>
      </section>
      <input ref={fileInput} type="file" accept="image/jpeg,image/png" hidden onChange={choosePhoto} />
      {chosen && <PhotoDialog url={chosen} onUse={usePhoto} onCancel={cancelPhoto} />}
    </div>
  );
}
