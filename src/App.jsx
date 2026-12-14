import React, { useMemo, useState } from "react";
import { clinicMedicineCatalog, medicineCategories } from "./medicineCatalog.js";
const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const createPatientVisit = () => ({ name: "", patientId: "", address: "", age: "", sex: "", phone: "", date: today(), bp: "", pulse: "", spo2: "", temperature: "", weight: "" });
const removePackPrice = (details = "") => details.replace(/\s*·\s*Pack total ₹[\d,.]+/i, "");
const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const getDurationDays = (duration = "") => {
  const text = String(duration).trim().toLowerCase();
  if (!text) return 1;
  const match = text.match(/(\d+(?:\.\d+)?)\s*(day|days|d|week|weeks|wk)?/);
  if (!match) return 1;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value <= 0) return 1;
  if (["week", "weeks", "wk"].includes(match[2])) return value * 7;
  return value;
};
const getItemQuantity = (item) => Number(item.quantity || 0) * getDurationDays(item.duration);
const patientRecordsKey = "carenote-patient-visits";
const doctorEmail = "logesh.b2213@gmail.com";
const medicineForms = ["Tablet", "Capsule", "Syrup", "Injection", "IV fluid", "Drops", "Respule", "Lotion", "Gargle", "Powder", "Gel", "Ointment", "Cream", "Surgical", "Service", "Other"];
const doctorMark = (name) => name.trim().split(/\s+/).filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "DR";
const loadPatientRecords = () => {
  let saved;
  try {
    saved = localStorage.getItem(patientRecordsKey);
  } catch {
    throw new Error("Patient records cannot be read from this browser. Check the browser's storage settings.");
  }
  if (!saved) return [];
  try {
    const records = JSON.parse(saved);
    if (!Array.isArray(records) || records.some((record) => !record || typeof record !== "object" || !record.patient || !Array.isArray(record.items))) {
      throw new Error("Invalid patient records");
    }
    return records;
  } catch {
    throw new Error("Saved patient records could not be read. They have not been overwritten.");
  }
};
const csvCell = (value) => {
  const text = String(value ?? "");
  const safeText = /^\s*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
};
const patientRecordsCsv = (records) => {
  const headings = ["Saved at", "Visit date", "Patient ID", "Patient name", "Age", "Sex", "Phone", "Address", "Blood pressure", "Pulse", "SpO2", "Temperature (C)", "Weight (kg)", "Diagnosis", "Investigations", "Medicines and dosage", "Additional instructions", "Estimated total (INR)", "Doctor", "Clinic"];
  const rows = records.map((record) => {
    const { patient } = record;
    const medicines = record.items.map((item) => [
      `${item.name}${item.strength ? ` (${item.strength})` : ""}${item.form ? ` - ${item.form}` : ""}`,
      `Qty: ${item.quantity || 1}`,
      `Morning: ${item.morning || "0"}, Afternoon: ${item.afternoon || "0"}, Evening: ${item.evening || "0"}, Night: ${item.night || "0"}`,
      item.instructions,
      item.duration,
    ].filter(Boolean).join("; ")).join(" | ");
    return [
      record.savedAt ? new Date(record.savedAt).toLocaleString() : "",
      patient.date,
      patient.patientId,
      patient.name,
      patient.age,
      patient.sex,
      patient.phone,
      patient.address,
      patient.bp,
      patient.pulse,
      patient.spo2,
      patient.temperature,
      patient.weight,
      record.diagnosis,
      record.investigations,
      medicines,
      record.notes,
      record.total,
      record.doctorName,
      record.clinicName,
    ];
  });
  return `\uFEFF${[headings, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
};
const readStored = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};
const defaultClinic = { name: "Saravana Clinic", subtitle: "Care that puts you first", doctorName: "Saravana Dr", credentials: "", registrationNumber: "", phone: "6381650007", address: "No. 24, 2nd Main Road, Moogambikai Nagar, Nerkundram, Chennai - 107." };
const loadClinic = () => {
  const saved = readStored("carenote-clinic", null);
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return defaultClinic;
  return {
    ...defaultClinic,
    ...saved,
    name: ["Your Clinic", "Saravana Dr Clinic"].includes(saved.name) ? defaultClinic.name : saved.name || defaultClinic.name,
    doctorName: saved.doctorName === "Saravana Dr Clinic" ? defaultClinic.doctorName : saved.doctorName || defaultClinic.doctorName,
    phone: saved.phone || defaultClinic.phone,
    address: saved.address || defaultClinic.address,
  };
};
const loadMedicines = () => {
  const stored = readStored("carenote-medicines", []);
  const saved = Array.isArray(stored) ? stored : [];
  if (localStorage.getItem("carenote-catalog-version") === "2") return saved;
  const savedById = new Map(saved.map((medicine) => [medicine.id, medicine]));
  const seeded = clinicMedicineCatalog.map((medicine) => savedById.get(medicine.id) || medicine);
  const seedIds = new Set(clinicMedicineCatalog.map((medicine) => medicine.id));
  const merged = [...seeded, ...saved.filter((medicine) => !seedIds.has(medicine.id))];
  localStorage.setItem("carenote-medicines", JSON.stringify(merged));
  localStorage.setItem("carenote-catalog-version", "2");
  return merged;
};

function Icon({ name, size = 18 }) {
  const paths = {
    plus: <><path d="M12 5v14M5 12h14" /></>,
    medicine: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M12 8v8M8 12h8" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    print: <><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><path d="M6 14h12v7H6z" /><path d="M18 12h.01" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6" /><path d="M10 11v5m4-5v5" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    arrow: <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>,
    pulse: <><path d="M3 12h4l3-9 4 18 3-9h4" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function Field({ label, children, className = "" }) {
  return <label className={`field ${className}`}><span className="field-label">{label}</span>{children}</label>;
}

function PatientRecords({ records, error, notice, todayRecordCount, onExport, onEmail }) {
  const sortedRecords = [...records].sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt));
  return <div className="content">
    <div className="page-heading">
      <div><div className="eyebrow"><span className="live-dot" /> LOCAL VISIT REGISTER</div><h1>Patient records</h1><p>Saved visits on this device, including medicines and dosage details.</p></div>
    </div>
    <section className="card records-card">
      <div className="records-toolbar">
        <div className="records-count"><strong>{records.length} saved {records.length === 1 ? "visit" : "visits"}</strong><span>{todayRecordCount} today</span></div>
        <div className="records-actions">
          <button className="button button-primary" onClick={onExport} disabled={Boolean(error)}>Download CSV for Excel</button>
          <a className="button button-quiet" href={`mailto:${doctorEmail}?subject=${encodeURIComponent("Clinic patient visit register")}&body=${encodeURIComponent("Please find attached the cumulative patient visit register. Attach the CSV file downloaded from the clinic app before sending.")}`} onClick={onEmail} aria-disabled={Boolean(error)}>Download + email doctor</a>
        </div>
      </div>
      {error && <p className="notice" role="alert">{error}</p>}
      {notice && <p className="records-notice" role="status">{notice}</p>}
      {sortedRecords.length ? <div className="visit-history-list">
        {sortedRecords.map((record) => {
          const patient = record.patient;
          return <details className="saved-visit" key={record.id}>
            <summary>
              <span><strong>{patient.name || "Unnamed patient"}</strong><small>{patient.date || "No visit date"}{patient.patientId ? ` · ID ${patient.patientId}` : ""} · {record.items.length} {record.items.length === 1 ? "medicine" : "medicines"}</small></span>
              <span className="visit-expand">View details</span>
            </summary>
            <div className="saved-visit-details">
              <dl className="visit-detail-grid">
                <div><dt>Patient ID</dt><dd>{patient.patientId || "—"}</dd></div>
                <div><dt>Age / sex</dt><dd>{[patient.age ? `${patient.age} years` : "", patient.sex].filter(Boolean).join(" / ") || "—"}</dd></div>
                <div><dt>Phone</dt><dd>{patient.phone || "—"}</dd></div>
                <div><dt>Address</dt><dd>{patient.address || "—"}</dd></div>
                <div><dt>Blood pressure</dt><dd>{patient.bp || "—"}</dd></div>
                <div><dt>Pulse / SpO₂</dt><dd>{[patient.pulse && `${patient.pulse} bpm`, patient.spo2 && `${patient.spo2}%`].filter(Boolean).join(" / ") || "—"}</dd></div>
                <div><dt>Temperature / weight</dt><dd>{[patient.temperature && `${patient.temperature} °C`, patient.weight && `${patient.weight} kg`].filter(Boolean).join(" / ") || "—"}</dd></div>
                <div><dt>Diagnosis</dt><dd>{record.diagnosis || "—"}</dd></div>
                <div><dt>Investigations</dt><dd>{record.investigations || "—"}</dd></div>
                <div><dt>Additional instructions</dt><dd>{record.notes || "—"}</dd></div>
              </dl>
              <strong className="visit-medicine-heading">Medicines & dosage</strong>
              {record.items.length ? <ul className="visit-medicine-list">{record.items.map((item) => <li key={item.id}>
                <strong>{item.name}{item.strength ? ` · ${item.strength}` : ""}</strong>
                <span>Qty {item.quantity || 1} · Morning {item.morning || "0"}, afternoon {item.afternoon || "0"}, evening {item.evening || "0"}, night {item.night || "0"}</span>
                {(item.instructions || item.duration) && <small>{[item.instructions, item.duration].filter(Boolean).join(" · ")}</small>}
              </li>)}</ul> : <p className="records-empty-medicines">No medicines recorded.</p>}
              <div className="visit-record-footer"><span>Saved {record.savedAt ? new Date(record.savedAt).toLocaleString() : "—"}</span><strong>Estimated total: ₹{Number(record.total || 0).toFixed(2)}</strong></div>
            </div>
          </details>;
        })}
      </div> : <div className="records-empty">No patient visits saved yet. Complete a consultation and choose <strong>Print prescription</strong> to save it.</div>}
      <p className="records-info">The register download contains all saved visits and opens in Excel. The email button downloads the file and opens a draft addressed to the doctor; attach the downloaded CSV manually before sending. Records stay in this browser and are not encrypted or backed up automatically.</p>
    </section>
    <footer className="app-footer"><span>Stored only in this browser on this device</span><span>Export regularly and protect access to this computer</span></footer>
  </div>;
}

function App() {
  const [medicines, setMedicines] = useState(loadMedicines);
  const [clinic, setClinic] = useState(loadClinic);
  const [patient, setPatient] = useState(createPatientVisit);
  const [patientRecordState, setPatientRecordState] = useState(() => {
    try {
      return { records: loadPatientRecords(), error: "" };
    } catch (error) {
      return { records: [], error: error.message };
    }
  });
  const [savedVisitId, setSavedVisitId] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [investigations, setInvestigations] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [activeModal, setActiveModal] = useState("");
  const [activeScreen, setActiveScreen] = useState("consultation");
  const [draftMedicine, setDraftMedicine] = useState({ name: "", details: "", category: medicineCategories[0], form: "Tablet", price: "" });
  const [isAddingMedicine, setIsAddingMedicine] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState(null);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("");
  const [notice, setNotice] = useState("");

  const patientRecords = patientRecordState.records;
  const todayRecordCount = patientRecords.filter((record) => record.patient.date === today()).length;
  const filteredMedicines = useMemo(() => medicines.filter((medicine) => `${medicine.name} ${medicine.details || medicine.strength || ""} ${medicine.form} ${medicine.category || ""}`.toLowerCase().includes(query.toLowerCase())), [medicines, query]);
  const filteredCatalog = useMemo(() => medicines.filter((medicine) => (!catalogCategory || medicine.category === catalogCategory) && `${medicine.name} ${medicine.details || medicine.strength || ""} ${medicine.form} ${medicine.category || ""}`.toLowerCase().includes(catalogQuery.toLowerCase())), [medicines, catalogCategory, catalogQuery]);
  const total = items.reduce((sum, item) => sum + Number(item.price || 0) * getItemQuantity(item), 0);

  const updatePatient = (key, value) => setPatient((current) => ({ ...current, [key]: value }));
  const persistMedicines = (next) => {
    setMedicines(next);
    localStorage.setItem("carenote-medicines", JSON.stringify(next));
  };
  const addMedicine = (medicine) => {
    const existing = items.find((item) => item.medicineId === medicine.id);
    if (existing) {
      setItems(items.map((item) => item.id === existing.id ? { ...item, quantity: Number(item.quantity) + 1 } : item));
    } else {
      setItems([...items, { id: makeId(), medicineId: medicine.id, name: medicine.name, strength: removePackPrice(medicine.details || medicine.strength || ""), form: medicine.form, price: medicine.price, morning: "0", afternoon: "0", evening: "0", night: "0", instructions: "", duration: "", quantity: 1 }]);
    }
    setQuery("");
  };
  const updateItem = (id, key, value) => setItems((current) => current.map((item) => item.id === id ? { ...item, [key]: value } : item));
  const saveMedicine = (event) => {
    event.preventDefault();
    if (!draftMedicine.name.trim()) return;
    persistMedicines([...medicines, { ...draftMedicine, name: draftMedicine.name.trim(), price: draftMedicine.price === "" ? "" : Number(draftMedicine.price), id: makeId() }]);
    setDraftMedicine({ name: "", details: "", category: medicineCategories[0], form: "Tablet", price: "" });
    setIsAddingMedicine(false);
  };
  const openMedicineManager = (addItem = false) => {
    setActiveScreen("medicines");
    setActiveModal("");
    if (addItem) {
      setDraftMedicine({ name: "", details: "", category: medicineCategories[0], form: "Tablet", price: "" });
      setIsAddingMedicine(true);
    }
  };
  const saveEditedMedicine = (event) => {
    event.preventDefault();
    if (!editingMedicine?.name.trim()) return;
    const previousMedicine = medicines.find((medicine) => medicine.id === editingMedicine.id);
    const updatedMedicine = {
      ...editingMedicine,
      name: editingMedicine.name.trim(),
      price: editingMedicine.price === "" ? "" : Number(editingMedicine.price),
    };
    if (previousMedicine && String(previousMedicine.price ?? "") !== String(editingMedicine.price ?? "")) delete updatedMedicine.priceNote;
    persistMedicines(medicines.map((medicine) => medicine.id === updatedMedicine.id ? updatedMedicine : medicine));
    setEditingMedicine(null);
  };
  const saveClinic = (event) => {
    event.preventDefault();
    localStorage.setItem("carenote-clinic", JSON.stringify(clinic));
    setActiveModal("");
  };
  const startNewVisit = () => {
    setPatient(createPatientVisit());
    setSavedVisitId("");
    setDiagnosis("");
    setInvestigations("");
    setNotes("");
    setItems([]);
    setNotice("");
  };
  const saveVisit = () => {
    if (patientRecordState.error) {
      setNotice(patientRecordState.error);
      return false;
    }
    const record = {
      id: savedVisitId || makeId(),
      savedAt: new Date().toISOString(),
      patient: { ...patient },
      diagnosis,
      investigations,
      notes,
      items: items.map((item) => ({ ...item, quantity: getItemQuantity(item) })),
      total,
      doctorName: clinic.doctorName || clinic.name,
      clinicName: clinic.name,
    };
    const existing = patientRecords.some((savedRecord) => savedRecord.id === record.id);
    const nextRecords = existing
      ? patientRecords.map((savedRecord) => savedRecord.id === record.id ? record : savedRecord)
      : [...patientRecords, record];
    try {
      localStorage.setItem(patientRecordsKey, JSON.stringify(nextRecords));
      setPatientRecordState({ records: nextRecords, error: "" });
      setSavedVisitId(record.id);
      setNotice("Visit saved on this device. Continue in the print dialog.");
      return true;
    } catch {
      setNotice("The visit could not be saved in this browser. Check available storage; the prescription was not printed.");
      return false;
    }
  };
  const downloadVisitRegister = () => {
    if (patientRecordState.error) {
      setNotice(patientRecordState.error);
      return false;
    }
    if (!patientRecords.length) {
      setNotice("There are no saved visits to export yet.");
      return false;
    }
    try {
      const file = new Blob([patientRecordsCsv(patientRecords)], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = `saravana-clinic-visit-register-${today()}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("The complete visit register was downloaded. It includes all saved dates and opens in Excel.");
      return true;
    } catch {
      setNotice("The visit register could not be exported. Check browser download permissions and try again.");
      return false;
    }
  };
  const downloadAndDraftEmail = (event) => {
    if (!downloadVisitRegister()) {
      event.preventDefault();
      return;
    }
    setNotice("Register downloaded. Attach the CSV file to the email draft before sending.");
  };
  const printPrescription = () => {
    if (!patient.name.trim()) {
      setNotice("Add the patient's name before printing.");
      return;
    }
    if (!saveVisit()) return;
    window.print();
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><img src="/clinic-logo.png" alt="Saravana Clinic logo" /></div>
          <div><strong>{clinic.name}</strong><span>CLINIC DESK</span></div>
        </div>
        <div className="side-label">WORKSPACE</div>
        <button className={`nav-item ${activeScreen === "consultation" ? "active" : ""}`} aria-current={activeScreen === "consultation" ? "page" : undefined} onClick={() => setActiveScreen("consultation")}><span className="nav-icon"><Icon name="plus" /></span> New consultation {activeScreen === "consultation" && <span className="nav-dot" />}</button>
        <button className={`nav-item ${activeScreen === "visits" ? "active" : ""}`} aria-current={activeScreen === "visits" ? "page" : undefined} onClick={() => setActiveScreen("visits")}><span className="nav-icon"><Icon name="calendar" /></span> Patient records {activeScreen === "visits" && <span className="nav-dot" />}</button>
        <button className={`nav-item ${activeScreen === "medicines" ? "active" : ""}`} aria-current={activeScreen === "medicines" ? "page" : undefined} onClick={() => setActiveScreen("medicines")}><span className="nav-icon"><Icon name="medicine" /></span> Medicines & items {activeScreen === "medicines" && <span className="nav-dot" />}</button>
        <div className="sidebar-bottom">
          <div className="secure-card">
            <div className="secure-icon"><Icon name="check" size={16} /></div>
            <div><strong>Your clinic, your data</strong><p>Saved only on this device.</p></div>
          </div>
          <button className="profile-button" onClick={() => setActiveModal("clinic")}>
            <span className="profile-avatar">{clinic.name.slice(0, 1).toUpperCase()}</span>
            <span className="profile-copy"><strong>{clinic.doctorName || clinic.name}</strong><small>Clinic settings</small></span>
            <span className="profile-more">···</span>
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="mobile-brand"><img src="/clinic-logo.png" alt="" /><strong>{clinic.name}</strong></div>
          <div className="breadcrumb"><span>Workspace</span><Icon name="arrow" size={14} /><strong>{activeScreen === "medicines" ? "Medicines & items" : activeScreen === "visits" ? "Patient records" : "New consultation"}</strong></div>
          {activeScreen === "consultation" && <button className="date-chip" onClick={() => document.getElementById("visit-date")?.showPicker?.()}><Icon name="calendar" size={16} /> {new Date(`${patient.date}T00:00:00`).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</button>}
          <button className="mobile-settings" aria-label="Open clinic settings" onClick={() => setActiveModal("clinic")}><span className="profile-avatar">SD</span><span>Settings</span></button>
        </header>

        <nav className="mobile-screen-nav" aria-label="Main screens">
          <button className={activeScreen === "consultation" ? "active" : ""} onClick={() => setActiveScreen("consultation")}>New consultation</button>
          <button className={activeScreen === "visits" ? "active" : ""} onClick={() => setActiveScreen("visits")}>Patient records</button>
          <button className={activeScreen === "medicines" ? "active" : ""} onClick={() => setActiveScreen("medicines")}>Medicines & items</button>
        </nav>

        {activeScreen === "medicines" ? <div className="content">
          <div className="page-heading">
            <div><div className="eyebrow"><span className="live-dot" /> CLINIC CATALOG</div><h1>Medicines & items</h1><p>Add tablets, injections, and clinic supplies. Update prices whenever they change.</p></div>
            <button className="button button-primary" onClick={() => { setEditingMedicine(null); setIsAddingMedicine(true); setDraftMedicine({ name: "", details: "", category: medicineCategories[0], form: "Tablet", price: "" }); }}><Icon name="plus" size={16} /> Add item</button>
          </div>

          {isAddingMedicine && <section className="card inventory-add-card">
            <div className="inventory-card-heading"><div><h2>Add a medicine or item</h2><p>Enter the item details and its current unit price.</p></div><button className="icon-button" aria-label="Cancel adding item" onClick={() => setIsAddingMedicine(false)}><Icon name="close" /></button></div>
            <form className="inventory-add-form" onSubmit={saveMedicine}>
              <Field label="Medicine / item name *"><input autoFocus required pattern=".*\S.*" title="Enter a medicine or item name." placeholder="e.g. Paracetamol 500 mg" value={draftMedicine.name} onChange={(e) => setDraftMedicine({ ...draftMedicine, name: e.target.value })} /></Field>
              <Field label="Details / packing / composition"><input placeholder="e.g. pack of 10" value={draftMedicine.details} onChange={(e) => setDraftMedicine({ ...draftMedicine, details: e.target.value })} /></Field>
              <Field label="Category"><select value={draftMedicine.category} onChange={(e) => setDraftMedicine({ ...draftMedicine, category: e.target.value })}>{medicineCategories.map((category) => <option key={category}>{category}</option>)}</select></Field>
              <Field label="Item form"><select value={draftMedicine.form} onChange={(e) => setDraftMedicine({ ...draftMedicine, form: e.target.value })}>{medicineForms.map((form) => <option key={form}>{form}</option>)}</select></Field>
              <Field label="Unit price (₹)"><input type="number" min="0" step="0.01" placeholder="Not set" value={draftMedicine.price} onChange={(e) => setDraftMedicine({ ...draftMedicine, price: e.target.value })} /></Field>
              <div className="inventory-form-actions"><button type="button" className="button button-quiet" onClick={() => setIsAddingMedicine(false)}>Cancel</button><button type="submit" className="button button-primary"><Icon name="check" size={16} /> Save item</button></div>
            </form>
          </section>}

          <section className="card inventory-card">
            <div className="inventory-toolbar">
              <label className="catalog-search"><Icon name="search" size={16} /><input placeholder="Search tablets, injections, supplies..." value={catalogQuery} onChange={(e) => setCatalogQuery(e.target.value)} /></label>
              <select aria-label="Filter by category" value={catalogCategory} onChange={(e) => setCatalogCategory(e.target.value)}><option value="">All categories</option>{medicineCategories.map((category) => <option key={category}>{category}</option>)}</select>
              <span className="inventory-count">{filteredCatalog.length} items</span>
            </div>
            <div className="inventory-list">
              <div className="inventory-list-heading"><span>ITEM</span><span>CATEGORY</span><span>FORM</span><span>UNIT PRICE</span><span>ACTION</span></div>
              {filteredCatalog.length ? filteredCatalog.map((medicine) => editingMedicine?.id === medicine.id ? <form className="inventory-row inventory-edit-row" key={medicine.id} onSubmit={saveEditedMedicine}>
                <div className="inventory-edit-item"><input aria-label="Medicine or item name" required pattern=".*\S.*" title="Enter a medicine or item name." value={editingMedicine.name} onChange={(e) => setEditingMedicine({ ...editingMedicine, name: e.target.value })} /><input className="inventory-edit-details" aria-label="Medicine details or packing" placeholder="Details / packing / composition" value={editingMedicine.details || editingMedicine.strength || ""} onChange={(e) => setEditingMedicine({ ...editingMedicine, details: e.target.value })} /></div>
                <select aria-label="Medicine category" value={editingMedicine.category || medicineCategories[0]} onChange={(e) => setEditingMedicine({ ...editingMedicine, category: e.target.value })}>{medicineCategories.map((category) => <option key={category}>{category}</option>)}</select>
                <select aria-label="Medicine form" value={editingMedicine.form} onChange={(e) => setEditingMedicine({ ...editingMedicine, form: e.target.value })}>{medicineForms.map((form) => <option key={form}>{form}</option>)}</select>
                <label className="inventory-row-price"><span>₹</span><input aria-label="Unit price" type="number" min="0" step="0.01" placeholder="Not set" value={editingMedicine.price ?? ""} onChange={(e) => setEditingMedicine({ ...editingMedicine, price: e.target.value })} /></label>
                <div className="inventory-row-actions"><button className="button button-primary" type="submit">Save</button><button className="button button-quiet" type="button" onClick={() => setEditingMedicine(null)}>Cancel</button></div>
              </form> : <div className="inventory-row" key={medicine.id}>
                <div className="inventory-item-name"><strong>{medicine.name}</strong><small>{medicine.details || medicine.strength || medicine.form}</small></div>
                <span className="inventory-category">{medicine.category}</span><span className="inventory-form">{medicine.form}</span>
                <strong className="inventory-item-price">{medicine.price === "" || medicine.price == null ? "Not set" : `₹${Number(medicine.price).toFixed(2)}`}</strong>
                <div className="inventory-row-actions"><button className="button button-quiet inventory-edit-button" onClick={() => { setIsAddingMedicine(false); setEditingMedicine({ ...medicine, price: medicine.price ?? "" }); }}>Edit</button><button className="icon-button delete-button" aria-label={`Delete ${medicine.name}`} onClick={() => persistMedicines(medicines.filter((entry) => entry.id !== medicine.id))}><Icon name="trash" size={16} /></button></div>
              </div>) : <div className="catalog-empty">{medicines.length ? "No items match these filters." : "Your medicine list is empty. Add an item to get started."}</div>}
            </div>
          </section>
          <footer className="app-footer"><span>{clinic.name} Desk <span className="footer-separator">·</span> Catalog changes are saved on this device</span><span>Prices are not shown on prescriptions</span></footer>
        </div> : activeScreen === "visits" ? <PatientRecords
          records={patientRecords}
          error={patientRecordState.error}
          notice={notice}
          todayRecordCount={todayRecordCount}
          onExport={downloadVisitRegister}
          onEmail={downloadAndDraftEmail}
        /> : <div className="content">
          <div className="page-heading">
            <div><div className="eyebrow"><span className="live-dot" /> PATIENT VISIT</div><h1>New consultation</h1><p>Record patient details and prepare a prescription.</p></div>
            <button className="button button-quiet" onClick={startNewVisit}>Clear form</button>
          </div>

          <div className="workspace-grid">
            <div className="left-column">
              <section className="card patient-card">
                <div className="card-heading"><div className="section-icon teal"><span>01</span></div><div><h2>Patient details</h2><p>Basic information for this visit</p></div><span className="required-note">* Required</span></div>
                <div className="form-grid patient-fields">
                  <Field label="Patient name *" className="span-2"><input autoComplete="off" placeholder="e.g. Alex Morgan" value={patient.name} onChange={(e) => updatePatient("name", e.target.value)} /></Field>
                  <Field label="Patient ID"><input placeholder="Optional" value={patient.patientId} onChange={(e) => updatePatient("patientId", e.target.value)} /></Field>
                  <Field label="Visit date"><input id="visit-date" type="date" value={patient.date} onChange={(e) => updatePatient("date", e.target.value)} /></Field>
                  <Field label="Age"><div className="input-suffix"><input type="number" min="0" placeholder="e.g. 32" value={patient.age} onChange={(e) => updatePatient("age", e.target.value)} /><span>years</span></div></Field>
                  <Field label="Sex"><select value={patient.sex} onChange={(e) => updatePatient("sex", e.target.value)}><option value="">Select</option><option>Female</option><option>Male</option><option>Other</option></select></Field>
                  <Field label="Phone number"><input type="tel" placeholder="+91 00000 00000" value={patient.phone} onChange={(e) => updatePatient("phone", e.target.value)} /></Field>
                  <Field label="Address" className="span-2"><input placeholder="Patient address (optional)" value={patient.address} onChange={(e) => updatePatient("address", e.target.value)} /></Field>
                </div>
                <div className="divider" />
                <div className="subsection-title"><strong>Vitals</strong><span>Optional — add readings if available</span></div>
                <div className="vitals-grid">
                  <Field label="Blood pressure"><div className="input-suffix"><input placeholder="120/80" value={patient.bp} onChange={(e) => updatePatient("bp", e.target.value)} /><span>mmHg</span></div></Field>
                  <Field label="Pulse"><div className="input-suffix"><input type="number" min="0" placeholder="72" value={patient.pulse} onChange={(e) => updatePatient("pulse", e.target.value)} /><span>bpm</span></div></Field>
                  <Field label="SpO₂"><div className="input-suffix"><input type="number" min="0" max="100" placeholder="98" value={patient.spo2} onChange={(e) => updatePatient("spo2", e.target.value)} /><span>%</span></div></Field>
                  <Field label="Temperature"><div className="input-suffix"><input type="number" step="0.1" placeholder="37.0" value={patient.temperature} onChange={(e) => updatePatient("temperature", e.target.value)} /><span>°C</span></div></Field>
                  <Field label="Weight"><div className="input-suffix"><input type="number" step="0.1" placeholder="65" value={patient.weight} onChange={(e) => updatePatient("weight", e.target.value)} /><span>kg</span></div></Field>
                </div>
              </section>

              <section className="card prescription-card">
                <div className="card-heading"><div className="section-icon lavender"><span>02</span></div><div><h2>Prescription</h2><p>Choose medicines and add instructions</p></div><button className="text-button" onClick={() => openMedicineManager()}><span>Manage medicines</span><Icon name="arrow" size={15} /></button></div>
                <div className="medicine-search-wrap">
                  <Icon name="search" size={18} />
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search medicines by name or strength..." />
                  <button className="add-medicine-button" onClick={() => openMedicineManager(true)}><Icon name="plus" size={16} /><span>Add new</span></button>
                  {query && <div className="search-results">{filteredMedicines.length ? filteredMedicines.map((medicine) => <button key={medicine.id} onClick={() => addMedicine(medicine)}><span className="medicine-result-icon">{doctorMark(clinic.doctorName || clinic.name)}</span><span className="result-main"><strong>{medicine.name}</strong><small>{medicine.details || medicine.strength || medicine.category} · {medicine.form}{medicine.priceNote ? ` · ${medicine.priceNote}` : ""}</small></span><span className="result-price">{medicine.price === "" ? "No price" : `₹${Number(medicine.price).toFixed(2)}`}</span><Icon name="plus" size={16} /></button>) : <div className="no-results">No matches. Use “Add new” to create a medicine.</div>}</div>}
                </div>
                {items.length === 0 ? <div className="empty-prescription"><div className="empty-icon"><span>{doctorMark(clinic.doctorName || clinic.name)}</span></div><strong>No medicines added yet</strong><p>Search your medicine list above to add items to this prescription.</p></div> : <div className="prescription-table-wrap"><table className="prescription-table"><thead><tr><th>MEDICINE & DOSE SCHEDULE</th><th>QTY / DAY</th><th>PRICE</th><th></th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><div className="prescription-medicine"><span className="medicine-pill">{doctorMark(clinic.doctorName || clinic.name)}</span><div><strong>{item.name}</strong><small>{item.strength} · {item.form}</small><div className="dose-schedule-inputs">{[["morning", "Morning"], ["afternoon", "Afternoon"], ["evening", "Evening"], ["night", "Night"]].map(([key, label]) => <label key={key}><span>{label}</span><input aria-label={`${item.name} ${label} dose`} type="number" min="0" step="0.5" value={item[key]} onChange={(e) => updateItem(item.id, key, e.target.value)} /></label>)}</div><div className="instruction-fields"><input aria-label={`${item.name} instructions`} placeholder="Instructions (e.g. after food)" value={item.instructions} onChange={(e) => updateItem(item.id, "instructions", e.target.value)} /><input aria-label={`${item.name} duration`} placeholder="Duration (e.g. 30 days)" value={item.duration} onChange={(e) => updateItem(item.id, "duration", e.target.value)} /></div></div></div></td><td><input className="table-input quantity-input" type="number" min="1" value={item.quantity} title="Quantity used per day" aria-label={`${item.name} quantity per day`} onChange={(e) => updateItem(item.id, "quantity", e.target.value)} /></td><td><div><div className="price-edit"><span>₹</span><input className="table-input" type="number" min="0" step="0.01" value={item.price} onChange={(e) => updateItem(item.id, "price", e.target.value)} /></div><small>Line total: ₹{(Number(item.price || 0) * getItemQuantity(item)).toFixed(2)}{getDurationDays(item.duration) > 1 ? ` (${getItemQuantity(item)} units)` : ""}</small></div></td><td><button className="icon-button delete-button" aria-label={`Remove ${item.name}`} onClick={() => setItems(items.filter((line) => line.id !== item.id))}><Icon name="trash" size={16} /></button></td></tr>)}</tbody></table><button className="add-another" onClick={() => document.querySelector(".medicine-search-wrap input")?.focus()}><Icon name="plus" size={15} /> Add another medicine</button></div>}
                <div className="diagnosis-row"><Field label="Diagnosis / impression"><input placeholder="Add a brief diagnosis or clinical impression" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} /></Field></div>
                <div className="notes-row"><Field label="Investigations (optional)"><textarea rows="2" placeholder="Tests, results, or follow-up investigations..." value={investigations} onChange={(e) => setInvestigations(e.target.value)} /></Field></div>
                <div className="notes-row"><Field label="Additional instructions"><textarea rows="2" placeholder="Advice, follow-up, or other notes for the patient..." value={notes} onChange={(e) => setNotes(e.target.value)} /></Field></div>
                <div className="prescription-footer"><span>{items.length} {items.length === 1 ? "medicine" : "medicines"}</span><div><span className="total-label">Estimated total</span><strong>₹{total.toFixed(2)}</strong></div></div>
              </section>
            </div>

            <aside className="right-column">
              <section className="card summary-card"><div className="summary-top"><div><div className="summary-label">VISIT SUMMARY</div><h2>Ready to review</h2></div><div className="summary-check"><Icon name="check" size={18} /></div></div><div className="summary-progress"><div className={patient.name ? "complete" : ""}><span>{patient.name ? <Icon name="check" size={11} /> : "1"}</span><small>Patient</small></div><i className={patient.name ? "complete" : ""} /><div className={items.length ? "complete" : ""}><span>{items.length ? <Icon name="check" size={11} /> : "2"}</span><small>Prescription</small></div><i className={items.length ? "complete" : ""} /><div><span>3</span><small>Print</small></div></div><div className="summary-details"><div><span>Patient</span><strong>{patient.name || "Not added yet"}</strong></div><div><span>Visit date</span><strong>{patient.date ? new Date(`${patient.date}T00:00:00`).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" }) : "—"}</strong></div><div><span>Medicines</span><strong>{items.length} {items.length === 1 ? "item" : "items"}</strong></div></div><div className="summary-total"><span>Estimated total</span><strong>₹{total.toFixed(2)}</strong></div>{notice && <p className="notice">{notice}</p>}<button className="button button-primary print-button" onClick={printPrescription}><Icon name="print" size={17} /> Print prescription <span className="button-shortcut">↗</span></button><p className="print-hint">Review the details before printing for your patient.</p></section>
              <section className="tip-card"><div className="tip-sparkle">✳</div><div><strong>A note for your workflow</strong><p>Medicine names and prices can be updated any time from <button onClick={() => openMedicineManager()}>Manage medicines</button>.</p></div></section>
              <div className="privacy-note"><span className="privacy-dot" /> Visits are saved in this browser only. Use this on a clinic-controlled device.</div>
            </aside>
          </div>
          <footer className="app-footer"><span>{clinic.name} Desk <span className="footer-separator">·</span> A simple tool for better care</span><span>Prescription date is editable</span></footer>
        </div>}
      </main>

      <section className="print-only print-sheet">
        <header className="print-clinic-header">
          <div className="print-header-left">
            <img className="print-clinic-logo" src="/clinic-logo.png" alt="" />
            <div className="print-clinic-brand">
              <h1>{clinic.name}</h1>
              {clinic.doctorName && <strong>{clinic.doctorName}{clinic.credentials && `, ${clinic.credentials}`}</strong>}
              {clinic.registrationNumber && <span>Reg. No: {clinic.registrationNumber}</span>}
              {clinic.subtitle && <span>{clinic.subtitle}</span>}
            </div>
          </div>
          <div className="print-clinic-contact">
            {clinic.address && <span>{clinic.address}</span>}
            {clinic.phone && <span>Phone: {clinic.phone}</span>}
          </div>
        </header>
        <div className="print-rule" />
        <div className="print-document-title"><strong>{clinic.doctorName || clinic.name} · PRESCRIPTION</strong></div>
        <div className="print-patient">
          <div><span>PATIENT ID</span><strong>{patient.patientId || "—"}</strong></div>
          <div><span>DATE</span><strong>{patient.date ? new Date(`${patient.date}T00:00:00`).toLocaleDateString("en-GB") : "—"}</strong></div>
          <div><span>PATIENT NAME</span><strong>{patient.name || "—"}</strong></div>
          <div><span>AGE / GENDER</span><strong>{patient.age ? `${patient.age} years` : "—"}{patient.sex && ` / ${patient.sex}`}</strong></div>
          {patient.address && <div className="print-patient-address"><span>ADDRESS</span><strong>{patient.address}</strong></div>}
          {patient.phone && <div><span>PHONE</span><strong>{patient.phone}</strong></div>}
        </div>
        {(patient.bp || patient.spo2 || patient.pulse || patient.temperature || patient.weight) && <div className="print-vitals"><strong>VITALS</strong>{patient.bp && <span>BP: {patient.bp} mmHg</span>}{patient.spo2 && <span>SpO₂: {patient.spo2}%</span>}{patient.pulse && <span>PR: {patient.pulse} bpm</span>}{patient.temperature && <span>Temp: {patient.temperature} °C</span>}{patient.weight && <span>Weight: {patient.weight} kg</span>}</div>}
        {diagnosis && <div className="print-section"><strong>PROVISIONAL DIAGNOSIS</strong><span>{diagnosis}</span></div>}
        {investigations && <div className="print-section"><strong>INVESTIGATIONS</strong><span>{investigations}</span></div>}
        <div className="print-medicine-title"><strong>MEDICINES & DOSAGE</strong></div>
        {items.length ? <table className="print-table"><thead><tr><th>#</th><th>MEDICINE</th><th>MORNING</th><th>AFTERNOON</th><th>EVENING</th><th>NIGHT</th><th>INSTRUCTIONS</th></tr></thead><tbody>{items.map((item, index) => <tr key={item.id}><td>{index + 1}</td><td><strong>{item.name}</strong>{item.strength && <small>{item.strength} · {item.form}</small>}</td><td>{item.morning || "0"}</td><td>{item.afternoon || "0"}</td><td>{item.evening || "0"}</td><td>{item.night || "0"}</td><td>{item.instructions || "—"}{item.duration && <small>{item.duration}</small>}</td></tr>)}</tbody></table> : <p className="print-no-medicines">No medicines prescribed.</p>}
        {notes && <div className="print-notes"><strong>NOTES / ADVICE</strong><p>{notes}</p></div>}
        <div className="print-signature">{clinic.doctorName && <strong>{clinic.doctorName}</strong>}<div /><span>DOCTOR SIGNATURE</span></div>
        <footer className="print-foot">{clinic.name}</footer>
      </section>

      {activeModal === "clinic" && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setActiveModal("")}><section className="modal"><div className="modal-heading"><div><div className="eyebrow">PERSONALIZE YOUR PRINT</div><h2>Clinic & doctor details</h2><p>These details appear in the prescription header.</p></div><button className="icon-button" onClick={() => setActiveModal("")}><Icon name="close" /></button></div><form onSubmit={saveClinic}><div className="form-grid"><Field label="Clinic name" className="span-2"><input value={clinic.name} onChange={(e) => setClinic({ ...clinic, name: e.target.value })} /></Field><Field label="Doctor name"><input placeholder="Dr. name" value={clinic.doctorName} onChange={(e) => setClinic({ ...clinic, doctorName: e.target.value })} /></Field><Field label="Qualifications"><input placeholder="e.g. MBBS, MD" value={clinic.credentials} onChange={(e) => setClinic({ ...clinic, credentials: e.target.value })} /></Field><Field label="Registration number"><input value={clinic.registrationNumber} onChange={(e) => setClinic({ ...clinic, registrationNumber: e.target.value })} /></Field><Field label="Tagline"><input value={clinic.subtitle} onChange={(e) => setClinic({ ...clinic, subtitle: e.target.value })} /></Field><Field label="Phone"><input type="tel" value={clinic.phone} onChange={(e) => setClinic({ ...clinic, phone: e.target.value })} /></Field><Field label="Address" className="span-2"><input value={clinic.address} onChange={(e) => setClinic({ ...clinic, address: e.target.value })} /></Field></div><div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setActiveModal("")}>Cancel</button><button type="submit" className="button button-primary">Save details</button></div></form></section></div>}
    </div>
  );
}

export default App;
