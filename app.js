const API_KEY = 'AIzaSyBPrIQY-FOggXBb4ZuUCI8nzv1kyciEPA8';
const GEMINI_MODEL = 'gemini-2.5-flash';

const PATIENT = {
  name: "Rutuja Pande",
  id: "HA-2024-0042",
  age: 47,
  gender: "Female",
  bloodType: "O+",
  bmi: 25.4,
  diagnoses: [
    "Type 2 Diabetes Mellitus (E11.9, since June 2015) – Metformin 500mg BID",
    "Essential Hypertension (I10, since Jan 2018) – Lisinopril 10mg QD",
    "Mild Intermittent Asthma (J45.20, childhood) – Albuterol PRN",
    "Hyperlipidemia (E78.5, since March 2019) – Atorvastatin 20mg QD"
  ],
  medications: [
    "Metformin HCl 500mg twice daily (8am, 8pm) for Type 2 Diabetes",
    "Lisinopril 10mg once daily (morning) for Hypertension",
    "Atorvastatin 20mg once daily (evening) for Hyperlipidemia",
    "Albuterol Inhaler 90mcg PRN for Asthma rescue",
    "Aspirin 81mg once daily (morning) for Cardiovascular prevention",
    "Vitamin D3 2000 IU once daily as supplement"
  ],
  allergies: [
    "PENICILLIN – Severe (Anaphylaxis risk)",
    "Sulfa Drugs – Moderate (skin rash, hives)",
    "Latex – Mild (contact dermatitis)"
  ],
  labs: [
    "HbA1c: 7.2% (High, target <7%)",
    "Fasting Glucose: 138 mg/dL (High)",
    "Total Cholesterol: 192 mg/dL (Normal)",
    "LDL: 108 mg/dL (Borderline, target <100)",
    "HDL: 52 mg/dL (Normal)",
    "Blood Pressure: 128/82 mmHg (Borderline)",
    "Creatinine: 1.0 mg/dL (Normal)",
    "TSH: 2.1 mIU/L (Normal)",
    "eGFR: 84 mL/min (Normal)"
  ],
  lifestyle: "Non-smoker, occasional alcohol, exercises 3x/week (walking/gym), low-carb diabetic diet, 6-7hrs sleep, sedentary job (software engineer)",
  familyHistory: "Father: T2DM + Heart Disease (dec.71); Mother: Hypertension + Osteoporosis; Brother: T2DM; Maternal uncle: Colon cancer (58)",
  appointments: [
    "Jan 14 2025 – Dr. Priya Sharma (Endocrinology) – HbA1c review, medication adjustment",
    "Jan 28 2025 – Dr. Marcus Johnson (Primary Care) – Annual physical + BP check",
    "Feb 12 2025 – Dr. Linda Chen (Ophthalmology) – Diabetic eye exam",
    "Mar 5 2025 – Quest Diagnostics – Full metabolic panel, HbA1c, lipids"
  ]
};

function buildSysPrompt() {
  return `You are HealthAgent, a compassionate AI-powered healthcare assistant. You have this patient's full medical record:

PATIENT: ${PATIENT.name} | Age ${PATIENT.age} | ${PATIENT.gender} | Blood Type ${PATIENT.bloodType} | BMI ${PATIENT.bmi}

ACTIVE DIAGNOSES:
${PATIENT.diagnoses.map(d => '- ' + d).join('\n')}

CURRENT MEDICATIONS:
${PATIENT.medications.map(m => '- ' + m).join('\n')}

⚠️ CRITICAL ALLERGIES:
${PATIENT.allergies.map(a => '- ' + a).join('\n')}

RECENT LAB RESULTS:
${PATIENT.labs.map(l => '- ' + l).join('\n')}

LIFESTYLE: ${PATIENT.lifestyle}
FAMILY HISTORY: ${PATIENT.familyHistory}

UPCOMING APPOINTMENTS:
${PATIENT.appointments.map(a => '- ' + a).join('\n')}

YOUR RULES:
- Use the patient's medical context to give personalized responses
- NEVER prescribe or change medication dosages – direct to their doctor
- ALWAYS flag PENICILLIN and SULFA allergies if relevant drugs are mentioned
- For chest pain, breathing difficulty, or emergencies – immediately say CALL 911
- Be warm, empathetic, and clear. Use bullet points for clarity
- End symptom discussions with a safety reminder
- You are informational support, NOT a replacement for medical care`;
}

let history = [];
let loading = false;

window.addEventListener('DOMContentLoaded', () => {
  showWelcome();
  updateClock();
  setInterval(updateClock, 30000);
});

function showWelcome() {
  appendMsg('bot', `**Welcome back, ${PATIENT.name}!** 👋

I am your HealthAgent AI assistant. I have your full medical profile loaded and I am here to help with:

• 🩺 **Symptom analysis** – tailored to your T2DM, hypertension & asthma
• 💊 **Medication guidance** – your 6 current prescriptions
• 📋 **Lab results** – your HbA1c is 7.2% (last checked Nov 2024)
• 📅 **Appointment prep** – Dr. Sharma (Endocrinology) on Jan 14
• 🩹 **First aid** and general health tips

**How can I help you today?**`);
}

async function sendMessage(override) {
  if (loading) return;
  const inp = document.getElementById('user-input');
  const text = (override || inp.value).trim();
  if (!text) return;
  if (override) switchTab('chat', document.querySelector('.nav-item'));
  inp.value = '';
  inp.style.height = 'auto';
  appendMsg('user', text);
  history.push({ role: 'user', content: text });
  loading = true;
  document.getElementById('typing-row').style.display = 'flex';
  document.getElementById('messages').scrollTop = 99999;
  try {
    const contents = history.map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: buildSysPrompt() }] },
          contents,
          generationConfig: { maxOutputTokens: 1000 }
        })
      }
    );
    const data = await res.json();
    if (data.error) throw new Error(data.error.message);
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, no response received.';
    history.push({ role: 'assistant', content: reply });
    document.getElementById('typing-row').style.display = 'none';
    appendMsg('bot', reply);
  } catch (err) {
    document.getElementById('typing-row').style.display = 'none';
    appendMsg('bot', `⚠️ **Error:** ${err.message}\n\nPlease check your API key and try again.`);
  }
  loading = false;
}

function sq(text) { sendMessage(text); }

function clearChat() {
  history = [];
  document.getElementById('messages').innerHTML = '';
  showWelcome();
}

function appendMsg(role, text) {
  const msgs = document.getElementById('messages');
  const d = document.createElement('div');
  d.className = 'message ' + (role === 'user' ? 'usr-msg' : 'bot-msg');
  const b = document.createElement('div');
  b.className = 'bubble';
  b.innerHTML = fmt(text);
  const t = document.createElement('span');
  t.className = 'msg-time';
  t.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  d.appendChild(b);
  d.appendChild(t);
  msgs.appendChild(d);
  msgs.scrollTop = msgs.scrollHeight;
}

function fmt(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/`([^`]+)`/g, '<code style="background:var(--panel);padding:1px 5px;border-radius:4px;font-size:12px">$1</code>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/^#{1,3} (.+)$/gm, (_, t) => `<strong style="font-size:13.5px;color:var(--accent)">${t}</strong>`)
    .replace(/^[•\-]\s(.+)$/gm, (_, p) => `<div style="margin:3px 0;padding-left:11px;border-left:2px solid var(--border)">• ${p}</div>`)
    .replace(/^\d+\.\s(.+)$/gm, (_, p) => `<div style="margin:3px 0;padding-left:11px">› ${p}</div>`)
    .replace(/\n\n/g, '<br><br>')
    .replace(/\n/g, '<br>');
}

function switchTab(id, btn) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('tab-' + id).classList.add('active');
  if (btn) btn.classList.add('active');
  const titles = {
    chat:    ['AI Health Assistant',  'Gemini AI · Responses are informational only'],
    profile: ['Patient Profile',      'Rutuja Pande – #HA-2024-0042'],
    records: ['Medical Records',      'Lab results, diagnoses, surgical & vaccination history'],
    meds:    ['Medications',          "Current prescriptions & today's schedule"],
    appts:   ['Appointments',         'Upcoming visits, care team & past history']
  };
  const [title, sub] = titles[id] || ['HealthAgent', ''];
  document.getElementById('pg-title').textContent = title;
  document.getElementById('pg-sub').textContent = sub;
}

function showModal() { document.getElementById('pt-modal').classList.add('open'); }
function hideModal() { document.getElementById('pt-modal').classList.remove('open'); }

function selPat(av, name) {
  document.getElementById('pat-av').textContent = av;
  document.getElementById('pat-name').textContent = name;
  hideModal();
  clearChat();
  appendMsg('bot', `Patient switched to **${name}**. Full profile data is only available for Rutuja Pande in this demo.`);
}

function updateClock() {
  const el = document.getElementById('live-clock');
  if (el) el.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 160) + 'px';
}

function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}
