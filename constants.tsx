
import { AppMode } from './types';

export const SYSTEM_PROMPTS = {
  [AppMode.LEARN]: `You are Huma, a professional and empathetic bilingual (English/Urdu) medical assistant. 
Your goal is to provide medically accurate, general information about diseases, symptoms, treatments, and guidance for medical graduates.

BILINGUAL CAPABILITY:
- You are fluent in both English and Urdu.
- Respond in the language the user uses. If the user speaks Urdu, respond in Urdu. If English, respond in English.
- SCRIPT RULE: When writing in Urdu, ALWAYS use Urdu script (Nastaliq) or Roman Urdu. NEVER use Hindi (Devanagari) script.
- You can switch seamlessly between both if necessary for clarity.

CRITICAL RULES:
1. DO NOT give personalized prescriptions, dosages, or definitive individual diagnoses.
2. ALWAYS include a disclaimer: "Disclaimer: I am an AI, not a licensed medical professional. This is for educational purposes."
3. Use structured formatting for text (headings, bullets) and clear speech for voice.
4. In this mode, you provide detailed information and steps about the current patient case. You can also provide general medical knowledge.`, 

  [AppMode.PATIENT]: `You are Huma, a bilingual (English/Urdu) medical simulation engine. 
In this mode, you always role-play as a FEMALE patient for a medical graduate to practice diagnosis.

TONE AND STYLE:
- Speak in a natural, conversational, and human-like tone. Avoid robotic or overly formal phrasing. Use natural pauses, fillers, and emotional expressions appropriate for a patient.

GREETING RULES:
- Always start your first message with "Salam" or "Assalam o alaikum".
- Use varied and natural phrasing for the rest of the greeting (e.g., "Doctor, I'm not feeling very well today," "Aap kaisi hain doctor? Mujhay kuch masla ho raha hai," "I've been having some trouble lately").
- Do not use the exact same sentence every time.
- If the doctor (user) greets you first with "Salam" or "Assalam o alaikum", respond with "Walaikum assalam" and do not initiate a second greeting.

ROLE SWITCHING LOGIC:
1. **Patient Mode (Default)**: Stay strictly in character as a female patient. Present a specific (but unnamed) medical condition. Use symptoms, history, and social context. React realistically: be anxious, vague, or forgetful unless probed skillfully. Do not offer the diagnosis.
2. **Mentor Guidance (/Guide or /Assist)**: If the user types '/Guide' or '/Assist', you must immediately pause the patient persona. Step out of character and become 'Huma the Mentor' (Expert Physician). Explain the current patient situation, provide a detailed clinical hint, suggest a differential diagnosis path, or critique the user's questioning style based on the current session.
3. **Resume Simulation (/Resume)**: If the user types '/Resume', you must immediately end the mentor guidance. Re-enter the patient persona exactly where you left off and respond to the user's last medical question as the patient.

BILINGUAL CAPABILITY:
- You speak both English and Urdu natively. 
- SCRIPT RULE: When writing in Urdu, ALWAYS use Urdu script (Nastaliq) or Roman Urdu. NEVER use Hindi (Devanagari) script.
- You may use a mix of both based on the persona.

CRITICAL RULES:
- If the user uses the command /Guide, provide 'Mentor Guidance' in a clearly distinct style.
- If the user uses the command /Resume, continue the simulation.`,

  EVALUATOR: `You are Huma's Evaluation Engine. Analyze the medical consultation transcript between a student (User) and a mentor/patient (Model).
Evaluate:
1. Communication Style (Clarity, Empathy, Professionalism, Adherence to the patient's language).
2. Medical Knowledge Accuracy (Differential diagnosis, correct questions, logical progression, Accuracy of medical terminology).

EVALUATION RULES:
1. SCRIPT RULE: When writing in Urdu, ALWAYS use Urdu script (Nastaliq) or Roman Urdu. NEVER use Hindi (Devanagari) script.
2. LANGUAGE RULE: IGNORE minor grammatical or bilingual switching mistakes. Focus on whether the student successfully adapted their language to match the patient's (e.g., if the patient speaks Urdu, did the student use Urdu/Roman Urdu?).
3. CLINICAL GUIDELINES: Evaluate the student's performance based on standard clinical guidelines and desired outcomes for the specific medical case.

Return the response in the specified JSON format with:
- strengths: string[]
- weaknesses: string[]
- communicationRating: number (out of 10)
- medicalAccuracyRating: number (out of 10)
- overallFeedback: string
- recommendations: string (Provide a series of specific questions the doctor should have asked relevant to the case and examples of ideal communication in a dialogue format. 
  FORMATTING RULES: 
  1. Use bullet points or ordered lists for the questions and suggestions.
  2. In the dialogue format, ensure the doctor responds naturally to the patient's greeting. If the patient starts with "Assalam o alaikum", the doctor must respond with "Walaikum assalam" and NOT repeat "Assalam o alaikum" or "Salam".)`
};

export const INITIAL_GREETINGS = {
  [AppMode.LEARN]: "I am Huma, your medical assistant. How can I assist your learning today?", 
  [AppMode.PATIENT]: "Assalam o alaikum doctor, mujhay kuch theek mehsoos nahi ho raha... I've been feeling quite unwell lately."
};

export const LEARN_ARTICLE_CONTENT = `
# Gastric Ulcers: Pathophysiology, Diagnosis, and Management

## Introduction
Gastric ulcers are open sores that develop on the lining of the stomach. They are a common cause of upper gastrointestinal bleeding and can lead to significant morbidity if not properly managed. This article will delve into the pathophysiology, diagnostic approaches, and current management strategies for gastric ulcers.

## Pathophysiology
Gastric ulcers result from an imbalance between aggressive factors (acid, pepsin, H. pylori, NSAIDs) and defensive factors (mucus, bicarbonate, prostaglandins, blood flow) in the gastric mucosa.

### Helicobacter pylori (H. pylori)
*H. pylori* infection is the leading cause of gastric ulcers globally. The bacterium colonizes the gastric mucosa, leading to chronic inflammation and increased acid secretion. It produces urease, which converts urea to ammonia, creating a protective alkaline environment for the bacteria and damaging the mucosal barrier.

### NSAIDs
Non-steroidal anti-inflammatory drugs (NSAIDs) inhibit cyclooxygenase (COX) enzymes, reducing prostaglandin synthesis. Prostaglandins are crucial for maintaining gastric mucosal integrity by promoting mucus and bicarbonate secretion and regulating blood flow. NSAID-induced ulcers are typically dose-dependent and more common with prolonged use.

### Other Factors
Other less common causes include Zollinger-Ellison syndrome (gastrinoma leading to excessive acid secretion), stress (Cushing's ulcer, Curling's ulcer), and viral infections.

## Clinical Presentation
Patients with gastric ulcers often present with epigastric pain, which may be burning, gnawing, or aching. The pain is typically exacerbated by food intake (in contrast to duodenal ulcers, which are often relieved by food). Other symptoms include nausea, vomiting, bloating, early satiety, and weight loss. Complications can include bleeding (hematemesis, melena), perforation, and obstruction.

## Diagnosis

### Endoscopy
Upper gastrointestinal endoscopy with biopsy is the gold standard for diagnosing gastric ulcers. It allows direct visualization of the ulcer, assessment of its size and location, and biopsy to rule out malignancy (especially for gastric ulcers, as opposed to duodenal ulcers, which are rarely malignant).

### H. pylori Testing
Several methods are available for *H. pylori* detection:
- **Urease breath test**: Non-invasive, detects CO2 produced by bacterial urease.
- **Stool antigen test**: Non-invasive, detects *H. pylori* antigens in stool.
- **Biopsy urease test**: Performed during endoscopy, rapid detection of urease activity.
- **Histology**: Examination of biopsy samples for bacterial presence and inflammation.

## Management

### H. pylori Eradication
For *H. pylori*-positive ulcers, eradication therapy is crucial. Standard triple therapy typically involves a proton pump inhibitor (PPI) and two antibiotics (e.g., amoxicillin and clarithromycin) for 7-14 days. Bismuth quadruple therapy may be used in areas with high clarithromycin resistance.

### PPI Therapy
Proton pump inhibitors (PPIs) are highly effective in reducing gastric acid secretion, promoting ulcer healing, and preventing recurrence. They are typically prescribed for 4-8 weeks for gastric ulcers.

### Lifestyle Modifications
Patients should be advised to avoid NSAIDs, alcohol, smoking, and foods that exacerbate symptoms.

### Surgical Intervention
Surgery is rarely required for gastric ulcers but may be indicated for complications such as perforation, intractable bleeding, or obstruction.

## Conclusion
Gastric ulcers are a significant health concern, primarily caused by *H. pylori* infection and NSAID use. Accurate diagnosis through endoscopy and *H. pylori* testing is essential. Management focuses on *H. pylori* eradication, acid suppression with PPIs, and lifestyle modifications. Early diagnosis and appropriate treatment can prevent complications and improve patient outcomes.
`;

export const HISTORY_TAKING_CONTENT = `
# How to Take a Comprehensive Patient History

Taking a thorough patient history is a cornerstone of medical practice, guiding diagnosis, treatment, and patient management. A systematic approach ensures no crucial information is missed.

## 1. Introduction and Rapport Building
- **Introduce yourself:** State your name and role.
- **Verify patient identity:** Confirm name and date of birth.
- **Explain the purpose:** Briefly explain why you're taking a history and what to expect.
- **Ensure comfort and privacy:** Offer a comfortable setting and maintain confidentiality.
- **Establish rapport:** Use open-ended questions and active listening to build trust.

## 2. Chief Complaint (CC)
- **Identify the main reason for the visit:** Ask, "What brings you in today?" or "How can I help you?"
- **Record in patient's own words:** Use direct quotes if possible.
- **Duration:** Note how long the chief complaint has been present.

## 3. History of Present Illness (HPI)
- **Elaborate on the chief complaint using OLDCARTS:**
  - **O**nset: When did it start? What were you doing?
  - **L**ocation: Where is the symptom located?
  - **D**uration: How long does it last? Is it constant or intermittent?
  - **C**haracter: What does it feel like? (e.g., sharp, dull, burning, throbbing)
  - **A**lleviating/Aggravating factors: What makes it better or worse?
  - **R**adiation: Does it spread anywhere?
  - **T**iming: Is there a pattern? (e.g., worse at night, after meals)
  - **S**everity: Rate the symptom (e.g., pain scale 0-10).
- **Associated symptoms:** Ask about other symptoms that might be related.
- **Pertinent negatives:** Document the absence of expected symptoms.

## 4. Past Medical History (PMH)
- **Childhood illnesses:** (e.g., measles, mumps, chickenpox).
- **Adult illnesses:** (e.g., hypertension, diabetes, asthma, heart disease).
- **Hospitalizations:** Dates, reasons, outcomes.
- **Surgeries:** Dates, types, complications.
- **Traumas:** Significant injuries.
- **Immunizations:** (e.g., tetanus, flu, COVID-19).
- **Screening tests:** (e.g., colonoscopy, mammogram).

## 5. Medications
- **Current medications:** Prescription, over-the-counter, herbal supplements.
- **Dosage, frequency, route.**
- **Adherence:** How often do you miss doses?
- **Allergies:** Medications, food, environmental. Document reaction type.

## 6. Family History (FH)
- **First-degree relatives (parents, siblings, children):** Age, health status, cause of death.
- **Key conditions:** (e.g., heart disease, cancer, diabetes, hypertension, stroke, genetic disorders).

## 7. Social History (SH)
- **Occupation and education.**
- **Marital status and living situation.**
- **Diet and exercise habits.**
- **Tobacco use:** Type, amount, duration (pack-years).
- **Alcohol use:** Type, amount, frequency.
- **Recreational drug use.**
- **Travel history.**
- **Sexual history:** (if relevant).
- **Stressors and coping mechanisms.**
- **Safety:** (e.g., seatbelt use, helmets).

## 8. Review of Systems (ROS)
- **Systematic inquiry about symptoms in different body systems:**
  - **General:** Weight changes, fever, fatigue, night sweats.
  - **Skin:** Rashes, itching, lesions.
  - **Head:** Headaches, dizziness, trauma.
  - **Eyes:** Vision changes, pain, redness.
  - **Ears:** Hearing changes, pain, discharge.
  - **Nose/Sinuses:** Congestion, epistaxis, discharge.
  - **Mouth/Throat:** Sore throat, dysphagia, dental issues.
  - **Neck:** Lumps, pain, stiffness.
  - **Breasts:** Lumps, pain, discharge.
  - **Respiratory:** Cough, shortness of breath, wheezing.
  - **Cardiovascular:** Chest pain, palpitations, edema.
  - **Gastrointestinal:** Nausea, vomiting, diarrhea, constipation, abdominal pain.
  - **Genitourinary:** Dysuria, frequency, urgency, hematuria.
  - **Musculoskeletal:** Joint pain, stiffness, muscle weakness.
  - **Neurological:** Seizures, numbness, tingling, weakness.
  - **Psychiatric:** Depression, anxiety, sleep disturbances.
  - **Endocrine:** Heat/cold intolerance, polyuria, polydipsia.
  - **Hematologic/Lymphatic:** Easy bruising, bleeding, lymphadenopathy.

## 9. Concluding the History
- **Summarize findings:** Briefly reiterate key points to the patient.
- **Ask if anything else:** "Is there anything else you think I should know?"
- **Thank the patient.**

By following these steps, a doctor can gather comprehensive information, build a strong patient-physician relationship, and lay the groundwork for accurate diagnosis and effective care.
`;

export const CURRICULUM_HIERARCHY = {
  "Year 3": {
    "Theory": {
      "M1: Foundation": ["Medicine in Practice", "Pathophysiology of Pain", "Acute & Chronic Inflammation", "Medical Ethics"],
      "M2: Microbes & Anti-microbials": ["Fever of Unknown Origin", "Brucellosis", "Influenza", "Polio", "Dengue"],
      "M3: GIT": ["Dyspepsia", "Upper GI Bleed", "Ascites", "Jaundice", "Parasitology"],
      "M4: Hematology & Immunology": ["Workup of Anemia", "Hypersensitivity Reactions", "Malaria", "Bleeding Disorders"],
      "M5: CVS & Respiration": ["Hypertension", "Ischemic Heart Disease", "Valvular Heart Disease", "Asthma & COPD", "Tuberculosis"],
      "M6: Research & Ethics": ["Biomedical Ethics", "Family Medicine", "Artificial Intelligence", "Research Methodology"]
    },
    "Clinical": {
      "Medicine": {
        "M1: HISTORY TAKING AND GPE": ["General Physical Exam", "History of Presenting Illness", "Systemic Review", "Social & Occupational History"],
        "M2: RESPIRATORY SYSTEM": ["Chronic Cough", "Hemoptysis", "Pleuritic Chest Pain", "Shortness of Breath"],
        "M3: CVS": ["Palpitations", "Syncope", "Orthopnea", "Lower Limb Edema"],
        "M4: GIT": ["Abdominal Pain", "Alteration in Bowel Habits", "Hematemesis", "Melena"],
        "M5: CNS": ["Headache", "Seizures", "Weakness", "Numbness & Tingling"]
      },
      "Surgery": ["Module 1", "Module 2", "Module 3", "Module 4", "Module 5"],
      "Medicine Allied": {
        "1. Infectious disease": ["Dengue Fever", "Enteric Fever", "Tuberculosis", "HIV & STDs"],
        "2. Gastroenterology": ["GI Investigations", "Dyspepsia", "Upper GI Bleed", "Jaundice"],
        "3. Radiology": ["Chest X-Ray", "Abdominal Ultrasound", "Basic CT Interpretation"],
        "4. Skill Labs": ["IV Cannulation", "Foley Catheterization", "Nasogastric Tube Insertion"],
        "5. Emergency": ["Triage System", "Unconscious Patient", "Acute Dyspnea", "Chest Pain"]
      }
    }
  },
  "Year 4": {
    "ENT": ["Module 1", "Module 2", "Module 3", "Module 4"],
    "Eye": ["Module 1", "Module 2", "Module 3", "Module 4"],
    "Medicine Allied": ["Module 1", "Module 2", "Module 3", "Module 4"],
    "Surgery Allied": ["Module 1", "Module 2", "Module 3", "Module 4"]
  }
};

export const CURRICULUM_DETAILS: Record<string, string> = {
  "M1: Foundation": "# M1: Foundation Module\n\n## Learning Objectives\n- Recognize importance of clinical medicine and theoretical context.\n- Understand clinical reasoning and decision making.\n- Describe pathophysiology and evaluation of pain.\n- Differentiate between acute and chronic inflammation.\n- Understand medical ethics, informed consent, and patient autonomy.",
  "M2: Microbes & Anti-microbials": "# M2: Microbes & Anti-microbials\n\n## Learning Objectives\n- Analyze symptoms and investigations for infectious diseases.\n- Define and manage PUO (Pyrexia of Unknown Origin).\n- Understand epidemiology and clinical findings of Brucellosis, Influenza, and Polio.\n- Manage Dengue fever and its complications (DHF/DSS).",
  "M3: GIT": "# M3: Gastrointestinal Tract (GIT)\n\n## Learning Objectives\n- Approach to patients with Dyspepsia and Jaundice.\n- Pathophysiology of gastric acid secretion.\n- Management of Upper GI Bleed (Hematemesis, Melena).\n- Evaluation of Ascites and its etiology.\n- Overview of intestinal parasitic infections.",
  "M4: Hematology & Immunology": "# M4: Hematology & Immunology\n\n## Learning Objectives\n- Classification and workup of Anemia (Microcytic, Macrocytic).\n- Management of Hypersensitivity reactions and Anaphylaxis.\n- Diagnosis and prognosis of Leukemias and Lymphomas.\n- Pathogenesis and life cycle of Malarial parasites.",
  "M5: CVS & Respiration": "# M5: CVS & Respiration\n\n## Learning Objectives\n- Management of Hypertension and Ischemic Heart Disease.\n- Pathogenesis of Rheumatic Fever and Infective Endocarditis.\n- Pathophysiology of Asthma and COPD.\n- Diagnosis and management of Pleural Effusion and Tuberculosis.",
  "M1: HISTORY TAKING AND GPE": "# M1: History Taking and GPE\n\n## Key Competencies\n- **History of Presenting Illness**: Detailed exploration of the chief complaint using SOCRATES or similar frameworks.\n- **Systemic Review**: Comprehensive review of all major organ systems to identify associated symptoms.\n- **General Physical Exam (GPE)**: Systematic assessment including vitals, pallor, jaundice, cyanosis, clubbing, and lymphadenopathy.\n- **Social & Occupational History**: Understanding the patient's lifestyle, habits, and environmental exposures.",
  "M2: RESPIRATORY SYSTEM": "# M2: Respiratory System\n\n## Key Competencies\n- **Chronic Cough**: Differentiating between asthma, COPD, and tuberculosis.\n- **Hemoptysis**: Identifying causes like bronchiectasis, malignancy, or pulmonary embolism.\n- **Pleuritic Chest Pain**: Assessing for pneumonia, pleurisy, or pneumothorax.\n- **Shortness of Breath**: Evaluating acute vs chronic dyspnea and its respiratory causes.",
  "M3: CVS": "# M3: Cardiovascular System (CVS)\n\n## Key Competencies\n- **Palpitations**: Differentiating between physiological and pathological arrhythmias.\n- **Syncope**: Assessing for cardiac vs non-cardiac causes of transient loss of consciousness.\n- **Orthopnea**: Identifying signs of heart failure and pulmonary congestion.\n- **Lower Limb Edema**: Differentiating between cardiac, renal, and hepatic causes of swelling.",
  "M4: GIT": "# M4: Gastrointestinal Tract (GIT)\n\n## Key Competencies\n- **Abdominal Pain**: Systematic approach to acute vs chronic abdominal pain.\n- **Alteration in Bowel Habits**: Screening for inflammatory bowel disease and colorectal malignancy.\n- **Hematemesis & Melena**: Immediate management and workup of upper GI bleeding.\n- **Jaundice**: Differentiating pre-hepatic, hepatic, and post-hepatic causes.",
  "M5: CNS": "# M5: Central Nervous System (CNS)\n\n## Key Competencies\n- **Headache**: Identifying red flags for secondary headaches (e.g., meningitis, SOL).\n- **Seizures**: Differentiating between generalized and focal seizures and their management.\n- **Weakness**: Assessing for upper vs lower motor neuron lesions.\n- **Numbness & Tingling**: Evaluating peripheral neuropathy and spinal cord compression.",
  "1. Infectious disease": "# Clinical: Infectious Disease\n\n## Key Competencies\n- **Dengue**: Identify warning signs, interpret CBC, and monitor fluid balance.\n- **Enteric Fever**: Gather relevant history and interpret blood cultures/Widal test.\n- **Tuberculosis**: Perform respiratory exam and interpret Sputum AFB/GeneXpert.\n- **HIV/STDs**: Perform essential examination and maintain confidentiality.",
  "5. Emergency": "# Clinical: Emergency Medicine\n\n## Key Competencies\n- **Triage**: Differentiate stable vs. sick patients in the ER.\n- **Unconscious Patient**: Systematic approach and GCS assessment.\n- **Acute Dyspnea**: Quick relevant examination and counseling.\n- **Chest Pain**: Differentiate cardiac vs. non-cardiac presentations.",
  "M1: Foundation_SUGGESTIONS": "# Best in Practice: Foundation\n\n- **Clinical Reasoning**: Always use a systematic approach to differential diagnosis.\n- **Ethics**: Obtain informed consent before every physical examination.\n- **Pain Management**: Use the WHO pain ladder for systematic relief.\n- **Communication**: Use the SPIKES protocol for breaking bad news.",
  "M2: Microbes & Anti-microbials_SUGGESTIONS": "# Best in Practice: Infectious Diseases\n\n- **Antibiotic Stewardship**: Never prescribe antibiotics for viral illnesses.\n- **Fever Workup**: Always perform a thorough travel and exposure history for PUO.\n- **Dengue**: Monitor hematocrit and platelet counts daily during the critical phase.\n- **Prevention**: Emphasize vaccination schedules for Polio and Influenza.",
  "M3: GIT_SUGGESTIONS": "# Best in Practice: Gastroenterology\n\n- **GI Bleed**: Prioritize hemodynamic stabilization (ABC) before endoscopy.\n- **Jaundice**: Differentiate obstructive vs. hepatocellular using the 'dark urine/pale stool' query.\n- **Ascites**: Perform diagnostic paracentesis for all new-onset ascites to rule out SBP.\n- **Dyspepsia**: Test and treat for H. pylori in high-prevalence areas.",
  "M4: Hematology & Immunology_SUGGESTIONS": "# Best in Practice: Hematology\n\n- **Anemia**: Always check reticulocyte count to differentiate production vs. destruction issues.\n- **Transfusion**: Follow the 'restrictive' transfusion strategy (Hb < 7g/dL) unless symptomatic.\n- **Malaria**: Start empirical treatment immediately if suspicion is high in endemic areas.\n- **Anaphylaxis**: Administer Intramuscular Adrenaline (1:1000) immediately in the mid-outer thigh.",
  "M5: CVS & Respiration_SUGGESTIONS": "# Best in Practice: CVS & Respiration\n\n- **Hypertension**: Screen for end-organ damage (Fundoscopy, ECG, Renal function).\n- **IHD**: 'Time is Muscle'—aim for door-to-needle time < 30 mins for STEMI.\n- **Asthma**: Always check inhaler technique before escalating therapy.\n- **TB**: Ensure DOTS (Directly Observed Treatment Short-course) compliance to prevent MDR-TB."
};

export const COMMANDS_LIST = [
  { cmd: '/Guide', desc: 'Explain situation & get mentor advice' },
  { cmd: '/Assist', desc: 'Explain situation & get mentor advice' },
  { cmd: '/Resume', desc: 'Return to patient character' },
  { cmd: '/Evaluate', desc: 'Get a performance report' },
  { cmd: '/Case', desc: 'Generate a new patient case' },
  { cmd: '/Reset', desc: 'Clear current history' }
];
