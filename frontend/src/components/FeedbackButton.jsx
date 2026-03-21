import { useState } from "react";
import { submitFeedback } from "../utils/api";
import { COLORS, FONTS } from "../constants/theme";

const MAX_CHARS = 250;

export default function FeedbackButton({ page }) {
  const [open,    setOpen]    = useState(false);
  const [text,    setText]    = useState("");
  const [status,  setStatus]  = useState("idle"); // idle | submitting | done | error
  const [errMsg,  setErrMsg]  = useState("");

  const charsLeft = MAX_CHARS - text.length;
  const isOver    = charsLeft < 0;

  const handleOpen  = () => { setOpen(true); setStatus("idle"); setText(""); setErrMsg(""); };
  const handleClose = () => { setOpen(false); };

  const handleSubmit = async () => {
    if (!text.trim() || isOver) return;
    setStatus("submitting");
    try {
      await submitFeedback(text.trim(), page);
      setStatus("done");
      setText("");
    } catch (err) {
      setErrMsg(err.message);
      setStatus("error");
    }
  };

  return (
    <>
      {/* Floating feedback button */}
      <button
        onClick={handleOpen}
        style={{
          position: "fixed",
          bottom: 76,   // sits above the mobile bottom nav
          right: 16,
          background: COLORS.card,
          border: `1px solid ${COLORS.border}`,
          borderRadius: 20,
          padding: "8px 14px",
          display: "flex",
          alignItems: "center",
          gap: 6,
          cursor: "pointer",
          color: COLORS.muted,
          fontSize: 12,
          fontFamily: FONTS.heading,
          fontWeight: 600,
          letterSpacing: "0.06em",
          zIndex: 80,
          transition: "border-color 0.15s, color 0.15s",
          boxShadow: "0 2px 12px rgba(0,0,0,0.4)",
        }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = COLORS.accent; e.currentTarget.style.color = COLORS.accent; }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = COLORS.border; e.currentTarget.style.color = COLORS.muted; }}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
        FEEDBACK
      </button>

      {/* Modal overlay */}
      {open && (
        <>
          <div
            onClick={handleClose}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 300 }}
          />

          <div style={{
            position: "fixed",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: "min(420px, calc(100vw - 32px))",
            background: COLORS.surface,
            border: `1px solid ${COLORS.border}`,
            borderRadius: 8,
            zIndex: 301,
            overflow: "hidden",
          }}>

            {/* Modal header */}
            <div style={{ padding: "16px 20px", borderBottom: `1px solid ${COLORS.border}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <p className="heading" style={{ fontSize: 18, fontWeight: 700 }}>LEAVE FEEDBACK</p>
                <p style={{ fontSize: 12, color: COLORS.muted, marginTop: 2 }}>
                  Your thoughts help improve the platform
                </p>
              </div>
              <button
                onClick={handleClose}
                style={{ background: "transparent", border: `1px solid ${COLORS.border}`, color: COLORS.muted, width: 30, height: 30, borderRadius: 4, cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                ×
              </button>
            </div>

            {/* Modal body */}
            <div style={{ padding: "20px" }}>
              {status === "done" ? (
                <div style={{ textAlign: "center", padding: "20px 0" }}>
                  <p style={{ fontSize: 28, marginBottom: 12 }}>✓</p>
                  <p className="heading" style={{ fontSize: 18, fontWeight: 700, color: COLORS.success, marginBottom: 6 }}>
                    THANKS FOR YOUR FEEDBACK
                  </p>
                  <p style={{ fontSize: 13, color: COLORS.muted, marginBottom: 20 }}>
                    It's been submitted anonymously.
                  </p>
                  <button className="btn-ghost" style={{ fontSize: 12 }} onClick={handleClose}>
                    CLOSE
                  </button>
                </div>
              ) : (
                <>
                  <textarea
                    placeholder="Tell us what you think — bugs, suggestions, anything..."
                    value={text}
                    onChange={e => { if (e.target.value.length <= MAX_CHARS + 10) setText(e.target.value); }}
                    rows={4}
                    style={{
                      width: "100%",
                      background: COLORS.card,
                      border: `1px solid ${isOver ? COLORS.danger : COLORS.border}`,
                      borderRadius: 4,
                      color: COLORS.text,
                      padding: "10px 12px",
                      fontSize: 14,
                      fontFamily: FONTS.body,
                      resize: "none",
                      outline: "none",
                      lineHeight: 1.6,
                      transition: "border-color 0.15s",
                      marginBottom: 10,
                    }}
                    onFocus={e => { if (!isOver) e.target.style.borderColor = COLORS.accent; }}
                    onBlur={e => { e.target.style.borderColor = isOver ? COLORS.danger : COLORS.border; }}
                    autoFocus
                  />

                  {/* Char counter + submit */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{
                      fontSize: 12,
                      color: isOver ? COLORS.danger : charsLeft <= 30 ? "#CA8A04" : COLORS.muted,
                      fontFamily: FONTS.heading,
                      fontWeight: 600,
                    }}>
                      {isOver ? `${Math.abs(charsLeft)} over limit` : `${charsLeft} chars left`}
                    </span>

                    <div style={{ display: "flex", gap: 8 }}>
                      <button className="btn-ghost" style={{ fontSize: 12, padding: "7px 14px" }} onClick={handleClose}>
                        CANCEL
                      </button>
                      <button
                        className="btn-accent"
                        style={{ fontSize: 12, padding: "7px 18px" }}
                        onClick={handleSubmit}
                        disabled={!text.trim() || isOver || status === "submitting"}
                      >
                        {status === "submitting" ? "SENDING..." : "SUBMIT"}
                      </button>
                    </div>
                  </div>

                  {status === "error" && (
                    <p style={{ color: COLORS.danger, fontSize: 12, marginTop: 10 }}>{errMsg}</p>
                  )}
                </>
              )}
            </div>

          </div>
        </>
      )}
    </>
  );
}
