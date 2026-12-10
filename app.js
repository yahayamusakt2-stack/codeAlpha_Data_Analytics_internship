/* ==========================================================================
   MEDFLOW 2.0 - APPLICATION LOGIC & STATE ENGINE
   HIPAA / GDPR Cell Architecture Demonstration
   ========================================================================== */

// Global Application State
const state = {
  activeRole: 'patient',
  activeSpecialty: 'All',
  selectedDoctor: null,
  selectedSlot: null,
  consultationActive: false,
  docActiveTab: 'notes',
  auditLogsCount: 1489,
  p95Latency: 142,
  hpaPods: 22,
  vitalValues: {
    hr: 74,
    bp: '120/80',
    spo2: 99,
    temp: 98.6
  }
};

// Doctors Dataset (NPI Verified)
const doctorsData = [
  {
    id: 'doc-001',
    name: 'Dr. Marcus Vance, MD',
    specialty: 'Cardiology',
    npi: '1847291048',
    hospital: 'St. Jude Heart Institute',
    rating: '4.9 ★ (128 reviews)',
    price: 150,
    copay: 25,
    avatar: 'C:/Users/USER/.gemini/antigravity/brain/4bea0e24-1920-4288-8fa8-0fe666f24ab8/doctor_male_1784893779691.jpg',
    slots: ['09:00 AM', '11:30 AM', '02:30 PM (Selected)', '04:15 PM']
  },
  {
    id: 'doc-002',
    name: 'Dr. Elena Rostova, MD',
    specialty: 'Cardiology',
    npi: '1982736451',
    hospital: 'Johns Hopkins Medical',
    rating: '5.0 ★ (210 reviews)',
    price: 180,
    copay: 30,
    avatar: 'C:/Users/USER/.gemini/antigravity/brain/4bea0e24-1920-4288-8fa8-0fe666f24ab8/doctor_female_1784893766123.jpg',
    slots: ['10:00 AM', '01:15 PM', '03:00 PM', '05:00 PM']
  },
  {
    id: 'doc-003',
    name: 'Dr. Aris Thorne, MD',
    specialty: 'Neurology',
    npi: '1293847501',
    hospital: 'NeuroCare Center',
    rating: '4.8 ★ (94 reviews)',
    price: 165,
    copay: 25,
    avatar: 'C:/Users/USER/.gemini/antigravity/brain/4bea0e24-1920-4288-8fa8-0fe666f24ab8/doctor_male_1784893779691.jpg',
    slots: ['08:30 AM', '12:00 PM', '02:00 PM', '04:30 PM']
  },
  {
    id: 'doc-004',
    name: 'Dr. Sophia Lin, MD',
    specialty: 'Dermatology',
    npi: '1738204912',
    hospital: 'Pacific Skin Clinic',
    rating: '4.9 ★ (156 reviews)',
    price: 140,
    copay: 20,
    avatar: 'C:/Users/USER/.gemini/antigravity/brain/4bea0e24-1920-4288-8fa8-0fe666f24ab8/doctor_female_1784893766123.jpg',
    slots: ['09:15 AM', '11:00 AM', '01:30 PM', '03:45 PM']
  }
];

// Patient EMR Dataset
const patientRecords = [
  {
    date: '2024-10-12',
    type: 'Cardiology Follow-Up',
    doctor: 'Dr. Marcus Vance, MD',
    diagnosis: 'Benign PACs; Normal Resting ECG',
    hash: '0x8f2a...c94b'
  },
  {
    date: '2024-05-04',
    type: 'Annual Physical & Blood Panel',
    doctor: 'Dr. Elena Rostova, MD',
    diagnosis: 'Lipids normal; HbA1c 5.4%',
    hash: '0x3e1d...a882'
  },
  {
    date: '2023-11-20',
    type: 'Telehealth Consult',
    doctor: 'Dr. Aris Thorne, MD',
    diagnosis: 'Tension headache; Rest prescribed',
    hash: '0x7b9c...f110'
  }
];

// Doctor Queue Dataset
const doctorQueue = [
  { id: 'p-1', name: 'Sarah Jenkins', time: '02:30 PM', reason: 'Intermittent Palpitations', status: 'In Waiting Room', active: true },
  { id: 'p-2', name: 'David Miller', time: '03:15 PM', reason: 'BP Prescription Refill', status: 'Scheduled', active: false },
  { id: 'p-3', name: 'Emma Watson', time: '04:00 PM', reason: 'Post-Op ECG Review', status: 'Scheduled', active: false }
];

// Initial Setup when DOM loads
document.addEventListener('DOMContentLoaded', () => {
  renderDoctors();
  renderPatientRecords();
  renderDoctorQueue();
  renderAuditLogs();
  initSignatureCanvas();
  startLatencyChartAnimation();
  startVitalsTicker();
  initReferenceMed();
});

// Role Switcher Navigation
function switchRole(role) {
  state.activeRole = role;
  
  // Update Buttons
  document.querySelectorAll('.role-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.role === role);
  });

  // Update View Panels
  document.querySelectorAll('.view-panel').forEach(panel => {
    panel.classList.remove('active');
  });

  const targetPanel = document.getElementById(`${role}-view`);
  if (targetPanel) {
    targetPanel.classList.add('active');
  }

  showToast(`Switched to ${role.toUpperCase()} View. Role-Based Access Control (RBAC) applied.`);
  triggerAuditLog('ROLE_SWITCH', `User switched context to ${role.toUpperCase()}`);
}

// Render Doctors Cards
function renderDoctors() {
  const container = document.getElementById('doctors-grid-container');
  if (!container) return;

  const filtered = state.activeSpecialty === 'All' 
    ? doctorsData 
    : doctorsData.filter(d => d.specialty === state.activeSpecialty);

  container.innerHTML = filtered.map(doc => `
    <div class="doctor-card glass-card">
      <div>
        <div class="doc-card-top">
          <img src="${doc.avatar}" alt="${doc.name}" class="doc-thumb" />
          <div>
            <h3 class="doc-name">${doc.name}</h3>
            <span class="doc-spec">${doc.specialty}</span>
            <p class="doc-meta">${doc.hospital}</p>
            <div class="rating-badge">${doc.rating}</div>
          </div>
        </div>
      </div>
      <div class="doc-card-bottom">
        <span class="price-text">$${doc.price} <small>/ visit</small></span>
        <button class="btn btn-primary glow-btn" onclick="openBookingModal('${doc.id}')">
          📅 Book Slot
        </button>
      </div>
    </div>
  `).join('');
}

// Specialty Filter Buttons
function filterDoctors(specialty) {
  state.activeSpecialty = specialty;
  document.querySelectorAll('#specialty-filters .pill').forEach(pill => {
    pill.classList.toggle('active', pill.innerText.includes(specialty));
  });
  renderDoctors();
}

// Render Patient EMR Table
function renderPatientRecords() {
  const tbody = document.getElementById('patient-records-tbody');
  if (!tbody) return;

  tbody.innerHTML = patientRecords.map(rec => `
    <tr>
      <td>${rec.date}</td>
      <td><strong>${rec.type}</strong></td>
      <td>${rec.doctor}</td>
      <td>${rec.diagnosis}</td>
      <td><span class="hash-code">${rec.hash}</span></td>
      <td>
        <button class="btn btn-sm btn-outline" onclick="triggerAuditLog('EMR_VIEW', 'Viewed Record ${rec.hash}')">
          🔍 Inspect EMR
        </button>
      </td>
    </tr>
  `).join('');
}

// Booking Modal Logic
function openBookingModal(docId) {
  const doc = doctorsData.find(d => d.id === docId);
  if (!doc) return;

  state.selectedDoctor = doc;
  state.selectedSlot = doc.slots[2] || doc.slots[0];

  document.getElementById('modal-doc-name').innerText = doc.name;
  document.getElementById('modal-doc-specialty').innerText = `${doc.specialty} • ${doc.hospital}`;
  document.getElementById('modal-doc-npi').innerText = `NPI #${doc.npi}`;
  document.getElementById('modal-doc-price').innerText = `$${doc.price}.00 / session`;
  document.getElementById('modal-doc-img').src = doc.avatar;
  
  document.getElementById('copay-original').innerText = `$${doc.price}.00`;
  document.getElementById('copay-final').innerText = `$${doc.copay}.00`;

  // Render Slots
  const slotPicker = document.getElementById('slot-picker-container');
  slotPicker.innerHTML = doc.slots.map(s => `
    <button type="button" class="slot-btn ${s === state.selectedSlot ? 'selected' : ''}" onclick="selectSlot(this, '${s}')">
      ${s}
    </button>
  `).join('');

  document.getElementById('booking-modal').classList.add('active');
  triggerAuditLog('APPOINTMENT_START_BOOK', `Initiated booking for ${doc.name}`);
}

function selectSlot(btnElement, slotText) {
  document.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('selected'));
  btnElement.classList.add('selected');
  state.selectedSlot = slotText;
}

function closeBookingModal() {
  document.getElementById('booking-modal').classList.remove('active');
}

function handleBookingSubmit(event) {
  event.preventDefault();
  closeBookingModal();
  
  showToast(`🔒 Appointment booked with ${state.selectedDoctor.name} for ${state.selectedSlot}! Distributed Redis Lock acquired.`);
  triggerAuditLog('APPOINTMENT_COMMITTED', `Booked ${state.selectedDoctor.id} at ${state.selectedSlot}`);
}

// Telehealth Video Consultation Modal
function openConsultationModal() {
  document.getElementById('consultation-modal').classList.add('active');
  state.consultationActive = true;
  triggerAuditLog('WEBRTC_ROOM_JOIN', 'Patient joined room MD-902-88');
}

function launchDoctorVideoCall() {
  switchRole('patient');
  openConsultationModal();
}

function closeConsultationModal() {
  document.getElementById('consultation-modal').classList.remove('active');
  state.consultationActive = false;
}

function toggleCallMedia(type) {
  const btn = document.getElementById(`btn-${type}`);
  if (!btn) return;
  const isMic = type === 'mic';
  const isActive = btn.classList.contains('active');
  
  if (isActive) {
    btn.classList.remove('active');
    btn.innerText = isMic ? '🎙️ Mic Off' : '📷 Cam Off';
    showToast(`${isMic ? 'Microphone' : 'Camera'} muted.`);
  } else {
    btn.classList.add('active');
    btn.innerText = isMic ? '🎤 Mic On' : '📹 Cam On';
    showToast(`${isMic ? 'Microphone' : 'Camera'} enabled.`);
  }
}

function toggleScreenShare() {
  const btn = document.getElementById('btn-screen');
  const isActive = btn.classList.contains('active');
  if (isActive) {
    btn.classList.remove('active');
    showToast('Screen sharing stopped.');
  } else {
    btn.classList.add('active');
    showToast('Screen sharing medical record stream (E2EE active).');
  }
}

function endVideoCall() {
  closeConsultationModal();
  showToast('Telehealth session concluded. Encounter summary synced to Vault.');
  triggerAuditLog('WEBRTC_ROOM_LEAVE', 'Session ended in room MD-902-88');
}

function sendChatMessage(e) {
  e.preventDefault();
  const input = document.getElementById('chat-input-text');
  const txt = input.value.trim();
  if (!txt) return;

  const box = document.getElementById('chat-messages-container');
  const msgEl = document.createElement('div');
  msgEl.className = 'chat-msg';
  msgEl.innerHTML = `<span class="msg-author text-cyan">You</span><span class="msg-body">${escapeHtml(txt)}</span>`;
  box.appendChild(msgEl);
  box.scrollTop = box.scrollHeight;
  input.value = '';

  // Doctor simulated response after 1.5s
  setTimeout(() => {
    const docMsg = document.createElement('div');
    docMsg.className = 'chat-msg doc';
    docMsg.innerHTML = `<span class="msg-author">Dr. Marcus Vance</span><span class="msg-body">Received loud and clear. Let me review your latest ECG trace.</span>`;
    box.appendChild(docMsg);
    box.scrollTop = box.scrollHeight;
  }, 1500);
}

// Doctor EHR Workspace Functions
function renderDoctorQueue() {
  const container = document.getElementById('doctor-patient-queue');
  if (!container) return;

  container.innerHTML = doctorQueue.map(item => `
    <div class="queue-item ${item.active ? 'active' : ''}" onclick="selectQueuePatient('${item.id}')">
      <div style="display:flex; justify-shadow:space-between; justify-content:space-between; align-items:center;">
        <span class="q-name">${item.name}</span>
        <span class="badge-tag ${item.active ? 'green' : 'cyan'}">${item.status}</span>
      </div>
      <span class="q-meta">Time: ${item.time} • ${item.reason}</span>
    </div>
  `).join('');
}

function selectQueuePatient(pId) {
  doctorQueue.forEach(q => q.active = (q.id === pId));
  renderDoctorQueue();
  const p = doctorQueue.find(q => q.id === pId);
  if (p) {
    document.getElementById('ehr-patient-name').innerText = p.name;
    showToast(`Loaded EHR Record for ${p.name}`);
    triggerAuditLog('EHR_PATIENT_LOAD', `Doctor accessed patient EMR for ${p.name}`);
  }
}

function switchDocTab(tabName) {
  state.docActiveTab = tabName;
  document.querySelectorAll('.tab-navigation .tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('onclick').includes(tabName));
  });
  document.querySelectorAll('.doc-tab-content').forEach(c => c.classList.remove('active'));
  const target = document.getElementById(`doc-tab-${tabName}`);
  if (target) target.classList.add('active');
}

function saveEhrRecord() {
  const notes = document.getElementById('clinical-so-notes').value;
  const assessment = document.getElementById('clinical-assessment').value;
  
  showToast('🔒 Clinical Encounter signed & committed to Vault with QLDB cryptographic hash!');
  triggerAuditLog('EHR_RECORD_SAVE', `Committed SOAP Notes: ${assessment.slice(0, 30)}...`);
}

// Digital Signature Canvas
let isDrawing = false;
let sigCanvas, sigCtx;

function initSignatureCanvas() {
  sigCanvas = document.getElementById('signature-canvas');
  if (!sigCanvas) return;
  sigCtx = sigCanvas.getContext('2d');
  sigCtx.strokeStyle = '#000000';
  sigCtx.lineWidth = 2.5;
  sigCtx.lineCap = 'round';

  sigCanvas.addEventListener('mousedown', (e) => {
    isDrawing = true;
    sigCtx.beginPath();
    sigCtx.moveTo(e.offsetX, e.offsetY);
  });

  sigCanvas.addEventListener('mousemove', (e) => {
    if (!isDrawing) return;
    sigCtx.lineTo(e.offsetX, e.offsetY);
    sigCtx.stroke();
  });

  sigCanvas.addEventListener('mouseup', () => isDrawing = false);
  sigCanvas.addEventListener('mouseleave', () => isDrawing = false);
}

function clearSignatureCanvas() {
  if (!sigCtx || !sigCanvas) return;
  sigCtx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
}

function dispatchPrescription() {
  const drug = document.getElementById('rx-drug-name').value;
  const dosage = document.getElementById('rx-dosage').value;
  const pharmacy = document.getElementById('rx-pharmacy').value;

  showToast(`📡 Digital Prescription for ${drug} dispatched via secure API to ${pharmacy}!`);
  triggerAuditLog('PRESCRIPTION_DISPATCH', `Dispatched Rx ${drug} to ${pharmacy}`);
}

// Admin Observability & Audit Log Engine
const auditLogsData = [
  { time: '04:47:10', user: 'USR-8912 (Dr. Rostova)', svc: 'Clinical Vault', action: 'READ_PATIENT_EMR', res: 'REC-90182', hash: '8f2a7b...19e0', pii: 'ENCRYPTED' },
  { time: '04:46:55', user: 'USR-3041 (S. Jenkins)', svc: 'Identity Svc', action: 'AUTH_MFA_SUCCESS', res: 'SESS-4410', hash: '3e1d90...b44a', pii: 'SCRUBBED' },
  { time: '04:45:20', user: 'SYSTEM (HPA Engine)', svc: 'Gateway Envoy', action: 'SCALE_UP_PODS', res: 'HPA-CELL-02', hash: '7c8a11...e201', pii: 'N/A' },
  { time: '04:44:05', user: 'USR-8912 (Dr. Rostova)', svc: 'Prescription API', action: 'DISPATCH_RX', res: 'RX-77182', hash: '5f9920...a011', pii: 'ENCRYPTED' }
];

function renderAuditLogs() {
  const tbody = document.getElementById('admin-audit-tbody');
  if (!tbody) return;

  tbody.innerHTML = auditLogsData.map(log => `
    <tr>
      <td>${log.time}</td>
      <td><strong>${log.user}</strong></td>
      <td><span class="badge-sm">${log.svc}</span></td>
      <td><span class="badge-tag green">${log.action}</span></td>
      <td>${log.res}</td>
      <td><span class="hash-code">${log.hash}</span></td>
      <td><span class="badge-tag cyan">${log.pii}</span></td>
    </tr>
  `).join('');

  document.getElementById('audit-log-count').innerText = `${state.auditLogsCount} Records`;
}

function triggerAuditLog(actionType, detail) {
  const now = new Date();
  const timeStr = now.toTimeString().split(' ')[0];
  const randHash = '0x' + Math.random().toString(16).substr(2, 8) + '...' + Math.random().toString(16).substr(2, 4);
  
  auditLogsData.unshift({
    time: timeStr,
    user: state.activeRole === 'doctor' ? 'USR-8912 (Dr. Rostova)' : 'USR-3041 (S. Jenkins)',
    svc: 'Clinical Vault (QLDB)',
    action: actionType,
    res: `RES-${Math.floor(Math.random()*9000+1000)}`,
    hash: randHash,
    pii: 'ENCRYPTED'
  });

  state.auditLogsCount++;
  if (auditLogsData.length > 8) auditLogsData.pop();
  renderAuditLogs();
}

function simulateLoadSpike() {
  state.p95Latency = Math.floor(Math.random() * 40 + 170); // Jump up to ~185ms
  state.hpaPods += 4;
  document.getElementById('p95-latency-val').innerText = `${state.p95Latency} ms`;
  document.getElementById('hpa-pod-count').innerText = `${state.hpaPods} Pods Active`;
  
  showToast(`⚡ Traffic Spike Triggered! HPA auto-scaled +4 pods to keep P95 latency < 200ms.`);
  triggerAuditLog('HPA_AUTO_SCALE', `Scaled up to ${state.hpaPods} pods due to RPS load`);
}

function simulateSecurityAudit() {
  showToast('🛡️ Pen-Test Scan Complete: 0 vulnerabilities found. SAST/DAST passed with zero compliance alerts!');
  triggerAuditLog('SECURITY_AUDIT_PASS', 'SAST/DAST scanner verified zero PII leaks');
}

function clearAuditLogsDemo() {
  renderAuditLogs();
  showToast('Audit log digest refreshed from Amazon QLDB stream.');
}

// Animated Latency SVG Chart
function startLatencyChartAnimation() {
  const svg = document.getElementById('latency-svg-chart');
  if (!svg) return;

  const points = [140, 138, 145, 142, 150, 141, 139, 144, 142, 146, 143];

  function draw() {
    let pathD = 'M 0 ' + (150 - points[0]);
    const step = 500 / (points.length - 1);
    
    for (let i = 1; i < points.length; i++) {
      pathD += ` L ${i * step} ${150 - (points[i] * 0.8)}`;
    }

    svg.innerHTML = `
      <!-- Target SLA Line at 200ms -->
      <line x1="0" y1="30" x2="500" y2="30" stroke="#EF4444" stroke-width="1.5" stroke-dasharray="4,4" />
      <text x="430" y="24" fill="#EF4444" font-size="10" font-family="sans-serif">SLA 200ms</text>

      <!-- Active Latency Curve -->
      <path d="${pathD}" fill="none" stroke="#00E5FF" stroke-width="2.5" />
    `;
  }

  draw();
  setInterval(() => {
    points.shift();
    const nextVal = Math.floor(135 + Math.random() * 20);
    points.push(nextVal);
    document.getElementById('p95-latency-val').innerText = `${nextVal} ms`;
    draw();
  }, 2500);
}

// Live Vitals Ticker Simulation
function startVitalsTicker() {
  setInterval(() => {
    if (state.activeRole === 'doctor') {
      const hrEl = document.getElementById('vital-hr');
      if (hrEl) {
        const newHr = 72 + Math.floor(Math.random() * 5 - 2);
        hrEl.innerText = newHr;
      }
    }
  }, 3000);
}

// Toast System
function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>${message}</span>`;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease-out';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function scrollToSection(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

function escapeHtml(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}

/* ==========================================================================
   REFERENCE MED (CLINICAL & RX SUITE) MODULE ENGINE
   ========================================================================== */

// Reference Med State Extensions
state.activeRefTab = 'meds';
state.selectedRefClass = 'All';
state.selectedRefLabCategory = 'All';
state.selectedInteractionDrugs = ['Metoprolol Succinate 25mg', 'Diltiazem Hydrochloride 120mg'];

// Reference Med Datasets
const refMedicationsData = [
  {
    id: 'rx-1',
    name: 'Metoprolol Succinate',
    generic: 'Metoprolol (Extended Release)',
    class: 'Cardiovascular',
    subclass: 'Beta-1 Selective Blocker',
    dosage: '25mg - 200mg once daily',
    indications: 'Hypertension, Angina Pectoris, Heart Failure (NYHA Class II-III).',
    contraindications: 'Severe bradycardia, 2nd/3rd degree AV block, cardiogenic shock.',
    warning: 'Black Box: Do not abruptly discontinue; taper over 1-2 weeks to avoid rebound angina or MI.',
    sideEffects: 'Fatigue, dizziness, bradycardia, hypotension, cold extremities.'
  },
  {
    id: 'rx-2',
    name: 'Amoxicillin Trihydrate',
    generic: 'Amoxicillin',
    class: 'Antibiotics',
    subclass: 'Aminopenicillin',
    dosage: '500mg - 875mg every 8-12 hours',
    indications: 'ENT infections, lower respiratory tract infections, UTI, H. pylori eradication.',
    contraindications: 'History of severe hypersensitivity / anaphylaxis to penicillins or cephalosporins.',
    warning: 'Clostridioides difficile-associated diarrhea (CDAD) risk with prolonged broad-spectrum use.',
    sideEffects: 'Nausea, rash, diarrhea, vomiting, oral candidiasis.'
  },
  {
    id: 'rx-3',
    name: 'Lisinopril',
    generic: 'Lisinopril',
    class: 'Cardiovascular',
    subclass: 'ACE Inhibitor',
    dosage: '10mg - 40mg once daily',
    indications: 'Essential hypertension, heart failure post-MI, renal protection in Type 2 Diabetes.',
    contraindications: 'Pregnancy (Black Box), history of ACEi-induced angioedema, bilateral renal artery stenosis.',
    warning: 'Black Box: Discontinue immediately upon pregnancy detection due to fetal renal toxicity.',
    sideEffects: 'Dry persistent cough, hyperkalemia, dizziness, elevated serum creatinine.'
  },
  {
    id: 'rx-4',
    name: 'Atorvastatin Calcium',
    generic: 'Atorvastatin',
    class: 'Endocrine',
    subclass: 'HMG-CoA Reductase Inhibitor (Statin)',
    dosage: '10mg - 80mg once daily in evening',
    indications: 'Primary hypercholesterolemia, ASCVD risk reduction, primary prevention of CV events.',
    contraindications: 'Active liver disease, unexplained persistent elevation of serum transaminases, pregnancy/lactation.',
    warning: 'Myopathy and rhabdomyolysis risk increases with concurrent CYP3A4 inhibitors or fibrates.',
    sideEffects: 'Myalgia, elevated LFTs, dyspepsia, arthralgia.'
  },
  {
    id: 'rx-5',
    name: 'Magnesium Glycinate',
    generic: 'Magnesium Bisglycinate',
    class: 'Endocrine',
    subclass: 'Mineral / Electrolyte Supplement',
    dosage: '200mg - 400mg daily with meals',
    indications: 'Hypomagnesemia, muscle cramp prophylaxis, adjunctive support for anxiety & cardiac rhythm stability.',
    contraindications: 'Severe renal failure (eGFR < 30 mL/min) without monitoring.',
    warning: 'May reduce oral absorption of fluoroquinolones and tetracyclines if taken simultaneously.',
    sideEffects: 'Loose stools at high doses, mild GI upset.'
  },
  {
    id: 'rx-6',
    name: 'Spironolactone',
    generic: 'Spironolactone',
    class: 'Cardiovascular',
    subclass: 'Aldosterone Antagonist / Potassium-Sparing Diuretic',
    dosage: '25mg - 100mg daily',
    indications: 'HFrEF (NYHA Class II-IV), primary hyperaldosteronism, refractory edema in cirrhosis.',
    contraindications: 'Hyperkalemia (K+ > 5.0 mEq/L), Addison disease, acute renal impairment.',
    warning: 'Monitor serum potassium and renal function closely within 1 week of initiation.',
    sideEffects: 'Hyperkalemia, gynecomastia, menstrual irregularities, dizziness.'
  },
  {
    id: 'rx-7',
    name: 'Diltiazem Hydrochloride',
    generic: 'Diltiazem',
    class: 'Cardiovascular',
    subclass: 'Non-Dihydropyridine Calcium Channel Blocker',
    dosage: '120mg - 360mg daily (ER formulation)',
    indications: 'Atrial fibrillation rate control, chronic stable angina, hypertension.',
    contraindications: 'Sick sinus syndrome, 2nd/3rd degree AV block without pacemaker, severe hypotension.',
    warning: 'Additive negative inotropic and chronotropic effects when combined with beta-blockers.',
    sideEffects: 'Peripheral edema, bradycardia, 1st-degree AV block, constipation.'
  },
  {
    id: 'rx-8',
    name: 'Sertraline Hydrochloride',
    generic: 'Sertraline',
    class: 'Analgesics',
    subclass: 'SSRI Antidepressant / Anxiolytic',
    dosage: '50mg - 200mg daily in morning or evening',
    indications: 'Major depressive disorder, panic disorder, PTSD, generalized anxiety disorder.',
    contraindications: 'Concomitant use of MAOIs or pimozide.',
    warning: 'Black Box: Increased risk of suicidal thinking and behavior in children, adolescents, and young adults.',
    sideEffects: 'Insomnia, sexual dysfunction, nausea, tremors, hyponatremia.'
  }
];

const refInteractionsData = [
  {
    pair: ['Metoprolol Succinate 25mg', 'Diltiazem Hydrochloride 120mg'],
    severity: 'high',
    title: 'Severe Risk of Bradycardia, AV Block & Hypotension',
    description: 'Combining a beta-blocker (Metoprolol) with a non-dihydropyridine CCB (Diltiazem) causes potent additive AV node conduction depression and negative inotropy. Requires close ECG monitoring.'
  },
  {
    pair: ['Lisinopril 10mg', 'Spironolactone 25mg'],
    severity: 'high',
    title: 'Severe Risk of Life-Threatening Hyperkalemia',
    description: 'Concurrent administration of ACE Inhibitor and Aldosterone Antagonist significantly impairs potassium excretion. Serum K+ levels must be monitored closely.'
  },
  {
    pair: ['Atorvastatin 20mg', 'Diltiazem Hydrochloride 120mg'],
    severity: 'moderate',
    title: 'Increased Statin Exposure & Myopathy Risk',
    description: 'Diltiazem inhibits hepatic CYP3A4 metabolism of Atorvastatin, increasing statin plasma levels by ~2-fold. Limit Atorvastatin dose to max 20mg/day.'
  },
  {
    pair: ['Metoprolol Succinate 25mg', 'Lisinopril 10mg'],
    severity: 'low',
    title: 'Synergistic Antihypertensive Effect',
    description: 'Common therapeutic combination for HF and hypertension. Monitor for symptomatic orthostatic hypotension during initiation.'
  }
];

const refLabsData = [
  {
    name: 'Serum Potassium (K+)',
    category: 'Metabolic',
    range: '3.5 - 5.0 mEq/L',
    unit: 'mEq/L',
    lowIndication: 'Hypokalemia: Muscle weakness, cramps, U-waves on ECG, cardiac arrhythmias.',
    highIndication: 'Hyperkalemia: Peaked T-waves, QRS widening, lethal ventricular arrhythmias.'
  },
  {
    name: 'Hemoglobin (Hgb)',
    category: 'Hematology',
    range: '13.8 - 17.2 g/dL (Male) | 12.1 - 15.1 g/dL (Female)',
    unit: 'g/dL',
    lowIndication: 'Anemia: Fatigue, pallor, shortness of breath, tachycardia.',
    highIndication: 'Polycythemia: Erythrocytosis, hyperviscosity, cyanosis, thrombosis risk.'
  },
  {
    name: 'Glycated Hemoglobin (HbA1c)',
    category: 'Metabolic',
    range: '< 5.7% (Normal) | 5.7 - 6.4% (Prediabetes) | ≥ 6.5% (Diabetes)',
    unit: '%',
    lowIndication: 'Hypoglycemia risk in patients treated with insulin or sulfonylureas.',
    highIndication: 'Uncontrolled hyperglycemia, risk of micro/macrovascular diabetic complications.'
  },
  {
    name: 'Troponin I (High Sensitivity)',
    category: 'Cardiac',
    range: '< 0.04 ng/mL (Normal Baseline)',
    unit: 'ng/mL',
    lowIndication: 'Normal cardiac biomarker baseline; low likelihood of acute coronary syndrome.',
    highIndication: 'Myocardial Infarction / Ischemia: Acute myocardial injury, myocarditis, PE.'
  },
  {
    name: 'Serum Creatinine',
    category: 'Metabolic',
    range: '0.74 - 1.35 mg/dL (Male) | 0.59 - 1.04 mg/dL (Female)',
    unit: 'mg/dL',
    lowIndication: 'Low muscle mass, severe liver disease, muscle wasting disorders.',
    highIndication: 'Acute Kidney Injury (AKI), Chronic Kidney Disease (CKD), renal hypoperfusion.'
  },
  {
    name: 'Total Cholesterol',
    category: 'Lipids',
    range: '< 200 mg/dL (Desirable) | 200 - 239 (Borderline) | ≥ 240 (High)',
    unit: 'mg/dL',
    lowIndication: 'Malnutrition, severe liver dysfunction, hyperthyroidism.',
    highIndication: 'Atherosclerotic Cardiovascular Disease (ASCVD) risk, CAD.'
  },
  {
    name: 'White Blood Cell Count (WBC)',
    category: 'Hematology',
    range: '4,500 - 11,000 / µL',
    unit: '/ µL',
    lowIndication: 'Leukopenia: Bone marrow suppression, severe viral infection, aplastic anemia.',
    highIndication: 'Leukocytosis: Bacterial infection, systemic inflammation, leukemia, tissue necrosis.'
  },
  {
    name: 'Platelet Count (PLT)',
    category: 'Hematology',
    range: '150,000 - 450,000 / µL',
    unit: '/ µL',
    lowIndication: 'Thrombocytopenia: Increased bleeding risk, petechiae, ITP, drug-induced.',
    highIndication: 'Thrombocytosis: Reactive inflammation, essential thrombocythemia, hypercoagulability.'
  }
];

const refIcdData = [
  { code: 'I10', category: 'Cardiovascular', desc: 'Essential (primary) hypertension', note: 'Document end-organ status and baseline BP readings.' },
  { code: 'E11.9', category: 'Endocrine', desc: 'Type 2 diabetes mellitus without complications', note: 'Specify current HbA1c and oral hypoglycemic agents.' },
  { code: 'I48.91', category: 'Cardiovascular', desc: 'Unspecified atrial fibrillation', note: 'Document paroxysmal vs persistent, CHA2DS2-VASc score.' },
  { code: 'G43.909', category: 'Neurology', desc: 'Migraine, unspecified, not intractable, without status migrainosus', note: 'Specify aura presence and abortive therapy frequency.' },
  { code: 'J45.909', category: 'Pulmonology', desc: 'Unspecified asthma, uncomplicated', note: 'Document daytime/nighttime symptom frequency and SABA use.' },
  { code: 'E78.5', category: 'Metabolic', desc: 'Hyperlipidemia, unspecified', note: 'Attach lipid panel report and statin intolerance history.' },
  { code: 'M25.561', category: 'Orthopedics', desc: 'Pain in right knee', note: 'Document weight-bearing capacity and radiographic findings.' },
  { code: 'F41.1', category: 'Psychiatry', desc: 'Generalized anxiety disorder', note: 'Include GAD-7 screening score and psychotherapy plan.' }
];

// Initialize Reference Med Component
function initReferenceMed() {
  renderRefMedications();
  renderInteractionCheckboxes();
  evaluateInteractions();
  renderRefLabs();
  renderIcdCodes();
  calcEgfr();
  calcBmi();
  calcMap();
  calcPedDose();
}

// Sub Tab Switcher inside Reference Med
function switchRefTab(tabName) {
  state.activeRefTab = tabName;
  
  document.querySelectorAll('.ref-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('onclick').includes(`'${tabName}'`));
  });

  document.querySelectorAll('.ref-tab-content').forEach(content => {
    content.classList.remove('active');
  });

  const target = document.getElementById(`ref-tab-${tabName}`);
  if (target) target.classList.add('active');

  triggerAuditLog('REFMED_TAB', `Viewed Reference Med tab: ${tabName.toUpperCase()}`);
}

// Render Medication Library Cards
function renderRefMedications() {
  const container = document.getElementById('ref-meds-container');
  if (!container) return;

  const query = (document.getElementById('rx-search-input')?.value || '').toLowerCase().trim();

  const filtered = refMedicationsData.filter(med => {
    const matchesClass = state.selectedRefClass === 'All' || med.class === state.selectedRefClass;
    const matchesQuery = !query || 
      med.name.toLowerCase().includes(query) || 
      med.generic.toLowerCase().includes(query) || 
      med.class.toLowerCase().includes(query) || 
      med.subclass.toLowerCase().includes(query) ||
      med.indications.toLowerCase().includes(query);
    return matchesClass && matchesQuery;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="glass-card panel-padded text-center" style="grid-column: 1 / -1;">
        <p class="text-sub">No medications matching your query "${escapeHtml(query)}" were found.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(med => `
    <div class="med-card glass-card">
      <div>
        <div class="med-card-header">
          <div>
            <h3 class="med-title">${med.name}</h3>
            <span class="med-generic">Generic: ${med.generic}</span>
          </div>
          <span class="med-class-tag">${med.class}</span>
        </div>
        <div class="med-monograph-section">
          <strong>Subclass / Mech:</strong> ${med.subclass}
        </div>
        <div class="med-monograph-section">
          <strong>Standard Dosage:</strong> ${med.dosage}
        </div>
        <div class="med-monograph-section">
          <strong>Indications:</strong> ${med.indications}
        </div>
        <div class="med-monograph-section">
          <strong>Contraindications:</strong> ${med.contraindications}
        </div>
      </div>
      <div>
        ${med.warning ? `<div class="med-warning-alert">⚠️ ${med.warning}</div>` : ''}
        <button class="btn btn-sm btn-outline width-100 margin-top-md" onclick="quickAddInteractionDrug('${escapeHtml(med.name)}')">
          ⚡ Add to Interaction Analyzer
        </button>
      </div>
    </div>
  `).join('');
}

function filterRefMedClass(className) {
  state.selectedRefClass = className;
  document.querySelectorAll('#rx-class-filters .pill').forEach(pill => {
    pill.classList.toggle('active', pill.innerText.includes(className));
  });
  renderRefMedications();
}

function filterRefMeds() {
  renderRefMedications();
}

// Interaction Checker Functions
const availableInteractionDrugs = [
  'Metoprolol Succinate 25mg',
  'Diltiazem Hydrochloride 120mg',
  'Lisinopril 10mg',
  'Spironolactone 25mg',
  'Atorvastatin 20mg',
  'Amoxicillin 500mg',
  'Sertraline 50mg',
  'Magnesium Glycinate 400mg'
];

function renderInteractionCheckboxes() {
  const container = document.getElementById('interaction-drug-options');
  if (!container) return;

  container.innerHTML = availableInteractionDrugs.map(drug => {
    const isChecked = state.selectedInteractionDrugs.includes(drug);
    return `
      <label class="drug-check-label">
        <input type="checkbox" value="${drug}" ${isChecked ? 'checked' : ''} onchange="toggleInteractionDrug('${drug}')" />
        <span>${drug}</span>
      </label>
    `;
  }).join('');
}

function toggleInteractionDrug(drugName) {
  if (state.selectedInteractionDrugs.includes(drugName)) {
    state.selectedInteractionDrugs = state.selectedInteractionDrugs.filter(d => d !== drugName);
  } else {
    state.selectedInteractionDrugs.push(drugName);
  }
  evaluateInteractions();
}

function quickAddInteractionDrug(drugName) {
  const matched = availableInteractionDrugs.find(d => d.toLowerCase().includes(drugName.toLowerCase()));
  if (matched && !state.selectedInteractionDrugs.includes(matched)) {
    state.selectedInteractionDrugs.push(matched);
  }
  switchRefTab('interactions');
  renderInteractionCheckboxes();
  evaluateInteractions();
  showToast(`Added ${drugName} to Drug Interaction Analyzer.`);
}

function evaluateInteractions() {
  const container = document.getElementById('interaction-results-container');
  if (!container) return;

  if (state.selectedInteractionDrugs.length < 2) {
    container.innerHTML = `
      <div class="glass-card panel-padded text-center">
        <p class="text-sub">Please select at least 2 medications above to calculate drug-drug interaction matrix.</p>
      </div>
    `;
    return;
  }

  // Check pairs against refInteractionsData
  const activeInteractions = [];
  const selected = state.selectedInteractionDrugs;

  for (let i = 0; i < selected.length; i++) {
    for (let j = i + 1; j < selected.length; j++) {
      const d1 = selected[i];
      const d2 = selected[j];

      const match = refInteractionsData.find(rule => 
        (rule.pair.includes(d1) && rule.pair.includes(d2)) ||
        (rule.pair[0].split(' ')[0] === d1.split(' ')[0] && rule.pair[1].split(' ')[0] === d2.split(' ')[0]) ||
        (rule.pair[1].split(' ')[0] === d1.split(' ')[0] && rule.pair[0].split(' ')[0] === d2.split(' ')[0])
      );

      if (match) {
        activeInteractions.push(match);
      }
    }
  }

  if (activeInteractions.length === 0) {
    container.innerHTML = `
      <div class="glass-card panel-padded text-center">
        <span class="badge-tag green margin-bottom-sm">🟢 No Major Interactions Detected</span>
        <p class="text-sub margin-top-xs">No known high-risk pharmacological drug-drug interactions found among selected regimen: <strong>${selected.join(', ')}</strong>.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = activeInteractions.map(item => `
    <div class="interaction-alert-card severity-${item.severity}">
      <div class="flex-between">
        <span class="interaction-pair">${item.pair.join(' ⚡ ')}</span>
        <span class="severity-tag ${item.severity}">${item.severity} Risk</span>
      </div>
      <h4 style="margin: 4px 0; color: #fff;">${item.title}</h4>
      <p style="font-size: 0.84rem; color: rgba(255,255,255,0.85);">${item.description}</p>
    </div>
  `).join('');

  triggerAuditLog('DRUG_INTERACTION_CHECK', `Evaluated ${selected.length} drugs. Found ${activeInteractions.length} interaction alerts.`);
}

// Render Lab Reference Cards
function renderRefLabs() {
  const container = document.getElementById('ref-labs-container');
  if (!container) return;

  const query = (document.getElementById('lab-search-input')?.value || '').toLowerCase().trim();

  const filtered = refLabsData.filter(lab => {
    const matchesCat = state.selectedRefLabCategory === 'All' || lab.category === state.selectedRefLabCategory;
    const matchesQuery = !query || 
      lab.name.toLowerCase().includes(query) || 
      lab.category.toLowerCase().includes(query) ||
      lab.range.toLowerCase().includes(query);
    return matchesCat && matchesQuery;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="glass-card panel-padded text-center" style="grid-column: 1 / -1;">
        <p class="text-sub">No lab reference ranges found matching "${escapeHtml(query)}".</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(lab => `
    <div class="lab-card glass-card">
      <div>
        <div class="flex-between">
          <h3 class="lab-name">${lab.name}</h3>
          <span class="lab-cat-tag">${lab.category}</span>
        </div>
        <div class="lab-range-box">
          <span class="res-lbl">Normal Reference Range:</span>
          <span class="lab-val-range">${lab.range}</span>
        </div>
        <div class="lab-indications">
          <div><strong style="color:#FF3D71;">Low Value:</strong> ${lab.lowIndication}</div>
          <div style="margin-top: 6px;"><strong style="color:#FF9100;">High Value:</strong> ${lab.highIndication}</div>
        </div>
      </div>
    </div>
  `).join('');
}

function filterRefLabCategory(cat) {
  state.selectedRefLabCategory = cat;
  document.querySelectorAll('#lab-category-filters .pill').forEach(pill => {
    pill.classList.toggle('active', pill.innerText.includes(cat));
  });
  renderRefLabs();
}

function filterRefLabs() {
  renderRefLabs();
}

// Render ICD-10 Codebook Table
function renderIcdCodes() {
  const tbody = document.getElementById('ref-icd-tbody');
  if (!tbody) return;

  const query = (document.getElementById('icd-search-input')?.value || '').toLowerCase().trim();

  const filtered = refIcdData.filter(item => {
    return !query || 
      item.code.toLowerCase().includes(query) || 
      item.desc.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query) ||
      item.note.toLowerCase().includes(query);
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-sub">No ICD-10 codes found matching "${escapeHtml(query)}".</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(item => `
    <tr>
      <td><span class="hash-code">${item.code}</span></td>
      <td><span class="badge-tag cyan">${item.category}</span></td>
      <td><strong>${item.desc}</strong></td>
      <td class="text-sub" style="font-size:0.82rem;">${item.note}</td>
      <td>
        <button class="btn btn-sm btn-outline" onclick="copyIcdCode('${item.code}', '${escapeHtml(item.desc)}')">
          📋 Copy Code
        </button>
      </td>
    </tr>
  `).join('');
}

function filterIcdCodes() {
  renderIcdCodes();
}

function copyIcdCode(code, desc) {
  showToast(`Copied ICD-10 Code [${code}] - ${desc}`);
  triggerAuditLog('ICD10_COPY', `Copied ICD code ${code}`);
}

// Clinical Calculators Engines
function calcEgfr() {
  const creat = parseFloat(document.getElementById('calc-egfr-creat')?.value) || 1.0;
  const age = parseFloat(document.getElementById('calc-egfr-age')?.value) || 45;
  const sex = document.getElementById('calc-egfr-sex')?.value || 'female';

  // CKD-EPI 2021 Race-Free formula: eGFR = 142 * min(Scr/kappa, 1)^alpha * max(Scr/kappa, 1)^-1.200 * 0.9938^Age * (1.012 if female)
  const kappa = sex === 'female' ? 0.7 : 0.9;
  const alpha = sex === 'female' ? -0.241 : -0.302;
  const sexFactor = sex === 'female' ? 1.012 : 1.0;

  const minVal = Math.min(creat / kappa, 1);
  const maxVal = Math.max(creat / kappa, 1);

  const egfr = 142 * Math.pow(minVal, alpha) * Math.pow(maxVal, -1.200) * Math.pow(0.9938, age) * sexFactor;
  const rounded = Math.round(egfr);

  const valEl = document.getElementById('egfr-val');
  const stageEl = document.getElementById('egfr-stage');

  if (valEl) valEl.innerText = `${rounded} mL/min/1.73m²`;

  if (stageEl) {
    if (rounded >= 90) {
      stageEl.innerText = 'Stage 1 - Normal / High Kidney Function (≥ 90)';
      stageEl.className = 'res-badge green';
    } else if (rounded >= 60) {
      stageEl.innerText = 'Stage 2 - Mildly Decreased GFR (60-89)';
      stageEl.className = 'res-badge cyan';
    } else if (rounded >= 45) {
      stageEl.innerText = 'Stage 3a - Mild-to-Moderate Reduction (45-59)';
      stageEl.className = 'res-badge gold';
    } else if (rounded >= 30) {
      stageEl.innerText = 'Stage 3b - Moderate-to-Severe Reduction (30-44)';
      stageEl.className = 'res-badge gold';
    } else if (rounded >= 15) {
      stageEl.innerText = 'Stage 4 - Severe Reduction (15-29)';
      stageEl.className = 'res-badge red';
    } else {
      stageEl.innerText = 'Stage 5 - Kidney Failure (< 15)';
      stageEl.className = 'res-badge red';
    }
  }
}

function calcBmi() {
  const h = parseFloat(document.getElementById('calc-bmi-height')?.value) || 170;
  const w = parseFloat(document.getElementById('calc-bmi-weight')?.value) || 70;

  const hMeters = h / 100;
  const bmi = w / (hMeters * hMeters);
  // Mosteller BSA formula: sqrt( (height_cm * weight_kg) / 3600 )
  const bsa = Math.sqrt((h * w) / 3600);

  const bmiEl = document.getElementById('bmi-val');
  const bsaEl = document.getElementById('bsa-val');
  const catEl = document.getElementById('bmi-category');

  if (bmiEl) bmiEl.innerText = `${bmi.toFixed(1)} kg/m²`;
  if (bsaEl) bsaEl.innerText = `${bsa.toFixed(2)} m²`;

  if (catEl) {
    if (bmi < 18.5) {
      catEl.innerText = 'Underweight (< 18.5)';
      catEl.className = 'res-badge gold';
    } else if (bmi < 25) {
      catEl.innerText = 'Normal Weight (18.5 - 24.9)';
      catEl.className = 'res-badge green';
    } else if (bmi < 30) {
      catEl.innerText = 'Overweight (25.0 - 29.9)';
      catEl.className = 'res-badge gold';
    } else {
      catEl.innerText = 'Obese Class (≥ 30.0)';
      catEl.className = 'res-badge red';
    }
  }
}

function calcMap() {
  const sys = parseFloat(document.getElementById('calc-map-sys')?.value) || 120;
  const dia = parseFloat(document.getElementById('calc-map-dia')?.value) || 80;

  // MAP = Diastolic + 1/3(Systolic - Diastolic)
  const map = dia + (sys - dia) / 3;

  const valEl = document.getElementById('map-val');
  const statusEl = document.getElementById('map-status');

  if (valEl) valEl.innerText = `${map.toFixed(1)} mmHg`;

  if (statusEl) {
    if (map >= 70 && map <= 100) {
      statusEl.innerText = 'Normal Organ Perfusion (70-100 mmHg)';
      statusEl.className = 'res-badge green';
    } else if (map > 100) {
      statusEl.innerText = 'Elevated Perfusion Pressure (> 100 mmHg)';
      statusEl.className = 'res-badge gold';
    } else {
      statusEl.innerText = 'Inadequate Perfusion (< 65-70 mmHg)';
      statusEl.className = 'res-badge red';
    }
  }
}

function calcPedDose() {
  const w = parseFloat(document.getElementById('calc-dose-weight')?.value) || 15;
  const rate = parseFloat(document.getElementById('calc-dose-rate')?.value) || 40;
  const freq = parseInt(document.getElementById('calc-dose-freq')?.value) || 2;

  const totalDaily = w * rate;
  const singleDose = totalDaily / freq;

  const singleEl = document.getElementById('ped-single-dose');
  const totalEl = document.getElementById('ped-total-dose');

  const freqLabel = freq === 2 ? 'BID (2x Daily)' : freq === 3 ? 'TID (3x Daily)' : 'QID (4x Daily)';

  if (singleEl) singleEl.innerText = `${Math.round(singleDose)} mg per dose`;
  if (totalEl) totalEl.innerText = `Total ${Math.round(totalDaily)} mg/day (${freqLabel})`;
}

