import React, { useMemo, useState } from "react";
import { clinicMedicineCatalog, medicineCategories } from "./medicineCatalog.js";
const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const createPatientVisit = () => ({ name: "", patientId: "", address: "", age: "", sex: "", phone: "", date: today(), bp: "", pulse: "", spo2: "", temperature: "", weight: "" });
const removePackPrice = (details = "") => details.replace(/\s*·\s*Pack total ₹[\d,.]+/i, "");
const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const readStored = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};
const defaultClinic = { name: "Saravana Clinic", subtitle: "Care that puts you first", doctorName: "Saravana Dr", credentials: "", registrationNumber: "", phone: "", address: "" };
const loadClinic = () => {
  const saved = readStored("carenote-clinic", null);
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return defaultClinic;
  return {
    ...defaultClinic,
    ...saved,
    name: ["Your Clinic", "Saravana Dr Clinic"].includes(saved.name) ? defaultClinic.name : saved.name || defaultClinic.name,
    doctorName: saved.doctorName === "Saravana Dr Clinic" ? defaultClinic.doctorName : saved.doctorName || defaultClinic.doctorName,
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

function App() {
  const [medicines, setMedicines] = useState(loadMedicines);
  const [clinic, setClinic] = useState(loadClinic);
  const [patient, setPatient] = useState(createPatientVisit);
  const [diagnosis, setDiagnosis] = useState("");
  const [investigations, setInvestigations] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [activeModal, setActiveModal] = useState("");
  const [draftMedicine, setDraftMedicine] = useState({ name: "", details: "", category: medicineCategories[0], form: "Tablet", price: "" });
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("");
  const [notice, setNotice] = useState("");

  const filteredMedicines = useMemo(() => medicines.filter((medicine) => `${medicine.name} ${medicine.details || medicine.strength || ""} ${medicine.form} ${medicine.category || ""}`.toLowerCase().includes(query.toLowerCase())), [medicines, query]);
  const filteredCatalog = useMemo(() => medicines.filter((medicine) => (!catalogCategory || medicine.category === catalogCategory) && `${medicine.name} ${medicine.details || medicine.strength || ""} ${medicine.form} ${medicine.category || ""}`.toLowerCase().includes(catalogQuery.toLowerCase())), [medicines, catalogCategory, catalogQuery]);
  const total = items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0);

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
    setActiveModal("");
  };
  const saveClinic = (event) => {
    event.preventDefault();
    localStorage.setItem("carenote-clinic", JSON.stringify(clinic));
    setActiveModal("");
  };
  const startNewVisit = () => {
    setPatient(createPatientVisit());
    setDiagnosis("");
    setInvestigations("");
    setNotes("");
    setItems([]);
    setNotice("");
  };
  const printPrescription = () => {
    if (!patient.name.trim()) {
      setNotice("Add the patient's name before printing.");
      return;
    }
    setNotice("");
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
        <button className="nav-item active"><span className="nav-icon"><Icon name="plus" /></span> New consultation <span className="nav-dot" /></button>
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
          <div className="breadcrumb"><span>Workspace</span><Icon name="arrow" size={14} /><strong>New consultation</strong></div>
          <button className="date-chip" onClick={() => document.getElementById("visit-date")?.showPicker?.()}><Icon name="calendar" size={16} /> {new Date(`${patient.date}T00:00:00`).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</button>
          <button className="mobile-settings" aria-label="Open clinic settings" onClick={() => setActiveModal("clinic")}><span className="profile-avatar">SD</span><span>Settings</span></button>
        </header>

        <div className="content">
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
                <div className="card-heading"><div className="section-icon lavender"><span>02</span></div><div><h2>Prescription</h2><p>Choose medicines and add instructions</p></div><button className="text-button" onClick={() => setActiveModal("medicines")}><span>Manage medicines</span><Icon name="arrow" size={15} /></button></div>
                <div className="medicine-search-wrap">
                  <Icon name="search" size={18} />
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search medicines by name or strength..." />
                  <button className="add-medicine-button" onClick={() => setActiveModal("add-medicine")}><Icon name="plus" size={16} /><span>Add new</span></button>
                  {query && <div className="search-results">{filteredMedicines.length ? filteredMedicines.map((medicine) => <button key={medicine.id} onClick={() => addMedicine(medicine)}><span className="medicine-result-icon">Rx</span><span className="result-main"><strong>{medicine.name}</strong><small>{medicine.details || medicine.strength || medicine.category} · {medicine.form}{medicine.priceNote ? ` · ${medicine.priceNote}` : ""}</small></span><span className="result-price">{medicine.price === "" ? "No price" : `₹${Number(medicine.price).toFixed(2)}`}</span><Icon name="plus" size={16} /></button>) : <div className="no-results">No matches. Use “Add new” to create a medicine.</div>}</div>}
                </div>
                {items.length === 0 ? <div className="empty-prescription"><div className="empty-icon"><span>Rx</span></div><strong>No medicines added yet</strong><p>Search your medicine list above to add items to this prescription.</p></div> : <div className="prescription-table-wrap"><table className="prescription-table"><thead><tr><th>MEDICINE & DOSE SCHEDULE</th><th>QTY</th><th>PRICE</th><th></th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><div className="prescription-medicine"><span className="medicine-pill">Rx</span><div><strong>{item.name}</strong><small>{item.strength} · {item.form}</small><div className="dose-schedule-inputs">{[["morning", "Morning"], ["afternoon", "Afternoon"], ["evening", "Evening"], ["night", "Night"]].map(([key, label]) => <label key={key}><span>{label}</span><input aria-label={`${item.name} ${label} dose`} type="number" min="0" step="0.5" value={item[key]} onChange={(e) => updateItem(item.id, key, e.target.value)} /></label>)}</div><div className="instruction-fields"><input aria-label={`${item.name} instructions`} placeholder="Instructions (e.g. after food)" value={item.instructions} onChange={(e) => updateItem(item.id, "instructions", e.target.value)} /><input aria-label={`${item.name} duration`} placeholder="Duration (e.g. 30 days)" value={item.duration} onChange={(e) => updateItem(item.id, "duration", e.target.value)} /></div></div></div></td><td><input className="table-input quantity-input" type="number" min="1" value={item.quantity} onChange={(e) => updateItem(item.id, "quantity", e.target.value)} /></td><td><div className="price-edit"><span>₹</span><input className="table-input" type="number" min="0" step="0.01" value={item.price} onChange={(e) => updateItem(item.id, "price", e.target.value)} /></div></td><td><button className="icon-button delete-button" aria-label={`Remove ${item.name}`} onClick={() => setItems(items.filter((line) => line.id !== item.id))}><Icon name="trash" size={16} /></button></td></tr>)}</tbody></table><button className="add-another" onClick={() => document.querySelector(".medicine-search-wrap input")?.focus()}><Icon name="plus" size={15} /> Add another medicine</button></div>}
                <div className="diagnosis-row"><Field label="Diagnosis / impression"><input placeholder="Add a brief diagnosis or clinical impression" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} /></Field></div>
                <div className="notes-row"><Field label="Investigations (optional)"><textarea rows="2" placeholder="Tests, results, or follow-up investigations..." value={investigations} onChange={(e) => setInvestigations(e.target.value)} /></Field></div>
                <div className="notes-row"><Field label="Additional instructions"><textarea rows="2" placeholder="Advice, follow-up, or other notes for the patient..." value={notes} onChange={(e) => setNotes(e.target.value)} /></Field></div>
                <div className="prescription-footer"><span>{items.length} {items.length === 1 ? "medicine" : "medicines"}</span><div><span className="total-label">Estimated total</span><strong>₹{total.toFixed(2)}</strong></div></div>
              </section>
            </div>

            <aside className="right-column">
              <section className="card summary-card"><div className="summary-top"><div><div className="summary-label">VISIT SUMMARY</div><h2>Ready to review</h2></div><div className="summary-check"><Icon name="check" size={18} /></div></div><div className="summary-progress"><div className={patient.name ? "complete" : ""}><span>{patient.name ? <Icon name="check" size={11} /> : "1"}</span><small>Patient</small></div><i className={patient.name ? "complete" : ""} /><div className={items.length ? "complete" : ""}><span>{items.length ? <Icon name="check" size={11} /> : "2"}</span><small>Prescription</small></div><i className={items.length ? "complete" : ""} /><div><span>3</span><small>Print</small></div></div><div className="summary-details"><div><span>Patient</span><strong>{patient.name || "Not added yet"}</strong></div><div><span>Visit date</span><strong>{patient.date ? new Date(`${patient.date}T00:00:00`).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" }) : "—"}</strong></div><div><span>Medicines</span><strong>{items.length} {items.length === 1 ? "item" : "items"}</strong></div></div><div className="summary-total"><span>Estimated total</span><strong>₹{total.toFixed(2)}</strong></div>{notice && <p className="notice">{notice}</p>}<button className="button button-primary print-button" onClick={printPrescription}><Icon name="print" size={17} /> Print prescription <span className="button-shortcut">↗</span></button><p className="print-hint">Review the details before printing for your patient.</p></section>
              <section className="tip-card"><div className="tip-sparkle">✳</div><div><strong>A note for your workflow</strong><p>Medicine names and prices can be updated any time from <button onClick={() => setActiveModal("medicines")}>Manage medicines</button>.</p></div></section>
              <div className="privacy-note"><span className="privacy-dot" /> Your visit stays in this browser. No patient data is sent to a server.</div>
            </aside>
          </div>
          <footer className="app-footer"><span>{clinic.name} Desk <span className="footer-separator">·</span> A simple tool for better care</span><span>Prescription date is editable</span></footer>
        </div>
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
        <div className="print-document-title"><span>℞</span><strong>PRESCRIPTION</strong></div>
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
        <div className="print-rx-title"><strong>℞ &nbsp; MEDICINES & DOSAGE</strong></div>
        {items.length ? <table className="print-table"><thead><tr><th>#</th><th>MEDICINE</th><th>MORNING</th><th>AFTERNOON</th><th>EVENING</th><th>NIGHT</th><th>INSTRUCTIONS</th></tr></thead><tbody>{items.map((item, index) => <tr key={item.id}><td>{index + 1}</td><td><strong>{item.name}</strong>{item.strength && <small>{item.strength} · {item.form}</small>}</td><td>{item.morning || "0"}</td><td>{item.afternoon || "0"}</td><td>{item.evening || "0"}</td><td>{item.night || "0"}</td><td>{item.instructions || "—"}{item.duration && <small>{item.duration}</small>}</td></tr>)}</tbody></table> : <p className="print-no-medicines">No medicines prescribed.</p>}
        {notes && <div className="print-notes"><strong>NOTES / ADVICE</strong><p>{notes}</p></div>}
        <div className="print-signature">{clinic.doctorName && <strong>{clinic.doctorName}</strong>}<div /><span>DOCTOR SIGNATURE</span></div>
        <footer className="print-foot">{clinic.name}{clinic.phone && ` · ${clinic.phone}`}</footer>
      </section>

      {activeModal === "add-medicine" && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setActiveModal("")}><section className="modal"><div className="modal-heading"><div><div className="eyebrow">MEDICINE CATALOG</div><h2>Add a medicine</h2><p>Add an item to your clinic's medicine list.</p></div><button className="icon-button" onClick={() => setActiveModal("")}><Icon name="close" /></button></div><form onSubmit={saveMedicine}><div className="form-grid"><Field label="Medicine / item name *" className="span-2"><input autoFocus required placeholder="e.g. Paracetamol" value={draftMedicine.name} onChange={(e) => setDraftMedicine({ ...draftMedicine, name: e.target.value })} /></Field><Field label="Details / packing / composition" className="span-2"><input placeholder="e.g. 500 mg · pack of 10" value={draftMedicine.details} onChange={(e) => setDraftMedicine({ ...draftMedicine, details: e.target.value })} /></Field><Field label="Category"><select value={draftMedicine.category} onChange={(e) => setDraftMedicine({ ...draftMedicine, category: e.target.value })}>{medicineCategories.map((category) => <option key={category}>{category}</option>)}</select></Field><Field label="Item form"><select value={draftMedicine.form} onChange={(e) => setDraftMedicine({ ...draftMedicine, form: e.target.value })}><option>Tablet</option><option>Capsule</option><option>Syrup</option><option>Injection</option><option>IV fluid</option><option>Drops</option><option>Respule</option><option>Lotion</option><option>Gargle</option><option>Powder</option><option>Gel</option><option>Ointment</option><option>Cream</option><option>Surgical</option><option>Service</option><option>Other</option></select></Field><Field label="Unit price (₹)"><input type="number" min="0" step="0.01" placeholder="Not set" value={draftMedicine.price} onChange={(e) => setDraftMedicine({ ...draftMedicine, price: e.target.value })} /></Field></div><div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setActiveModal("")}>Cancel</button><button type="submit" className="button button-primary"><Icon name="plus" size={16} /> Add item</button></div></form></section></div>}

      {activeModal === "medicines" && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setActiveModal("")}><section className="modal catalog-modal"><div className="modal-heading"><div><div className="eyebrow">CLINIC SETTINGS</div><h2>Medicine & item list</h2><p>Edit names, details, categories, and prices whenever you need.</p></div><button className="icon-button" onClick={() => setActiveModal("")}><Icon name="close" /></button></div><div className="catalog-filters"><label className="catalog-search"><Icon name="search" size={16} /><input placeholder="Search items..." value={catalogQuery} onChange={(e) => setCatalogQuery(e.target.value)} /></label><select aria-label="Filter by category" value={catalogCategory} onChange={(e) => setCatalogCategory(e.target.value)}><option value="">All categories</option>{medicineCategories.map((category) => <option key={category}>{category}</option>)}</select></div><div className="catalog-list">{filteredCatalog.length ? filteredCatalog.map((medicine) => <div className="catalog-row" key={medicine.id}><div className="catalog-edit-fields"><input aria-label={`${medicine.name} item name`} value={medicine.name} onChange={(e) => persistMedicines(medicines.map((entry) => entry.id === medicine.id ? { ...entry, name: e.target.value } : entry))} /><input aria-label={`${medicine.name} details`} placeholder="Details / packing / composition" value={medicine.details || medicine.strength || ""} onChange={(e) => persistMedicines(medicines.map((entry) => entry.id === medicine.id ? { ...entry, details: e.target.value } : entry))} /><select aria-label={`${medicine.name} category`} value={medicine.category || medicineCategories[0]} onChange={(e) => persistMedicines(medicines.map((entry) => entry.id === medicine.id ? { ...entry, category: e.target.value } : entry))}>{medicineCategories.map((category) => <option key={category}>{category}</option>)}</select></div><label className="catalog-price"><span>₹</span><input aria-label={`${medicine.name} price`} type="number" min="0" step="0.01" placeholder="Not set" value={medicine.price ?? ""} onChange={(e) => persistMedicines(medicines.map((entry) => entry.id === medicine.id ? { ...entry, price: e.target.value } : entry))} /></label><button className="icon-button delete-button" aria-label={`Delete ${medicine.name}`} onClick={() => persistMedicines(medicines.filter((entry) => entry.id !== medicine.id))}><Icon name="trash" size={16} /></button></div>) : <div className="catalog-empty">{medicines.length ? "No items match these filters." : "Your medicine list is empty. Add an item to get started."}</div>}</div><div className="modal-actions"><button className="button button-quiet" onClick={() => { setActiveModal("add-medicine"); }}>+ Add item</button><button className="button button-primary" onClick={() => setActiveModal("")}>Done</button></div></section></div>}

      {activeModal === "clinic" && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setActiveModal("")}><section className="modal"><div className="modal-heading"><div><div className="eyebrow">PERSONALIZE YOUR PRINT</div><h2>Clinic & doctor details</h2><p>These details appear in the prescription header.</p></div><button className="icon-button" onClick={() => setActiveModal("")}><Icon name="close" /></button></div><form onSubmit={saveClinic}><div className="form-grid"><Field label="Clinic name" className="span-2"><input value={clinic.name} onChange={(e) => setClinic({ ...clinic, name: e.target.value })} /></Field><Field label="Doctor name"><input placeholder="Dr. name" value={clinic.doctorName} onChange={(e) => setClinic({ ...clinic, doctorName: e.target.value })} /></Field><Field label="Qualifications"><input placeholder="e.g. MBBS, MD" value={clinic.credentials} onChange={(e) => setClinic({ ...clinic, credentials: e.target.value })} /></Field><Field label="Registration number"><input value={clinic.registrationNumber} onChange={(e) => setClinic({ ...clinic, registrationNumber: e.target.value })} /></Field><Field label="Tagline"><input value={clinic.subtitle} onChange={(e) => setClinic({ ...clinic, subtitle: e.target.value })} /></Field><Field label="Phone"><input type="tel" value={clinic.phone} onChange={(e) => setClinic({ ...clinic, phone: e.target.value })} /></Field><Field label="Address" className="span-2"><input value={clinic.address} onChange={(e) => setClinic({ ...clinic, address: e.target.value })} /></Field></div><div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setActiveModal("")}>Cancel</button><button type="submit" className="button button-primary">Save details</button></div></form></section></div>}
    </div>
  );
}

export default App;
