import { useState, useEffect, useRef, useCallback } from "react";

const GOLD = "#C9A84C";
const GOLD_LIGHT = "#E8C96A";
const GOLD_DARK = "#8B6914";
const DARK_BG = "#0A0A0A";
const DARK_SURFACE = "#111111";
const DARK_CARD = "#161616";
const DARK_BORDER = "#2A2200";
const WHITE = "#FFFFFF";
const LIGHT_BG = "#F5F7FA";
const BLUE_ACCENT = "#1A6FD4";
const GREEN_ACCENT = "#16A34A";

// ─── Storage helpers ──────────────────────────────────────────────────────────
const S = {
  get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
};

// ─── Rich Text Editor ─────────────────────────────────────────────────────────
// Maps execCommand fontSize levels (1–7) to real px values
const FONT_PX = [8, 10, 12, 14, 16, 18, 24, 32, 40, 48, 60, 72];

function RichEditor({ content, onChange, theme, placeholder }) {
  const editorRef  = useRef(null);
  const [bold,   setBold]   = useState(false);
  const [italic, setItalic] = useState(false);
  const [under,  setUnder]  = useState(false);
  // We track px size directly using a <span style="font-size:Xpx"> approach
  const [fontSize, setFontSize] = useState(16);
  const [sizeInput, setSizeInput] = useState("16");

  const g  = theme === "dark" ? GOLD : BLUE_ACCENT;
  const tb = theme === "dark" ? "#111100" : "#F4F6FB";
  const eb = theme === "dark" ? "#0A0A0A" : WHITE;
  const tc = theme === "dark" ? "#EDE0C4" : "#111827";
  const bc = theme === "dark" ? "#2A2200" : "#D8E3FF";

  const applySize = (px) => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (range.collapsed) return;
    document.execCommand("fontSize", false, "7"); // mark with <font size=7>
    // Replace all size-7 font tags with spans carrying our px size
    const editor = editorRef.current;
    const fonts = editor.querySelectorAll('font[size="7"]');
    fonts.forEach(f => {
      const span = document.createElement("span");
      span.style.fontSize = px + "px";
      while (f.firstChild) span.appendChild(f.firstChild);
      f.parentNode.replaceChild(span, f);
    });
    onChange && onChange(editor.innerHTML);
  };

  const execCmd = (cmd) => {
    document.execCommand(cmd, false, null);
    editorRef.current?.focus();
    syncState();
  };

  const syncState = () => {
    setBold(document.queryCommandState("bold"));
    setItalic(document.queryCommandState("italic"));
    setUnder(document.queryCommandState("underline"));
  };

  const handleInput = () => {
    onChange && onChange(editorRef.current.innerHTML);
    syncState();
  };

  const commitSize = () => {
    const px = Math.min(200, Math.max(8, parseInt(sizeInput) || 16));
    setFontSize(px);
    setSizeInput(String(px));
    applySize(px);
    editorRef.current?.focus();
  };

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== content) {
      editorRef.current.innerHTML = content || "";
    }
  }, []);

  const Sep = () => (
    <div style={{ width: 1, height: 18, background: bc, margin: "0 6px", flexShrink: 0 }} />
  );

  const Btn = ({ active, onClick, title, children, minW }) => (
    <button
      title={title}
      onMouseDown={e => { e.preventDefault(); onClick(); }}
      style={{
        background: active ? g : "transparent",
        color: active ? (theme === "dark" ? "#000" : "#fff") : tc,
        border: `1px solid ${active ? g : bc}`,
        borderRadius: 3, height: 26,
        minWidth: minW || 26, padding: "0 6px",
        cursor: "pointer", fontSize: 12, fontWeight: 600,
        letterSpacing: active ? 0 : 0.2,
        transition: "background 0.12s, color 0.12s",
        flexShrink: 0,
      }}>{children}</button>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* ── Toolbar ── */}
      <div style={{
        background: tb, borderBottom: `1px solid ${bc}`,
        padding: "5px 14px", display: "flex", gap: 4, alignItems: "center",
        flexWrap: "wrap", flexShrink: 0,
      }}>
        {/* Format */}
        <Btn active={bold}   onClick={() => execCmd("bold")}      title="Negrito (Ctrl+B)">B</Btn>
        <Btn active={italic} onClick={() => execCmd("italic")}    title="Itálico (Ctrl+I)"><em>I</em></Btn>
        <Btn active={under}  onClick={() => execCmd("underline")} title="Sublinhado (Ctrl+U)"><u>U</u></Btn>

        <Sep />

        {/* Font size — fully editable input */}
        <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
          <button
            onMouseDown={e => { e.preventDefault(); const p = Math.max(8, fontSize - 1); setFontSize(p); setSizeInput(String(p)); applySize(p); }}
            style={{ background: "transparent", border: `1px solid ${bc}`, color: tc, borderRadius: 3, width: 20, height: 26, cursor: "pointer", fontSize: 14, lineHeight: "24px", textAlign: "center" }}>−</button>

          <input
            value={sizeInput}
            onChange={e => setSizeInput(e.target.value.replace(/[^0-9]/g, ""))}
            onBlur={commitSize}
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); commitSize(); } }}
            style={{
              width: 40, height: 26, textAlign: "center",
              background: theme === "dark" ? "#0D0D0D" : "#fff",
              border: `1px solid ${g}`,
              color: tc, borderRadius: 3, fontSize: 12,
              fontWeight: 600, outline: "none",
            }}
          />
          <span style={{ fontSize: 11, color: theme === "dark" ? "#555" : "#9CA3AF", marginLeft: 1 }}>px</span>

          <button
            onMouseDown={e => { e.preventDefault(); const p = Math.min(200, fontSize + 1); setFontSize(p); setSizeInput(String(p)); applySize(p); }}
            style={{ background: "transparent", border: `1px solid ${bc}`, color: tc, borderRadius: 3, width: 20, height: 26, cursor: "pointer", fontSize: 14, lineHeight: "24px", textAlign: "center" }}>+</button>
        </div>

        <Sep />

        {/* Block formats */}
        {[
          { label: "Título",    cmd: () => { document.execCommand("formatBlock", false, "h2"); editorRef.current?.focus(); } },
          { label: "Normal",    cmd: () => { document.execCommand("formatBlock", false, "p");  editorRef.current?.focus(); } },
          { label: "Lista",     cmd: () => execCmd("insertUnorderedList") },
          { label: "Alinhado",  cmd: () => execCmd("justifyFull") },
          { label: "Centro",    cmd: () => execCmd("justifyCenter") },
        ].map((b, i) => (
          <Btn key={i} onClick={b.cmd} minW={44}>{b.label}</Btn>
        ))}

        <Sep />

        {/* Color */}
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <span style={{ fontSize: 11, color: theme === "dark" ? "#555" : "#9CA3AF" }}>Cor</span>
          {[g, "#FFFFFF", "#E05555", "#4CAF50"].map(c => (
            <button key={c}
              onMouseDown={e => { e.preventDefault(); document.execCommand("foreColor", false, c); editorRef.current?.focus(); }}
              style={{ width: 16, height: 16, background: c, border: `1px solid ${bc}`, borderRadius: 2, cursor: "pointer", padding: 0 }} />
          ))}
        </div>

        <div style={{ flex: 1 }} />

        <button
          onMouseDown={e => { e.preventDefault(); document.execCommand("selectAll"); }}
          style={{ background: "transparent", color: theme === "dark" ? "#444" : "#9CA3AF", border: "none", cursor: "pointer", fontSize: 11 }}>
          Sel. tudo
        </button>
      </div>

      {/* ── Writing area ── */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        onKeyUp={syncState}
        onMouseUp={syncState}
        onFocus={syncState}
        style={{
          flex: 1, padding: "28px 40px", background: eb, color: tc,
          outline: "none", fontSize: 16, lineHeight: 1.85, overflowY: "auto",
          fontFamily: "'Georgia', 'Times New Roman', serif",
          minHeight: 300,
        }}
      />
    </div>
  );
}

// ─── Timer ────────────────────────────────────────────────────────────────────
function Timer({ theme }) {
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [startTime, setStartTime] = useState(null);
  const intervalRef = useRef(null);

  const goldColor = theme === "dark" ? GOLD : BLUE_ACCENT;

  const toggle = () => {
    if (!running) {
      setStartTime(Date.now() - seconds * 1000);
      intervalRef.current = setInterval(() => {
        setSeconds(s => s + 1);
      }, 1000);
      setRunning(true);
    } else {
      clearInterval(intervalRef.current);
      setRunning(false);
    }
  };

  const reset = () => {
    clearInterval(intervalRef.current);
    setRunning(false);
    setSeconds(0);
  };

  useEffect(() => () => clearInterval(intervalRef.current), []);

  const fmt = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <span style={{ fontFamily: "monospace", fontSize: 13, color: running ? goldColor : "#555", fontWeight: 600, letterSpacing: 1 }}>
        {fmt(seconds)}
      </span>
      <button onClick={toggle} style={{ background: running ? "#1A0F00" : goldColor, color: running ? goldColor : "#000", border: `1px solid ${running ? goldColor : "transparent"}`, borderRadius: 4, padding: "3px 10px", cursor: "pointer", fontSize: 11, fontWeight: 700, letterSpacing: 0.5 }}>
        {running ? "Pausar" : "Iniciar"}
      </button>
      <button onClick={reset} style={{ background: "transparent", color: "#444", border: "1px solid #2A2A2A", borderRadius: 4, padding: "3px 8px", cursor: "pointer", fontSize: 11 }}>
        Zerar
      </button>
    </div>
  );
}

// ─── Auth Screen ──────────────────────────────────────────────────────────────
function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");

  const handleSubmit = () => {
    setError("");
    if (!form.email || !form.password) { setError("Preencha todos os campos."); return; }
    const users = S.get("kc_users") || {};
    if (mode === "register") {
      if (!form.name) { setError("Digite seu nome."); return; }
      if (users[form.email]) { setError("E-mail já cadastrado."); return; }
      users[form.email] = { name: form.name, password: form.password };
      S.set("kc_users", users);
      S.set("kc_session", { email: form.email, name: form.name });
      onAuth({ email: form.email, name: form.name });
    } else {
      if (!users[form.email] || users[form.email].password !== form.password) {
        setError("E-mail ou senha incorretos."); return;
      }
      S.set("kc_session", { email: form.email, name: users[form.email].name });
      onAuth({ email: form.email, name: users[form.email].name });
    }
  };

  return (
    <div style={{
      minHeight: "100vh", background: DARK_BG, display: "flex", alignItems: "center", justifyContent: "center",
      padding: 20
    }}>
      <div style={{ textAlign: "center", maxWidth: 420, width: "100%" }}>
        <div style={{ marginBottom: 40 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 6 }}>
            <svg width="28" height="22" viewBox="0 0 28 22" fill="none">
              <path d="M2 18L6 6L14 13L22 6L26 18H2Z" stroke={GOLD} strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
              <path d="M2 18H26" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round"/>
              <circle cx="2" cy="6" r="2" fill={GOLD}/>
              <circle cx="14" cy="4" r="2" fill={GOLD}/>
              <circle cx="26" cy="6" r="2" fill={GOLD}/>
            </svg>
            <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 4, color: GOLD, fontFamily: "Georgia, serif" }}>
              KING COPYHACKER
            </div>
          </div>
          <div style={{ color: "#3A3020", fontSize: 12, letterSpacing: 5, textTransform: "uppercase" }}>
            Sua fortaleza criativa
          </div>
        </div>
        <div style={{ background: DARK_CARD, border: `1px solid ${DARK_BORDER}`, borderRadius: 16, padding: 36 }}>
          <div style={{ display: "flex", marginBottom: 28, gap: 0 }}>
            {["login", "register"].map((m) => (
              <button key={m} onClick={() => { setMode(m); setError(""); }}
                style={{
                  flex: 1, background: mode === m ? GOLD : "transparent",
                  color: mode === m ? "#000" : "#666",
                  border: `1px solid ${mode === m ? GOLD : "#2A2200"}`,
                  borderRadius: m === "login" ? "8px 0 0 8px" : "0 8px 8px 0",
                  padding: "10px 0", cursor: "pointer", fontWeight: 700, fontSize: 14,
                  transition: "all 0.2s"
                }}>
                {m === "login" ? "Entrar" : "Cadastrar"}
              </button>
            ))}
          </div>
          {mode === "register" && (
            <input
              placeholder="Seu nome completo"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              style={{
                width: "100%", background: "#0D0D0D", border: `1px solid ${DARK_BORDER}`,
                color: "#F0E8D0", borderRadius: 8, padding: "12px 14px",
                fontSize: 14, marginBottom: 12, boxSizing: "border-box", outline: "none"
              }}
            />
          )}
          <input
            type="email" placeholder="Seu e-mail"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            style={{
              width: "100%", background: "#0D0D0D", border: `1px solid ${DARK_BORDER}`,
              color: "#F0E8D0", borderRadius: 8, padding: "12px 14px",
              fontSize: 14, marginBottom: 12, boxSizing: "border-box", outline: "none"
            }}
          />
          <input
            type="password" placeholder="Senha"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            style={{
              width: "100%", background: "#0D0D0D", border: `1px solid ${DARK_BORDER}`,
              color: "#F0E8D0", borderRadius: 8, padding: "12px 14px",
              fontSize: 14, marginBottom: 20, boxSizing: "border-box", outline: "none"
            }}
          />
          {error && <div style={{ color: "#E05555", fontSize: 13, marginBottom: 14, textAlign: "left", display: "flex", alignItems: "center", gap: 6 }}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="6.5" stroke="#E05555"/><path d="M7 4v3.5M7 9.5v.5" stroke="#E05555" strokeWidth="1.2" strokeLinecap="round"/></svg>
            {error}
          </div>}
          <button onClick={handleSubmit}
            style={{
              width: "100%", background: `linear-gradient(135deg, ${GOLD} 0%, ${GOLD_DARK} 100%)`,
              color: "#000", border: "none", borderRadius: 8, padding: "14px 0",
              fontWeight: 900, fontSize: 15, cursor: "pointer", letterSpacing: 1
            }}>
            {mode === "login" ? "ENTRAR NO REINO" : "CRIAR MINHA CONTA"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Copy Module ──────────────────────────────────────────────────────────────
function CopyModule({ user, theme }) {
  const SK = `kc_copies_${user.email}`;
  const TK = `kc_trash_${user.email}`;
  const [copies, setCopies] = useState(() => S.get(SK) || []);
  const [active, setActive] = useState(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saved, setSaved] = useState(false);
  const [showTrash, setShowTrash] = useState(false);

  const gold = theme === "dark" ? GOLD : BLUE_ACCENT;
  const bg = theme === "dark" ? DARK_BG : LIGHT_BG;
  const card = theme === "dark" ? DARK_CARD : WHITE;
  const border = theme === "dark" ? DARK_BORDER : "#C8D8FF";
  const text = theme === "dark" ? "#F0E8D0" : "#111827";
  const muted = theme === "dark" ? "#888" : "#6B7280";

  const save = () => {
    const item = { id: active || Date.now(), title: title || "Sem título", content, updatedAt: Date.now() };
    const list = active ? copies.map(c => c.id === active ? item : c) : [...copies, item];
    setCopies(list); S.set(SK, list); setActive(item.id);
    setSaved(true); setTimeout(() => setSaved(false), 2000);
  };

  const newCopy = () => { setActive(null); setTitle(""); setContent(""); };

  const deleteCopy = (id) => {
    const item = copies.find(c => c.id === id);
    const trash = (S.get(TK) || []).slice(-9);
    S.set(TK, [...trash, { ...item, deletedAt: Date.now() }]);
    const list = copies.filter(c => c.id !== id);
    setCopies(list); S.set(SK, list);
    if (active === id) newCopy();
  };

  const restoreFromTrash = (item) => {
    const restored = { ...item, id: Date.now(), updatedAt: Date.now() };
    delete restored.deletedAt;
    const list = [...copies, restored];
    setCopies(list); S.set(SK, list);
    const trash = (S.get(TK) || []).filter(t => t.id !== item.id);
    S.set(TK, trash);
  };

  const openCopy = (c) => { setActive(c.id); setTitle(c.title); setContent(c.content); };

  const trash = S.get(TK) || [];

  return (
    <div style={{ display: "flex", height: "100%", gap: 0, background: bg }}>
      {/* Sidebar */}
      <div style={{ width: 240, background: card, borderRight: `1px solid ${border}`, display: "flex", flexDirection: "column", flexShrink: 0 }}>
        <div style={{ padding: "16px 14px", borderBottom: `1px solid ${border}` }}>
          <button onClick={newCopy} style={{
            width: "100%", background: gold, color: theme === "dark" ? "#000" : "#fff",
            border: "none", borderRadius: 8, padding: "10px 0", cursor: "pointer", fontWeight: 700, fontSize: 13
          }}>+ Nova Copy</button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: 8 }}>
          {copies.length === 0 && (
            <div style={{ color: muted, fontSize: 13, textAlign: "center", marginTop: 24, padding: "0 12px" }}>
              Nenhuma copy ainda. Crie a primeira!
            </div>
          )}
          {copies.map(c => (
            <div key={c.id} onClick={() => openCopy(c)}
              style={{
                padding: "10px 10px", borderRadius: 8, marginBottom: 4,
                background: active === c.id ? (theme === "dark" ? "#1A1200" : "#EEF4FF") : "transparent",
                border: `1px solid ${active === c.id ? gold : "transparent"}`,
                cursor: "pointer", position: "relative",
              }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: text, marginBottom: 2, paddingRight: 20, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                {c.title || "Sem título"}
              </div>
              <div style={{ fontSize: 11, color: muted }}>{new Date(c.updatedAt).toLocaleDateString("pt-BR")}</div>
              <button onClick={(e) => { e.stopPropagation(); deleteCopy(c.id); }}
                style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "#E05555", cursor: "pointer", lineHeight: 1, padding: 2 }}>
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M2 3h9M5 3V2h3v1M4 3v7.5a.5.5 0 00.5.5h4a.5.5 0 00.5-.5V3" stroke="#E05555" strokeWidth="1.1" strokeLinecap="round"/></svg>
              </button>
            </div>
          ))}
        </div>
        <div style={{ padding: "10px 14px", borderTop: `1px solid ${border}` }}>
          <button onClick={() => setShowTrash(!showTrash)}
            style={{ background: "transparent", border: `1px solid ${border}`, color: muted, borderRadius: 6, padding: "7px 12px", cursor: "pointer", fontSize: 12, width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
            <svg width="12" height="12" viewBox="0 0 13 13" fill="none"><path d="M2 3h9M5 3V2h3v1M4 3v7.5a.5.5 0 00.5.5h4a.5.5 0 00.5-.5V3" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/></svg>
            Lixeira ({trash.length})
          </button>
        </div>
      </div>

      {/* Trash Modal */}
      {showTrash && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 200,
          display: "flex", alignItems: "center", justifyContent: "center"
        }}>
          <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 16, padding: 28, width: 420, maxWidth: "90vw" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: text, letterSpacing: 0.3 }}>Lixeira — últimas 10</div>
              <button onClick={() => setShowTrash(false)} style={{ background: "transparent", border: "none", color: muted, cursor: "pointer", fontSize: 20 }}>×</button>
            </div>
            {trash.length === 0 ? (
              <div style={{ color: muted, textAlign: "center", padding: 20 }}>Lixeira vazia</div>
            ) : trash.map((t, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${border}` }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: text }}>{t.title}</div>
                  <div style={{ fontSize: 11, color: muted }}>Excluído: {new Date(t.deletedAt).toLocaleDateString("pt-BR")}</div>
                </div>
                <button onClick={() => restoreFromTrash(t)}
                  style={{ background: gold, color: "#000", border: "none", borderRadius: 6, padding: "5px 10px", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>
                  Restaurar
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Editor */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "12px 20px", borderBottom: `1px solid ${border}`, background: card, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título da copy..."
            style={{
              flex: 1, minWidth: 180, background: theme === "dark" ? "#0D0D0D" : "#F9FAFF",
              border: `1px solid ${border}`, color: text, borderRadius: 8,
              padding: "8px 12px", fontSize: 14, outline: "none"
            }}
          />
          <Timer theme={theme} />
          <button onClick={save}
            style={{ background: gold, color: theme === "dark" ? "#000" : "#fff", border: "none", borderRadius: 8, padding: "9px 20px", fontWeight: 700, cursor: "pointer", fontSize: 13, letterSpacing: 0.5 }}>
            {saved ? "Salvo" : "Salvar"}
          </button>
        </div>
        <div style={{ flex: 1, overflow: "hidden" }}>
          <RichEditor content={content} onChange={setContent} theme={theme} placeholder="Comece sua copy... faça com que cada palavra valha." />
        </div>
      </div>
    </div>
  );
}

// ─── Funnel Module — drag-to-connect ports, scroll zoom, pan ─────────────────

// Returns the center pixel of each port on a node (in canvas/world space)
function getPortPositions(node) {
  const W = node.type === "decision" ? 100 : 160;
  const H = node.type === "decision" ? 100 : 70;
  const cx = node.x + W / 2;
  const cy = node.y + H / 2;
  return {
    right:  { x: node.x + W, y: cy },
    left:   { x: node.x,     y: cy },
    bottom: { x: cx,          y: node.y + H },
    top:    { x: cx,          y: node.y },
  };
}

function FunnelModule({ user, theme }) {
  const SK = `kc_funnels_${user.email}`;
  const TK = `kc_funnels_trash_${user.email}`;

  const [funnels, setFunnels]   = useState(() => S.get(SK) || []);
  const [active, setActive]     = useState(null);
  const [title, setTitle]       = useState("");
  const [nodes, setNodes]       = useState([]);
  const [edges, setEdges]       = useState([]);          // [{id, from, fromPort, to, toPort}]
  const [selected, setSelected] = useState(null);        // nodeId
  const [animated, setAnimated] = useState(true);
  const [saved, setSaved]       = useState(false);
  const [showTrash, setShowTrash] = useState(false);

  // viewport
  const [zoom, setZoom]   = useState(1);
  const [pan, setPan]     = useState({ x: 0, y: 0 });

  // drag node
  const draggingNode = useRef(null);
  const dragOffset   = useRef({ x: 0, y: 0 });

  // draw edge
  const drawingEdge = useRef(null);          // { fromId, fromPort, curX, curY }
  const [tempEdge, setTempEdge] = useState(null);
  const [hoveredPort, setHoveredPort] = useState(null); // {nodeId, port}

  const canvasRef   = useRef(null);
  const svgRef      = useRef(null);

  const gold   = theme === "dark" ? GOLD : BLUE_ACCENT;
  const bg     = theme === "dark" ? DARK_BG : LIGHT_BG;
  const card   = theme === "dark" ? DARK_CARD : WHITE;
  const border = theme === "dark" ? DARK_BORDER : "#C8D8FF";
  const text   = theme === "dark" ? "#F0E8D0" : "#111827";
  const muted  = theme === "dark" ? "#888" : "#6B7280";

  // ── helpers ──────────────────────────────────────────────────────────────────
  // Convert mouse event → world coordinates (accounting for pan + zoom)
  const toWorld = useCallback((e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left - pan.x) / zoom,
      y: (e.clientY - rect.top  - pan.y) / zoom,
    };
  }, [pan, zoom]);

  const NODE_W = (node) => node.type === "decision" ? 100 : 160;
  const NODE_H = (node) => node.type === "decision" ? 100 : 70;

  const addNode = (type) => {
    const id = Date.now();
    setNodes(ns => [...ns, { id, type, label: "", x: 120 + Math.random() * 260, y: 80 + Math.random() * 180 }]);
  };

  const deleteNode = (id) => {
    setNodes(ns => ns.filter(n => n.id !== id));
    setEdges(es => es.filter(e => e.from !== id && e.to !== id));
    if (selected === id) setSelected(null);
  };

  const deleteEdge = (eid) => setEdges(es => es.filter(e => e.id !== eid));

  const save = () => {
    const item = { id: active || Date.now(), title: title || "Sem título", nodes, edges, updatedAt: Date.now() };
    const list = active ? funnels.map(f => f.id === active ? item : f) : [...funnels, item];
    setFunnels(list); S.set(SK, list); setActive(item.id);
    setSaved(true); setTimeout(() => setSaved(false), 2000);
  };

  const openFunnel = (f) => { setActive(f.id); setTitle(f.title); setNodes(f.nodes || []); setEdges(f.edges || []); setSelected(null); };
  const newFunnel  = () => { setActive(null); setTitle(""); setNodes([]); setEdges([]); setSelected(null); };

  const deleteFunnel = (id) => {
    const item = funnels.find(f => f.id === id);
    const trash = (S.get(TK) || []).slice(-9);
    S.set(TK, [...trash, { ...item, deletedAt: Date.now() }]);
    const list = funnels.filter(f => f.id !== id);
    setFunnels(list); S.set(SK, list);
    if (active === id) newFunnel();
  };

  // ── scroll → zoom ─────────────────────────────────────────────────────────
  const onWheel = (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    const rect = canvasRef.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    setZoom(z => {
      const nz = Math.min(3, Math.max(0.2, z * factor));
      setPan(p => ({
        x: mx - (mx - p.x) * (nz / z),
        y: my - (my - p.y) * (nz / z),
      }));
      return nz;
    });
  };

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  });

  // ── mouse move (drag node OR draw edge) ──────────────────────────────────
  const onMouseMove = (e) => {
    if (draggingNode.current) {
      const w = toWorld(e);
      setNodes(ns => ns.map(n =>
        n.id === draggingNode.current
          ? { ...n, x: w.x - dragOffset.current.x, y: w.y - dragOffset.current.y }
          : n
      ));
    }
    if (drawingEdge.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      setTempEdge({
        x1: drawingEdge.current.sx, y1: drawingEdge.current.sy,
        x2: (e.clientX - rect.left - pan.x) / zoom,
        y2: (e.clientY - rect.top  - pan.y) / zoom,
      });
    }
  };

  const onMouseUp = (e) => {
    draggingNode.current = null;
    if (drawingEdge.current) {
      // Check if released over a port
      if (hoveredPort && hoveredPort.nodeId !== drawingEdge.current.fromId) {
        const newEdge = {
          id: Date.now(),
          from: drawingEdge.current.fromId,
          fromPort: drawingEdge.current.fromPort,
          to: hoveredPort.nodeId,
          toPort: hoveredPort.port,
        };
        setEdges(es => [...es, newEdge]);
      }
      drawingEdge.current = null;
      setTempEdge(null);
    }
  };

  // ── start drag node ───────────────────────────────────────────────────────
  const startNodeDrag = (e, nodeId) => {
    if (e.target.dataset.port) return; // port dots handle themselves
    e.stopPropagation();
    const w = toWorld(e);
    const node = nodes.find(n => n.id === nodeId);
    draggingNode.current = nodeId;
    dragOffset.current = { x: w.x - node.x, y: w.y - node.y };
    setSelected(nodeId);
  };

  // ── start draw edge from port ─────────────────────────────────────────────
  const startEdgeDraw = (e, nodeId, port) => {
    e.stopPropagation();
    e.preventDefault();
    const ports = getPortPositions(nodes.find(n => n.id === nodeId));
    drawingEdge.current = {
      fromId: nodeId,
      fromPort: port,
      sx: ports[port].x,
      sy: ports[port].y,
    };
    setTempEdge({ x1: ports[port].x, y1: ports[port].y, x2: ports[port].x, y2: ports[port].y });
  };

  // ── SVG path between two port positions ──────────────────────────────────
  const edgePath = (p1, p2, fromPort) => {
    const dx = Math.abs(p2.x - p1.x) * 0.5 + 20;
    const dy = Math.abs(p2.y - p1.y) * 0.3;
    if (fromPort === "right" || fromPort === "left") {
      const sign = fromPort === "right" ? 1 : -1;
      return `M${p1.x},${p1.y} C${p1.x + sign * dx},${p1.y} ${p2.x - sign * dx},${p2.y} ${p2.x},${p2.y}`;
    }
    if (fromPort === "bottom") {
      return `M${p1.x},${p1.y} C${p1.x},${p1.y + dy + 40} ${p2.x},${p2.y - dy - 40} ${p2.x},${p2.y}`;
    }
    return `M${p1.x},${p1.y} C${p1.x},${p1.y - dy - 40} ${p2.x},${p2.y + dy + 40} ${p2.x},${p2.y}`;
  };

  const trash = S.get(TK) || [];

  const NODE_TYPES = [
    { type: "start",    label: "🟢 Início" },
    { type: "step",     label: "📦 Etapa" },
    { type: "decision", label: "💡 Decisão" },
    { type: "action",   label: "⚡ Ação" },
    { type: "end",      label: "🏁 Fim" },
  ];

  const ICONS  = { start: "🟢", step: "📦", decision: "💡", action: "⚡", end: "🏁" };
  const LABELS_MAP = { start: "Início", step: "Etapa", decision: "Decisão", action: "Ação", end: "Fim" };
  const PORTS  = ["right", "left", "bottom", "top"];

  const PORT_OFFSET = { right: [1,0.5], left: [0,0.5], bottom: [0.5,1], top: [0.5,0] };

  return (
    <div style={{ display: "flex", height: "100%", background: bg }}>
      {/* ── Sidebar ── */}
      <div style={{ width: 200, background: card, borderRight: `1px solid ${border}`, display: "flex", flexDirection: "column", flexShrink: 0 }}>
        <div style={{ padding: "12px 10px", borderBottom: `1px solid ${border}` }}>
          <button onClick={newFunnel} style={{ width: "100%", background: gold, color: theme === "dark" ? "#000" : "#fff", border: "none", borderRadius: 7, padding: "9px 0", cursor: "pointer", fontWeight: 700, fontSize: 13 }}>+ Novo Funil</button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: 6 }}>
          {funnels.length === 0 && <div style={{ color: muted, fontSize: 12, textAlign: "center", marginTop: 20 }}>Nenhum funil ainda</div>}
          {funnels.map(f => (
            <div key={f.id} onClick={() => openFunnel(f)}
              style={{ padding: "8px 9px", borderRadius: 7, marginBottom: 3, background: active === f.id ? (theme === "dark" ? "#1A1200" : "#EEF4FF") : "transparent", border: `1px solid ${active === f.id ? gold : "transparent"}`, cursor: "pointer", position: "relative" }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: text, paddingRight: 18, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{f.title || "Sem título"}</div>
              <div style={{ fontSize: 10, color: muted }}>{(f.nodes || []).length} nós · {(f.edges || []).length} conexões</div>
              <button onClick={(e) => { e.stopPropagation(); deleteFunnel(f.id); }} style={{ position: "absolute", right: 5, top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "#E05555", cursor: "pointer", fontSize: 13 }}>🗑</button>
            </div>
          ))}
        </div>
        <div style={{ padding: 8, borderTop: `1px solid ${border}` }}>
          <button onClick={() => setShowTrash(true)} style={{ width: "100%", background: "transparent", border: `1px solid ${border}`, color: muted, borderRadius: 6, padding: "7px 0", cursor: "pointer", fontSize: 11 }}>🗑 Lixeira ({trash.length})</button>
        </div>
      </div>

      {/* ── Canvas area ── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        {/* Toolbar */}
        <div style={{ padding: "8px 12px", background: card, borderBottom: `1px solid ${border}`, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", flexShrink: 0 }}>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Nome do funil..."
            style={{ width: 160, background: theme === "dark" ? "#0D0D0D" : "#F9FAFF", border: `1px solid ${border}`, color: text, borderRadius: 7, padding: "6px 10px", fontSize: 12, outline: "none" }} />
          {NODE_TYPES.map(n => (
            <button key={n.type} onClick={() => addNode(n.type)}
              style={{ background: theme === "dark" ? "#1A1200" : "#EEF4FF", color: text, border: `1px solid ${border}`, borderRadius: 6, padding: "5px 9px", cursor: "pointer", fontSize: 11, whiteSpace: "nowrap" }}>
              {n.label}
            </button>
          ))}
          <button onClick={() => setAnimated(a => !a)} style={{ background: animated ? gold : "transparent", color: animated ? (theme === "dark" ? "#000" : "#fff") : muted, border: `1px solid ${border}`, borderRadius: 6, padding: "5px 10px", cursor: "pointer", fontSize: 11 }}>✨</button>
          <span style={{ fontSize: 11, color: muted }}>Zoom: {Math.round(zoom * 100)}%</span>
          <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} style={{ background: "transparent", border: `1px solid ${border}`, color: muted, borderRadius: 5, padding: "4px 8px", cursor: "pointer", fontSize: 10 }}>Reset view</button>
          <Timer theme={theme} />
          <button onClick={save} style={{ background: gold, color: theme === "dark" ? "#000" : "#fff", border: "none", borderRadius: 7, padding: "7px 16px", fontWeight: 700, cursor: "pointer", fontSize: 12 }}>{saved ? "✓ Salvo!" : "💾 Salvar"}</button>
        </div>

        {/* Hint */}
        <div style={{ padding: "4px 12px", background: theme === "dark" ? "#0A0800" : "#F0F4FF", borderBottom: `1px solid ${border}`, fontSize: 10, color: muted }}>
          <b style={{ color: gold }}>Dica:</b> Passe o mouse sobre um nó para ver os pontos de conexão (⬤). Arraste de um ponto até outro nó para conectar. Scroll para zoom. Clique em uma seta para deletar.
        </div>

        {/* Canvas */}
        <div
          ref={canvasRef}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
          onClick={(e) => { if (e.target === canvasRef.current || e.target === svgRef.current) setSelected(null); }}
          style={{
            flex: 1, position: "relative", overflow: "hidden", cursor: draggingNode.current ? "grabbing" : "default",
            background: theme === "dark" ? "#050500" : "#F8FAFF",
          }}>

          {/* Dot grid — rendered as a separate div so it doesn't transform */}
          <div style={{
            position: "absolute", inset: 0, pointerEvents: "none",
            backgroundImage: `radial-gradient(circle, ${theme === "dark" ? "#3A300033" : "#0055FF18"} 1.5px, transparent 1.5px)`,
            backgroundSize: `${28 * zoom}px ${28 * zoom}px`,
            backgroundPosition: `${pan.x % (28 * zoom)}px ${pan.y % (28 * zoom)}px`,
          }} />

          {/* World transform group — everything inside transforms with pan/zoom */}
          <div style={{ position: "absolute", inset: 0, transformOrigin: "0 0", transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})` }}>

            {/* SVG layer for edges */}
            <svg ref={svgRef} style={{ position: "absolute", inset: 0, width: 4000, height: 4000, pointerEvents: "none", overflow: "visible" }}>
              <defs>
                <marker id="fnarrow" markerWidth="9" markerHeight="9" refX="7" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L9,3 z" fill={gold} />
                </marker>
                {animated && (
                  <style>{`
                    @keyframes kflow { from { stroke-dashoffset: 20; } to { stroke-dashoffset: 0; } }
                    .kfp { animation: kflow 0.7s linear infinite; }
                  `}</style>
                )}
              </defs>

              {/* Saved edges */}
              {edges.map(edge => {
                const fromNode = nodes.find(n => n.id === edge.from);
                const toNode   = nodes.find(n => n.id === edge.to);
                if (!fromNode || !toNode) return null;
                const fp = getPortPositions(fromNode)[edge.fromPort];
                const tp = getPortPositions(toNode)[edge.toPort];
                const d  = edgePath(fp, tp, edge.fromPort);
                return (
                  <g key={edge.id} style={{ pointerEvents: "stroke", cursor: "pointer" }} onClick={() => deleteEdge(edge.id)}>
                    {/* Invisible thick hit area */}
                    <path d={d} stroke="transparent" strokeWidth={12} fill="none" />
                    <path d={d} stroke={gold} strokeWidth={2} fill="none"
                      strokeDasharray={animated ? "7 4" : "none"}
                      className={animated ? "kfp" : ""}
                      markerEnd="url(#fnarrow)" />
                  </g>
                );
              })}

              {/* Temporary edge being drawn */}
              {tempEdge && (
                <path d={`M${tempEdge.x1},${tempEdge.y1} C${(tempEdge.x1+tempEdge.x2)/2},${tempEdge.y1} ${(tempEdge.x1+tempEdge.x2)/2},${tempEdge.y2} ${tempEdge.x2},${tempEdge.y2}`}
                  stroke={gold} strokeWidth={2} strokeDasharray="5 3" fill="none" opacity={0.7} markerEnd="url(#fnarrow)" />
              )}
            </svg>

            {/* Nodes */}
            {nodes.map(node => {
              const W = NODE_W(node), H = NODE_H(node);
              const isDecision = node.type === "decision";
              const nodeBg = theme === "dark" ? "#1A1400" : "#EEF4FF";
              const nodeBorder = selected === node.id ? gold : (theme === "dark" ? "#3A2800" : "#BDD0FF");
              const isHovered = selected === node.id;

              return (
                <div key={node.id}
                  onMouseDown={(e) => startNodeDrag(e, node.id)}
                  style={{
                    position: "absolute", left: node.x, top: node.y,
                    width: W, height: H,
                    background: nodeBg,
                    border: `2px solid ${nodeBorder}`,
                    borderRadius: isDecision ? "50%" : node.type === "start" || node.type === "end" ? 35 : 10,
                    cursor: "grab",
                    userSelect: "none",
                    display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column",
                    boxShadow: selected === node.id ? `0 0 0 3px ${gold}44` : "none",
                    zIndex: selected === node.id ? 20 : 5,
                  }}>

                  <div style={{ fontSize: 16, lineHeight: 1 }}>{ICONS[node.type]}</div>
                  {!isDecision && (
                    <>
                      <div style={{ fontSize: 9, color: gold, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8, marginTop: 2 }}>{LABELS_MAP[node.type]}</div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: text, textAlign: "center", maxWidth: W - 16, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{node.label || "Novo nó"}</div>
                    </>
                  )}
                  {isDecision && (
                    <div style={{ fontSize: 10, color: text, textAlign: "center", maxWidth: 76 }}>{node.label || "?"}</div>
                  )}

                  {/* Delete button */}
                  {selected === node.id && (
                    <button
                      onMouseDown={e => e.stopPropagation()}
                      onClick={(e) => { e.stopPropagation(); deleteNode(node.id); }}
                      style={{ position: "absolute", top: -11, right: -11, background: "#E05555", color: "#fff", border: "2px solid #1A1400", borderRadius: "50%", width: 22, height: 22, cursor: "pointer", fontSize: 13, lineHeight: "18px", textAlign: "center", zIndex: 30 }}>×</button>
                  )}

                  {/* Connection ports — appear on hover (always visible when selected) */}
                  {PORTS.map(port => {
                    const [px, py] = PORT_OFFSET[port];
                    const portX = px * W;
                    const portY = py * H;
                    const isHovP = hoveredPort?.nodeId === node.id && hoveredPort?.port === port;
                    return (
                      <div
                        key={port}
                        data-port="1"
                        onMouseEnter={() => setHoveredPort({ nodeId: node.id, port })}
                        onMouseLeave={() => setHoveredPort(null)}
                        onMouseDown={(e) => { e.stopPropagation(); startEdgeDraw(e, node.id, port); }}
                        style={{
                          position: "absolute",
                          left: portX - 8, top: portY - 8,
                          width: 16, height: 16,
                          borderRadius: "50%",
                          background: isHovP ? gold : (theme === "dark" ? "#3A2800" : "#BDD0FF"),
                          border: `2px solid ${gold}`,
                          cursor: "crosshair",
                          zIndex: 25,
                          opacity: isHovP || selected === node.id ? 1 : 0,
                          transition: "opacity 0.15s, background 0.15s",
                          pointerEvents: "auto",
                        }}
                      />
                    );
                  })}

                  {/* Show ports on hover even when not selected */}
                  <style>{`
                    div[data-nodeid="${node.id}"]:hover > div[data-port] { opacity: 1 !important; }
                  `}</style>
                </div>
              );
            })}

            {/* Empty state */}
            {nodes.length === 0 && (
              <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", textAlign: "center", pointerEvents: "none" }}>
                <div style={{ fontSize: 48, opacity: 0.2 }}>🔀</div>
                <div style={{ color: muted, fontSize: 13, marginTop: 8 }}>Adicione nós na barra acima</div>
              </div>
            )}
          </div>{/* end world transform */}

          {/* Node editor panel (outside transform, fixed to canvas corner) */}
          {selected && (() => {
            const node = nodes.find(n => n.id === selected);
            if (!node) return null;
            return (
              <div style={{
                position: "absolute", bottom: 16, right: 16, background: card,
                border: `1px solid ${border}`, borderRadius: 12, padding: 14, minWidth: 210, zIndex: 100
              }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: gold, marginBottom: 8 }}>✏️ Editar nó</div>
                <input
                  value={node.label}
                  onChange={e => setNodes(ns => ns.map(n => n.id === selected ? { ...n, label: e.target.value } : n))}
                  placeholder="Texto do nó..."
                  style={{ width: "100%", background: theme === "dark" ? "#0D0D0D" : "#F9FAFF", border: `1px solid ${border}`, color: text, borderRadius: 6, padding: "6px 9px", fontSize: 12, outline: "none", boxSizing: "border-box" }}
                />
                <div style={{ fontSize: 10, color: muted, marginTop: 8 }}>
                  Passe o mouse sobre o nó para ver os pontos de conexão e arraste para conectar.
                </div>
              </div>
            );
          })()}
        </div>{/* end canvas */}
      </div>{/* end canvas area */}

      {/* Trash modal */}
      {showTrash && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 16, padding: 26, width: 380, maxWidth: "90vw" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: text }}>🗑 Lixeira de Funis</div>
              <button onClick={() => setShowTrash(false)} style={{ background: "transparent", border: "none", color: muted, cursor: "pointer", fontSize: 20 }}>×</button>
            </div>
            {trash.length === 0 ? <div style={{ color: muted, textAlign: "center", padding: 20 }}>Vazia</div>
              : trash.map((t, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${border}` }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: text }}>{t.title}</div>
                    <div style={{ fontSize: 11, color: muted }}>{new Date(t.deletedAt).toLocaleDateString("pt-BR")}</div>
                  </div>
                </div>
              ))
            }
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Classes Module ───────────────────────────────────────────────────────────
function ClassesModule({ user, theme }) {
  const SK_T = `kc_teach_${user.email}`;
  const SK_L = `kc_learn_${user.email}`;
  const TK = `kc_classes_trash_${user.email}`;
  const [tab, setTab] = useState("teach");
  const [teaches, setTeaches] = useState(() => S.get(SK_T) || []);
  const [learns, setLearns] = useState(() => S.get(SK_L) || []);
  const [active, setActive] = useState(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [teacher, setTeacher] = useState("");
  const [saved, setSaved] = useState(false);

  const gold = theme === "dark" ? GOLD : BLUE_ACCENT;
  const bg = theme === "dark" ? DARK_BG : LIGHT_BG;
  const card = theme === "dark" ? DARK_CARD : WHITE;
  const border = theme === "dark" ? DARK_BORDER : "#C8D8FF";
  const text = theme === "dark" ? "#F0E8D0" : "#111827";
  const muted = theme === "dark" ? "#888" : "#6B7280";

  const items = tab === "teach" ? teaches : learns;
  const setItems = tab === "teach" ? setTeaches : setLearns;
  const SK = tab === "teach" ? SK_T : SK_L;

  const save = () => {
    const item = { id: active || Date.now(), title: title || "Sem título", content, teacher, updatedAt: Date.now() };
    const list = active ? items.map(i => i.id === active ? item : i) : [...items, item];
    setItems(list); S.set(SK, list); setActive(item.id);
    setSaved(true); setTimeout(() => setSaved(false), 2000);
  };

  const newItem = () => { setActive(null); setTitle(""); setContent(""); setTeacher(""); };

  const deleteItem = (id) => {
    const item = items.find(i => i.id === id);
    const trash = (S.get(TK) || []).slice(-9);
    S.set(TK, [...trash, { ...item, tab, deletedAt: Date.now() }]);
    const list = items.filter(i => i.id !== id);
    setItems(list); S.set(SK, list);
    if (active === id) newItem();
  };

  const openItem = (it) => { setActive(it.id); setTitle(it.title); setContent(it.content); setTeacher(it.teacher || ""); };

  return (
    <div style={{ display: "flex", height: "100%", background: bg }}>
      {/* Sidebar */}
      <div style={{ width: 230, background: card, borderRight: `1px solid ${border}`, display: "flex", flexDirection: "column", flexShrink: 0 }}>
        {/* Tabs */}
        <div style={{ display: "flex", borderBottom: `1px solid ${border}` }}>
          {[{ id: "teach", label: "📚 Ministrar" }, { id: "learn", label: "✏️ Aprender" }].map(t => (
            <button key={t.id} onClick={() => { setTab(t.id); newItem(); }}
              style={{ flex: 1, background: tab === t.id ? (theme === "dark" ? "#1A1200" : "#EEF4FF") : "transparent", color: tab === t.id ? gold : muted, border: "none", borderBottom: `2px solid ${tab === t.id ? gold : "transparent"}`, padding: "12px 6px", cursor: "pointer", fontSize: 11, fontWeight: 700 }}>
              {t.label}
            </button>
          ))}
        </div>
        <div style={{ padding: "12px 10px", borderBottom: `1px solid ${border}` }}>
          <button onClick={newItem} style={{ width: "100%", background: gold, color: theme === "dark" ? "#000" : "#fff", border: "none", borderRadius: 7, padding: "9px 0", cursor: "pointer", fontWeight: 700, fontSize: 12 }}>
            {tab === "teach" ? "+ Novo Módulo" : "+ Nova Anotação"}
          </button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: 8 }}>
          {items.map(it => (
            <div key={it.id} onClick={() => openItem(it)}
              style={{ padding: "9px 10px", borderRadius: 7, marginBottom: 3, background: active === it.id ? (theme === "dark" ? "#1A1200" : "#EEF4FF") : "transparent", border: `1px solid ${active === it.id ? gold : "transparent"}`, cursor: "pointer", position: "relative" }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: text, paddingRight: 20, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{it.title || "Sem título"}</div>
              {it.teacher && <div style={{ fontSize: 11, color: gold }}>Prof: {it.teacher}</div>}
              <div style={{ fontSize: 11, color: muted }}>{new Date(it.updatedAt).toLocaleDateString("pt-BR")}</div>
              <button onClick={(e) => { e.stopPropagation(); deleteItem(it.id); }} style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "#E05555", cursor: "pointer", fontSize: 14 }}>🗑</button>
            </div>
          ))}
          {items.length === 0 && <div style={{ color: muted, fontSize: 13, textAlign: "center", marginTop: 20, padding: "0 10px" }}>{tab === "teach" ? "Crie seus módulos de aula" : "Anote o que está aprendendo"}</div>}
        </div>
      </div>

      {/* Editor */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "10px 18px", background: card, borderBottom: `1px solid ${border}`, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder={tab === "teach" ? "Título do módulo..." : "Título da anotação..."}
            style={{ flex: 1, minWidth: 150, background: theme === "dark" ? "#0D0D0D" : "#F9FAFF", border: `1px solid ${border}`, color: text, borderRadius: 7, padding: "8px 12px", fontSize: 13, outline: "none" }} />
          {tab === "learn" && (
            <input value={teacher} onChange={e => setTeacher(e.target.value)} placeholder="Professor / Curso..."
              style={{ width: 180, background: theme === "dark" ? "#0D0D0D" : "#F9FAFF", border: `1px solid ${border}`, color: text, borderRadius: 7, padding: "8px 12px", fontSize: 13, outline: "none" }} />
          )}
          <Timer theme={theme} />
          <button onClick={save} style={{ background: gold, color: theme === "dark" ? "#000" : "#fff", border: "none", borderRadius: 7, padding: "8px 18px", fontWeight: 700, cursor: "pointer", fontSize: 13 }}>{saved ? "✓ Salvo!" : "💾 Salvar"}</button>
        </div>
        <div style={{ flex: 1, overflow: "hidden" }}>
          <RichEditor content={content} onChange={setContent} theme={theme}
            placeholder={tab === "teach" ? "Escreva o conteúdo da sua aula... estruture seus módulos aqui." : "Escreva o que você aprendeu hoje... suas anotações da aula."} />
        </div>
      </div>
    </div>
  );
}

// ─── Creatives Module (placeholder for AI/image ideation) ─────────────────────
function CreativesModule({ user, theme }) {
  const SK = `kc_creatives_${user.email}`;
  const TK = `kc_creatives_trash_${user.email}`;
  const [creatives, setCreatives] = useState(() => S.get(SK) || []);
  const [active, setActive] = useState(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [type, setType] = useState("anuncio");
  const [saved, setSaved] = useState(false);

  const gold = theme === "dark" ? GOLD : BLUE_ACCENT;
  const bg = theme === "dark" ? DARK_BG : LIGHT_BG;
  const card = theme === "dark" ? DARK_CARD : WHITE;
  const border = theme === "dark" ? DARK_BORDER : "#C8D8FF";
  const text = theme === "dark" ? "#F0E8D0" : "#111827";
  const muted = theme === "dark" ? "#888" : "#6B7280";

  const TYPES = ["anuncio", "post", "email", "reels", "story", "carrossel"];
  const ICONS = { anuncio: "📢", post: "🖼", email: "📧", reels: "🎬", story: "📱", carrossel: "🎠" };

  const save = () => {
    const item = { id: active || Date.now(), title: title || "Sem título", content, type, updatedAt: Date.now() };
    const list = active ? creatives.map(c => c.id === active ? item : c) : [...creatives, item];
    setCreatives(list); S.set(SK, list); setActive(item.id);
    setSaved(true); setTimeout(() => setSaved(false), 2000);
  };

  const newCreative = () => { setActive(null); setTitle(""); setContent(""); setType("anuncio"); };

  const deleteCreative = (id) => {
    const item = creatives.find(c => c.id === id);
    const trash = (S.get(TK) || []).slice(-9);
    S.set(TK, [...trash, { ...item, deletedAt: Date.now() }]);
    const list = creatives.filter(c => c.id !== id);
    setCreatives(list); S.set(SK, list);
    if (active === id) newCreative();
  };

  const openCreative = (c) => { setActive(c.id); setTitle(c.title); setContent(c.content); setType(c.type); };

  return (
    <div style={{ display: "flex", height: "100%", background: bg }}>
      <div style={{ width: 230, background: card, borderRight: `1px solid ${border}`, display: "flex", flexDirection: "column", flexShrink: 0 }}>
        <div style={{ padding: "14px 12px", borderBottom: `1px solid ${border}` }}>
          <button onClick={newCreative} style={{ width: "100%", background: gold, color: theme === "dark" ? "#000" : "#fff", border: "none", borderRadius: 8, padding: "9px 0", cursor: "pointer", fontWeight: 700, fontSize: 13 }}>+ Novo Criativo</button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: 8 }}>
          {creatives.map(c => (
            <div key={c.id} onClick={() => openCreative(c)}
              style={{ padding: "9px 10px", borderRadius: 7, marginBottom: 3, background: active === c.id ? (theme === "dark" ? "#1A1200" : "#EEF4FF") : "transparent", border: `1px solid ${active === c.id ? gold : "transparent"}`, cursor: "pointer", position: "relative" }}>
              <div style={{ fontSize: 10, color: gold, marginBottom: 2, letterSpacing: 1, textTransform: "uppercase" }}>{c.type}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: text, paddingRight: 20, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{c.title}</div>
              <div style={{ fontSize: 11, color: muted }}>{new Date(c.updatedAt).toLocaleDateString("pt-BR")}</div>
              <button onClick={(e) => { e.stopPropagation(); deleteCreative(c.id); }} style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "#E05555", cursor: "pointer", fontSize: 14 }}>🗑</button>
            </div>
          ))}
          {creatives.length === 0 && <div style={{ color: muted, fontSize: 13, textAlign: "center", marginTop: 20, padding: "0 10px" }}>Crie seu primeiro criativo</div>}
        </div>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "10px 18px", background: card, borderBottom: `1px solid ${border}`, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {TYPES.map(t => (
              <button key={t} onClick={() => setType(t)} style={{ background: type === t ? gold : "transparent", color: type === t ? (theme === "dark" ? "#000" : "#fff") : muted, border: `1px solid ${type === t ? gold : border}`, borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 11, fontWeight: 700 }}>
                {ICONS[t]} {t}
              </button>
            ))}
          </div>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Título do criativo..."
            style={{ flex: 1, minWidth: 150, background: theme === "dark" ? "#0D0D0D" : "#F9FAFF", border: `1px solid ${border}`, color: text, borderRadius: 7, padding: "8px 12px", fontSize: 13, outline: "none" }} />
          <Timer theme={theme} />
          <button onClick={save} style={{ background: gold, color: theme === "dark" ? "#000" : "#fff", border: "none", borderRadius: 7, padding: "8px 18px", fontWeight: 700, cursor: "pointer", fontSize: 13 }}>{saved ? "✓ Salvo!" : "💾 Salvar"}</button>
        </div>
        <div style={{ flex: 1, overflow: "hidden" }}>
          <RichEditor content={content} onChange={setContent} theme={theme} placeholder="Descreva ou escreva o conteúdo do seu criativo..." />
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function Dashboard({ user, theme, onNav }) {
  const gold = theme === "dark" ? GOLD : BLUE_ACCENT;
  const greenAcc = theme === "dark" ? GOLD_LIGHT : GREEN_ACCENT;
  const bg = theme === "dark" ? DARK_BG : LIGHT_BG;
  const card = theme === "dark" ? DARK_CARD : WHITE;
  const border = theme === "dark" ? DARK_BORDER : "#C8D8FF";
  const text = theme === "dark" ? "#F0E8D0" : "#111827";
  const muted = theme === "dark" ? "#666" : "#9CA3AF";

  const copies = (S.get(`kc_copies_${user.email}`) || []).length;
  const funnels = (S.get(`kc_funnels_${user.email}`) || []).length;
  const teaches = (S.get(`kc_teach_${user.email}`) || []).length;
  const creatives = (S.get(`kc_creatives_${user.email}`) || []).length;

  const MODULES = [
    { key: "copy",     label: "Copys",     desc: "Escreva e edite suas copies com estilo profissional", stat: copies,    color: theme === "dark" ? "#C9A84C" : "#1A6FD4" },
    { key: "creative", label: "Criativos", desc: "Crie briefings e ideias para seus criativos",         stat: creatives, color: theme === "dark" ? "#E8C96A" : "#2563EB" },
    { key: "funnel",   label: "Funis",     desc: "Monte fluxos visuais de funis de venda",              stat: funnels,   color: theme === "dark" ? "#8B6914" : "#16A34A" },
    { key: "classes",  label: "Aulas",     desc: "Prepare aulas e anote aprendizados",                  stat: teaches,   color: theme === "dark" ? "#C9A84C" : "#7C3AED" },
  ];

  const MODULE_ICON = {
    copy: (c) => <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M4 6h16M4 10h12M4 14h8M4 18h10" stroke={c} strokeWidth="1.6" strokeLinecap="round"/></svg>,
    creative: (c) => <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4" stroke={c} strokeWidth="1.6"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5.64 5.64l1.41 1.41M16.95 16.95l1.41 1.41M5.64 18.36l1.41-1.41M16.95 7.05l1.41-1.41" stroke={c} strokeWidth="1.6" strokeLinecap="round"/></svg>,
    funnel: (c) => <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="5" height="3" rx="1" stroke={c} strokeWidth="1.5"/><rect x="9.5" y="10.5" width="5" height="3" rx="1" stroke={c} strokeWidth="1.5"/><rect x="16" y="17" width="5" height="3" rx="1" stroke={c} strokeWidth="1.5"/><path d="M8 5.5h1.5M14.5 12H16M5.5 7v3.5h4" stroke={c} strokeWidth="1.3" strokeLinecap="round"/><path d="M12 13.5v3.5h4" stroke={c} strokeWidth="1.3" strokeLinecap="round"/></svg>,
    classes: (c) => <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M4 19.5A2.5 2.5 0 016.5 17H20" stroke={c} strokeWidth="1.6" strokeLinecap="round"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" stroke={c} strokeWidth="1.6"/><path d="M8 7h8M8 11h6" stroke={c} strokeWidth="1.4" strokeLinecap="round"/></svg>,
  };

  const firstName = user.name.split(" ")[0];
  const honorific = "Senhor(a)";

  return (
    <div style={{ padding: "40px 32px", background: bg, minHeight: "100%", overflowY: "auto" }}>
      {/* Hero */}
      <div style={{ marginBottom: 48, textAlign: "center" }}>
        <div style={{
          fontSize: "clamp(28px, 5vw, 52px)", fontWeight: 900, fontFamily: "Georgia, serif",
          lineHeight: 1.2, marginBottom: 8,
          background: theme === "dark"
            ? `linear-gradient(135deg, ${GOLD} 0%, ${GOLD_LIGHT} 50%, ${GOLD_DARK} 100%)`
            : `linear-gradient(135deg, ${BLUE_ACCENT} 0%, ${GREEN_ACCENT} 100%)`,
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          backgroundClip: "text"
        }}>
          Olá {honorific} {firstName},
        </div>
        <div style={{
          fontSize: "clamp(18px, 3vw, 28px)", color: muted, fontFamily: "Georgia, serif",
          fontStyle: "italic", letterSpacing: 1
        }}>
          que suas ideias sejam grandiosas!
        </div>
        <div style={{ width: 80, height: 2, background: gold, margin: "20px auto 0", borderRadius: 1, opacity: 0.6 }} />
      </div>

      {/* Stats row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 12, marginBottom: 36 }}>
        {MODULES.map(m => (
          <div key={m.key} style={{ background: card, border: `1px solid ${border}`, borderRadius: 12, padding: "18px 14px", textAlign: "center" }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}>{MODULE_ICON[m.key](m.color)}</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: m.color, fontFamily: "Georgia, serif" }}>{m.stat}</div>
            <div style={{ fontSize: 11, color: muted, letterSpacing: 1, textTransform: "uppercase", marginTop: 2 }}>{m.label}</div>
          </div>
        ))}
      </div>

      {/* Module cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 18 }}>
        {MODULES.map(m => (
          <button key={m.key} onClick={() => onNav(m.key)}
            style={{
              background: card, border: `1px solid ${border}`, borderRadius: 14, padding: "26px 24px",
              textAlign: "left", cursor: "pointer", transition: "border-color 0.18s, transform 0.18s",
              display: "flex", flexDirection: "column", gap: 12
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = m.color; e.currentTarget.style.transform = "translateY(-2px)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = border; e.currentTarget.style.transform = "translateY(0)"; }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: m.color + "18", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {MODULE_ICON[m.key](m.color)}
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: text, letterSpacing: 0.3, marginBottom: 4 }}>{m.label}</div>
              <div style={{ fontSize: 13, color: muted, lineHeight: 1.6 }}>{m.desc}</div>
            </div>
            <div style={{ fontSize: 12, color: m.color, fontWeight: 700, letterSpacing: 0.5, marginTop: 2 }}>Abrir módulo →</div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function KingCopyHacker() {
  const [user, setUser] = useState(() => S.get("kc_session"));
  const [nav, setNav] = useState("home");
  const [theme, setTheme] = useState(() => S.get("kc_theme") || "dark");

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next); S.set("kc_theme", next);
  };

  const logout = () => { S.del("kc_session"); setUser(null); setNav("home"); };

  const gold = theme === "dark" ? GOLD : BLUE_ACCENT;
  const bg = theme === "dark" ? DARK_BG : LIGHT_BG;
  const sidebar = theme === "dark" ? DARK_SURFACE : "#1E3A5F";
  const text = theme === "dark" ? "#F0E8D0" : "#111827";
  const muted = theme === "dark" ? "#666" : "#9CA3AF";
  const border = theme === "dark" ? DARK_BORDER : "#0033AA22";

  if (!user) return <AuthScreen onAuth={setUser} />;

  // SVG icons for nav (no emojis)
  const NAV_ICONS = {
    home:     (c) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M3 12L12 4l9 8M5 10v9a1 1 0 001 1h4v-5h4v5h4a1 1 0 001-1v-9" stroke={c} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>,
    copy:     (c) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M4 6h16M4 10h12M4 14h8M4 18h10" stroke={c} strokeWidth="1.6" strokeLinecap="round"/></svg>,
    creative: (c) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4" stroke={c} strokeWidth="1.5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5.64 5.64l1.41 1.41M16.95 16.95l1.41 1.41M5.64 18.36l1.41-1.41M16.95 7.05l1.41-1.41" stroke={c} strokeWidth="1.5" strokeLinecap="round"/></svg>,
    funnel:   (c) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="5" height="3" rx="1" stroke={c} strokeWidth="1.4"/><rect x="9.5" y="10.5" width="5" height="3" rx="1" stroke={c} strokeWidth="1.4"/><rect x="16" y="17" width="5" height="3" rx="1" stroke={c} strokeWidth="1.4"/><path d="M8 5.5h1.5M14.5 12H16M5.5 7v3.5h4M12 13.5v3.5h4" stroke={c} strokeWidth="1.2" strokeLinecap="round"/></svg>,
    classes:  (c) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M4 19.5A2.5 2.5 0 016.5 17H20" stroke={c} strokeWidth="1.5" strokeLinecap="round"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" stroke={c} strokeWidth="1.5"/><path d="M8 7h8M8 11h6" stroke={c} strokeWidth="1.3" strokeLinecap="round"/></svg>,
  };

  const NAV_ITEMS = [
    { key: "home",     label: "Início" },
    { key: "copy",     label: "Copys" },
    { key: "creative", label: "Criativos" },
    { key: "funnel",   label: "Funis" },
    { key: "classes",  label: "Aulas" },
  ];

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden", background: bg, fontFamily: "'Inter', system-ui, sans-serif" }}>
      {/* Sidebar */}
      <div style={{ width: 200, background: sidebar, display: "flex", flexDirection: "column", flexShrink: 0, borderRight: `1px solid ${theme === "dark" ? "#1A1400" : "#0033AA22"}` }}>
        {/* Logo */}
        <div style={{ padding: "22px 18px 18px", borderBottom: `1px solid ${theme === "dark" ? "#1A1400" : "#0033AA18"}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
            <svg width="18" height="14" viewBox="0 0 28 22" fill="none">
              <path d="M2 18L6 6L14 13L22 6L26 18H2Z" stroke={gold} strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
              <path d="M2 18H26" stroke={gold} strokeWidth="1.5" strokeLinecap="round"/>
              <circle cx="2" cy="6" r="2" fill={gold}/>
              <circle cx="14" cy="4" r="2" fill={gold}/>
              <circle cx="26" cy="6" r="2" fill={gold}/>
            </svg>
            <div style={{ fontSize: 13, fontWeight: 900, color: gold, letterSpacing: 2, fontFamily: "Georgia, serif" }}>KING</div>
          </div>
          <div style={{ fontSize: 9, color: theme === "dark" ? "#3A3020" : "#7A99CC", letterSpacing: 4, textTransform: "uppercase" }}>COPYHACKER</div>
        </div>

        {/* Nav */}
        <div style={{ flex: 1, padding: "10px 8px" }}>
          {NAV_ITEMS.map(item => {
            const active_nav = nav === item.key;
            const ic = active_nav ? gold : (theme === "dark" ? "#555" : "#7A99CC");
            return (
              <button key={item.key} onClick={() => setNav(item.key)}
                style={{
                  display: "flex", alignItems: "center", gap: 9, width: "100%",
                  background: active_nav ? (theme === "dark" ? "#1A1200" : "#DDEEFF") : "transparent",
                  color: active_nav ? gold : (theme === "dark" ? "#666" : "#7A99CC"),
                  border: `1px solid ${active_nav ? (theme === "dark" ? GOLD_DARK : BLUE_ACCENT + "44") : "transparent"}`,
                  borderRadius: 7, padding: "9px 10px", cursor: "pointer", fontSize: 13,
                  fontWeight: active_nav ? 700 : 400, textAlign: "left", marginBottom: 2,
                  transition: "all 0.15s", letterSpacing: 0.2
                }}>
                {NAV_ICONS[item.key](ic)}
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Bottom actions */}
        <div style={{ padding: "10px 8px", borderTop: `1px solid ${theme === "dark" ? "#1A1400" : "#0033AA18"}` }}>
          <button onClick={toggleTheme}
            style={{ width: "100%", background: "transparent", color: theme === "dark" ? "#444" : "#7A99CC", border: `1px solid ${theme === "dark" ? "#1A1400" : "#0033AA22"}`, borderRadius: 6, padding: "8px 0", cursor: "pointer", fontSize: 11, marginBottom: 6, letterSpacing: 0.3 }}>
            {theme === "dark" ? "Modo Claro" : "Modo Escuro"}
          </button>
          <div style={{ fontSize: 11, color: theme === "dark" ? "#333" : "#7A99CC", textAlign: "center", marginBottom: 6, padding: "0 4px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {user.name}
          </div>
          <button onClick={logout}
            style={{ width: "100%", background: "transparent", color: "#994444", border: "1px solid #33111133", borderRadius: 6, padding: "8px 0", cursor: "pointer", fontSize: 11, letterSpacing: 0.3 }}>
            Sair
          </button>
        </div>
      </div>

      {/* Main content */}
      <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
        {/* Top bar */}
        <div style={{ padding: "10px 22px", background: theme === "dark" ? DARK_CARD : WHITE, borderBottom: `1px solid ${border}`, display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: text, letterSpacing: 0.5, textTransform: "uppercase" }}>
            {NAV_ITEMS.find(n => n.key === nav)?.label}
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ fontSize: 12, color: muted }}>Bem-vindo, <span style={{ color: gold, fontWeight: 700 }}>{user.name.split(" ")[0]}</span></div>
        </div>

        {/* Page content */}
        <div style={{ flex: 1, overflow: "hidden" }}>
          {nav === "home" && <Dashboard user={user} theme={theme} onNav={setNav} />}
          {nav === "copy" && <CopyModule user={user} theme={theme} />}
          {nav === "creative" && <CreativesModule user={user} theme={theme} />}
          {nav === "funnel" && <FunnelModule user={user} theme={theme} />}
          {nav === "classes" && <ClassesModule user={user} theme={theme} />}
        </div>
      </div>
    </div>
  );
}
