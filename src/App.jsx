import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Plus, Search, Phone, Package, X, Pencil, Trash2, ChevronDown, KeyRound } from "lucide-react";

const STATUS = {
  not_ordered: { label: "ຍັງບໍ່ທັນສັ່ງ", color: "#6b7280", tint: "#f1f2f4" },
  ordered: { label: "ສັ່ງແລ້ວ ລໍຖ້າສິນຄ້າ", color: "#b8781f", tint: "#fdf1de" },
  shipping: { label: "ກຳລັງຈັດສົ່ງ", color: "#2f6fb0", tint: "#e8f1fb" },
  delivered: { label: "ຈັດສົ່ງແລ້ວ", color: "#2e9e5b", tint: "#e7f8ee" },
};
const STATUS_ORDER = ["not_ordered", "ordered", "shipping", "delivered"];

function useFonts() {
  useEffect(() => {
    const id = "aura-board-fonts";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Noto+Sans+Lao:wght@400;500;600;700&display=swap";
    document.head.appendChild(link);
  }, []);
}

function emptyForm() {
  return {
    id: null,
    name: "",
    phone: "",
    product: "",
    status: "not_ordered",
    total: "",
    deposit: "",
    orderDate: "",
    address: "",
    tracking: "",
    notes: "",
  };
}

function KeycapMark({ size = 30 }) {
  return (
    <svg width={size} height={size * 0.86} viewBox="0 0 40 34" fill="none">
      <defs>
        <linearGradient id="kc-face" x1="0" y1="0" x2="40" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5b6373" />
          <stop offset="1" stopColor="#2a2d35" />
        </linearGradient>
        <linearGradient id="kc-side" x1="0" y1="0" x2="0" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3a3f4a" />
          <stop offset="1" stopColor="#1c1e24" />
        </linearGradient>
      </defs>
      <path d="M20 2 L36 11 L36 21 L20 32 L4 21 L4 11 Z" fill="url(#kc-side)" />
      <path d="M20 2 L36 11 L20 20 L4 11 Z" fill="url(#kc-face)" stroke="#6b7384" strokeWidth="0.6" />
      <text x="20" y="14.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#f2f3f5" fontFamily="Space Grotesk, sans-serif">A</text>
    </svg>
  );
}

function StatusPill({ status, size = "md" }) {
  const s = STATUS[status];
  const pad = size === "sm" ? "3px 9px" : "5px 12px";
  const fs = size === "sm" ? 11 : 12.5;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: pad,
        fontSize: fs,
        fontWeight: 600,
        borderRadius: 999,
        color: s.color,
        background: s.tint,
        border: `1px solid ${s.color}33`,
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: 999, background: s.color }} />
      {s.label}
    </span>
  );
}

function money(n) {
  const v = Number(n) || 0;
  return v.toLocaleString("en-US");
}

export default function AuraBoardCRM() {
  useFonts();
  const [customers, setCustomers] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("aura-board-customers");
      if (raw) setCustomers(JSON.parse(raw));
    } catch (e) {
      // no data yet
    } finally {
      setLoaded(true);
    }
  }, []);

  const persist = useCallback((list) => {
    try {
      window.localStorage.setItem("aura-board-customers", JSON.stringify(list));
    } catch (e) {
      setSaveError("ບັນທຶກບໍ່ສຳເລັດ, ລອງໃໝ່ອີກຄັ້ງ");
      setTimeout(() => setSaveError(""), 3000);
    }
  }, []);

  const openAdd = () => {
    setForm(emptyForm());
    setModalOpen(true);
  };
  const openEdit = (c) => {
    setForm({ ...c });
    setModalOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) return;
    let next;
    if (form.id) {
      next = customers.map((c) => (c.id === form.id ? { ...form } : c));
    } else {
      next = [{ ...form, id: Date.now().toString(36) }, ...customers];
    }
    setCustomers(next);
    persist(next);
    setModalOpen(false);
  };

  const handleDelete = (id) => {
    const next = customers.filter((c) => c.id !== id);
    setCustomers(next);
    persist(next);
    setConfirmDelete(null);
  };

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      if (filter !== "all" && c.status !== filter) return false;
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        (c.phone || "").includes(q) ||
        (c.product || "").toLowerCase().includes(q)
      );
    });
  }, [customers, query, filter]);

  const stats = useMemo(() => {
    const totalDeposit = customers.reduce((s, c) => s + (Number(c.deposit) || 0), 0);
    const totalOutstanding = customers.reduce(
      (s, c) => s + Math.max((Number(c.total) || 0) - (Number(c.deposit) || 0), 0),
      0
    );
    const counts = STATUS_ORDER.reduce((acc, k) => {
      acc[k] = customers.filter((c) => c.status === k).length;
      return acc;
    }, {});
    return { totalDeposit, totalOutstanding, counts, total: customers.length };
  }, [customers]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg,#ffffff 0%,#fafafa 100%)",
        color: "#1a1d24",
        fontFamily: "'Noto Sans Lao', sans-serif",
        paddingBottom: 40,
      }}
    >
      {/* Header */}
      <div style={{ padding: "28px 20px 18px", maxWidth: 880, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <KeycapMark />
          <div>
            <div
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontWeight: 700,
                fontSize: 22,
                letterSpacing: 0.5,
                lineHeight: 1,
                color: "#1a1d24",
              }}
            >
              AURA <span style={{ color: "#8b93a1", fontWeight: 500 }}>BOARD</span>
            </div>
            <div style={{ fontSize: 12.5, color: "#8b93a1", marginTop: 3 }}>ລະບົບຈັດການລູກຄ້າ ແລະ ສະຖານະການສັ່ງຊື້</div>
          </div>
        </div>

        {/* Stats */}
        <div
          style={{
            marginTop: 22,
            display: "grid",
            gridTemplateColumns: "repeat(2, 1fr)",
            gap: 10,
          }}
        >
          <StatCard label="ລູກຄ້າທັງໝົດ" value={stats.total} sub={`${stats.counts.shipping || 0} ກຳລັງຈັດສົ່ງ`} />
          <StatCard
            label="ຍອດມັດຈຳສະສົມ"
            value={`₭${money(stats.totalDeposit)}`}
            sub={`ຄ້າງຮັບ ₭${money(stats.totalOutstanding)}`}
          />
        </div>

        {/* Status chips summary */}
        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          {STATUS_ORDER.map((k) => (
            <button
              key={k}
              onClick={() => setFilter(filter === k ? "all" : k)}
              style={{
                background: "none",
                border: "none",
                padding: 0,
                cursor: "pointer",
                opacity: filter === "all" || filter === k ? 1 : 0.4,
                transition: "opacity 0.15s",
              }}
            >
              <StatusPill status={k} size="sm" />
              <span style={{ fontSize: 11, color: "#9aa1ab", marginLeft: 5 }}>{stats.counts[k]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Search + Add */}
      <div style={{ maxWidth: 880, margin: "0 auto", padding: "0 20px" }}>
        <div style={{ display: "flex", gap: 8 }}>
          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#f4f4f6",
              border: "1px solid #e4e4e8",
              borderRadius: 12,
              padding: "10px 12px",
            }}
          >
            <Search size={16} color="#9aa1ab" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ຄົ້ນຫາຊື່, ເບີໂທ, ສິນຄ້າ..."
              style={{
                background: "none",
                border: "none",
                outline: "none",
                color: "#1a1d24",
                fontSize: 14,
                width: "100%",
                fontFamily: "'Noto Sans Lao', sans-serif",
              }}
            />
          </div>
          <button
            onClick={openAdd}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "linear-gradient(180deg,#3a4152,#22252d)",
              border: "1px solid #3a4152",
              color: "#fff",
              borderRadius: 12,
              padding: "0 16px",
              fontWeight: 600,
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            <Plus size={17} /> ເພີ່ມ
          </button>
        </div>
      </div>

      {/* List */}
      <div style={{ maxWidth: 880, margin: "0 auto", padding: "18px 20px 0" }}>
        {!loaded ? (
          <div style={{ textAlign: "center", color: "#9aa1ab", padding: 40, fontSize: 14 }}>ກຳລັງໂຫຼດ...</div>
        ) : filtered.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              color: "#9aa1ab",
              padding: "48px 20px",
              border: "1px dashed #e4e4e8",
              borderRadius: 14,
              fontSize: 14,
            }}
          >
            {customers.length === 0 ? (
              <>
                <KeyRound size={26} style={{ margin: "0 auto 10px", opacity: 0.4 }} />
                <div>ຍັງບໍ່ມີລູກຄ້າ ກົດ "ເພີ່ມ" ເພື່ອເລີ່ມບັນທຶກ</div>
              </>
            ) : (
              "ບໍ່ພົບລາຍການທີ່ກົງກັບການຄົ້ນຫາ"
            )}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {filtered.map((c) => {
              const remaining = Math.max((Number(c.total) || 0) - (Number(c.deposit) || 0), 0);
              return (
                <div
                  key={c.id}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #ebebef",
                    borderRadius: 14,
                    padding: 14,
                    boxShadow: "0 1px 4px rgba(20,20,30,0.05)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 15.5 }}>{c.name}</div>
                      {c.phone && (
                        <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12.5, color: "#8b93a1", marginTop: 3 }}>
                          <Phone size={11} /> {c.phone}
                        </div>
                      )}
                    </div>
                    <StatusPill status={c.status} />
                  </div>

                  {c.product && (
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "#4a4f59", marginTop: 10 }}>
                      <Package size={13} color="#9aa1ab" /> {c.product}
                    </div>
                  )}

                  {(c.total || c.deposit) ? (
                    <div
                      style={{
                        display: "flex",
                        gap: 16,
                        marginTop: 10,
                        paddingTop: 10,
                        borderTop: "1px solid #f0f0f3",
                        fontSize: 12.5,
                        fontFamily: "'Space Grotesk', sans-serif",
                      }}
                    >
                      <div>
                        <div style={{ color: "#9aa1ab", fontFamily: "'Noto Sans Lao', sans-serif" }}>ມັດຈຳ</div>
                        <div style={{ color: "#2e9e5b", fontWeight: 600 }}>₭{money(c.deposit)}</div>
                      </div>
                      <div>
                        <div style={{ color: "#9aa1ab", fontFamily: "'Noto Sans Lao', sans-serif" }}>ຍອດລວມ</div>
                        <div style={{ fontWeight: 600 }}>₭{money(c.total)}</div>
                      </div>
                      <div>
                        <div style={{ color: "#9aa1ab", fontFamily: "'Noto Sans Lao', sans-serif" }}>ຍອດຄ້າງ</div>
                        <div style={{ color: remaining > 0 ? "#c2792f" : "#9aa1ab", fontWeight: 600 }}>₭{money(remaining)}</div>
                      </div>
                    </div>
                  ) : null}

                  {c.tracking && (
                    <div style={{ fontSize: 12, color: "#2f6fb0", marginTop: 8 }}>ເລກພັດສະດຸ: {c.tracking}</div>
                  )}
                  {c.notes && (
                    <div style={{ fontSize: 12, color: "#8b93a1", marginTop: 6, fontStyle: "italic" }}>{c.notes}</div>
                  )}

                  <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                    <button onClick={() => openEdit(c)} style={btnGhost}>
                      <Pencil size={13} /> ແກ້ໄຂ
                    </button>
                    <button onClick={() => setConfirmDelete(c.id)} style={{ ...btnGhost, color: "#c94f45", borderColor: "#f6dcda", background: "#fdf3f2" }}>
                      <Trash2 size={13} /> ລຶບ
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {saveError && (
        <div style={{ position: "fixed", bottom: 20, left: "50%", transform: "translateX(-50%)", background: "#fdf3f2", color: "#c94f45", border: "1px solid #f6dcda", padding: "8px 16px", borderRadius: 10, fontSize: 13 }}>
          {saveError}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(20,20,28,0.35)",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            zIndex: 50,
          }}
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#ffffff",
              border: "1px solid #ebebef",
              borderRadius: "18px 18px 0 0",
              width: "100%",
              maxWidth: 880,
              maxHeight: "88vh",
              overflowY: "auto",
              padding: "18px 20px 28px",
              boxShadow: "0 -8px 30px rgba(20,20,30,0.15)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div style={{ fontWeight: 700, fontSize: 17, fontFamily: "'Space Grotesk', sans-serif" }}>
                {form.id ? "ແກ້ໄຂລູກຄ້າ" : "ເພີ່ມລູກຄ້າໃໝ່"}
              </div>
              <button onClick={() => setModalOpen(false)} style={{ background: "none", border: "none", color: "#8b93a1", cursor: "pointer" }}>
                <X size={20} />
              </button>
            </div>

            <Field label="ຊື່ລູກຄ້າ *">
              <input style={inputStyle} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="ເຊັ່ນ: ທ່ານອາລີວ" />
            </Field>
            <Field label="ເບີໂທລະສັບ">
              <input style={inputStyle} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="020 xx xxx xxx" />
            </Field>
            <Field label="ສິນຄ້າທີ່ສັ່ງ">
              <input style={inputStyle} value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} placeholder="ເຊັ່ນ: Aura Board V2 - ສີເທົາໂລຫະ" />
            </Field>

            <Field label="ສະຖານະ">
              <div style={{ position: "relative" }}>
                <select
                  style={{ ...inputStyle, appearance: "none", cursor: "pointer" }}
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  {STATUS_ORDER.map((k) => (
                    <option key={k} value={k}>
                      {STATUS[k].label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} color="#9aa1ab" style={{ position: "absolute", right: 12, top: 13, pointerEvents: "none" }} />
              </div>
            </Field>

            <div style={{ display: "flex", gap: 10 }}>
              <Field label="ຍອດລວມ (ກີບ)" style={{ flex: 1 }}>
                <input type="number" style={inputStyle} value={form.total} onChange={(e) => setForm({ ...form, total: e.target.value })} placeholder="0" />
              </Field>
              <Field label="ມັດຈຳແລ້ວ (ກີບ)" style={{ flex: 1 }}>
                <input type="number" style={inputStyle} value={form.deposit} onChange={(e) => setForm({ ...form, deposit: e.target.value })} placeholder="0" />
              </Field>
            </div>

            <Field label="ວັນທີ່ສັ່ງຊື້">
              <input type="date" style={inputStyle} value={form.orderDate} onChange={(e) => setForm({ ...form, orderDate: e.target.value })} />
            </Field>
            <Field label="ທີ່ຢູ່ຈັດສົ່ງ">
              <textarea style={{ ...inputStyle, minHeight: 60, resize: "vertical" }} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="ທີ່ຢູ່ສຳລັບຈັດສົ່ງພັດສະດຸ" />
            </Field>
            <Field label="ເລກພັດສະດຸ (ຖ້າມີ)">
              <input style={inputStyle} value={form.tracking} onChange={(e) => setForm({ ...form, tracking: e.target.value })} placeholder="ເລກຕິດຕາມພັດສະດຸ" />
            </Field>
            <Field label="ໝາຍເຫດ">
              <textarea style={{ ...inputStyle, minHeight: 50, resize: "vertical" }} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="ເຊັ່ນ: ຂໍປ່ຽນສີ, ດ່ວນ" />
            </Field>

            <button
              onClick={handleSave}
              disabled={!form.name.trim()}
              style={{
                width: "100%",
                marginTop: 8,
                padding: "13px 0",
                borderRadius: 12,
                border: "1px solid #3a4152",
                background: form.name.trim() ? "linear-gradient(180deg,#4a5162,#22252d)" : "#f1f1f4",
                color: form.name.trim() ? "#fff" : "#b5b8c0",
                fontWeight: 700,
                fontSize: 14.5,
                cursor: form.name.trim() ? "pointer" : "not-allowed",
                fontFamily: "'Noto Sans Lao', sans-serif",
              }}
            >
              {form.id ? "ບັນທຶກການແກ້ໄຂ" : "ບັນທຶກລູກຄ້າ"}
            </button>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {confirmDelete && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(20,20,28,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60, padding: 24 }}
          onClick={() => setConfirmDelete(null)}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#ffffff", border: "1px solid #ebebef", borderRadius: 14, padding: 20, maxWidth: 320, width: "100%", boxShadow: "0 8px 30px rgba(20,20,30,0.15)" }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>ລຶບລາຍການນີ້?</div>
            <div style={{ fontSize: 13, color: "#8b93a1", marginBottom: 16 }}>ຂໍ້ມູນລູກຄ້າຈະຖືກລຶບຖາວອນ, ບໍ່ສາມາດກູ້ຄືນໄດ້</div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setConfirmDelete(null)} style={{ ...btnGhost, flex: 1, justifyContent: "center" }}>ຍົກເລີກ</button>
              <button onClick={() => handleDelete(confirmDelete)} style={{ flex: 1, background: "#c94f45", border: "none", color: "#fff", borderRadius: 10, fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
                ລຶບ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, sub }) {
  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #ebebef",
        borderRadius: 14,
        padding: "12px 14px",
        boxShadow: "0 1px 4px rgba(20,20,30,0.05)",
      }}
    >
      <div style={{ fontSize: 11.5, color: "#8b93a1" }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 700, marginTop: 2, fontFamily: "'Space Grotesk', sans-serif" }}>{value}</div>
      <div style={{ fontSize: 11, color: "#b0b4bc", marginTop: 2 }}>{sub}</div>
    </div>
  );
}

function Field({ label, children, style }) {
  return (
    <div style={{ marginBottom: 12, ...style }}>
      <div style={{ fontSize: 12.5, color: "#8b93a1", marginBottom: 5, fontWeight: 500 }}>{label}</div>
      {children}
    </div>
  );
}

const inputStyle = {
  width: "100%",
  background: "#ffffff",
  border: "1px solid #dcdce2",
  borderRadius: 10,
  padding: "11px 12px",
  color: "#1a1d24",
  fontSize: 14,
  outline: "none",
  fontFamily: "'Noto Sans Lao', sans-serif",
  boxSizing: "border-box",
};

const btnGhost = {
  display: "flex",
  alignItems: "center",
  gap: 5,
  background: "#f4f4f6",
  border: "1px solid #e4e4e8",
  color: "#4a4f59",
  borderRadius: 9,
  padding: "7px 12px",
  fontSize: 12.5,
  fontWeight: 500,
  cursor: "pointer",
};
