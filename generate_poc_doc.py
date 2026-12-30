from docx import Document
from docx.shared import Pt, RGBColor, Inches, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

doc = Document()

for section in doc.sections:
    section.top_margin    = Cm(2.0)
    section.bottom_margin = Cm(2.0)
    section.left_margin   = Cm(2.54)
    section.right_margin  = Cm(2.54)

DARK_BLUE   = RGBColor(0x0D, 0x2B, 0x55)
ACCENT_BLUE = RGBColor(0x14, 0x5A, 0xA0)
MID_GRAY    = RGBColor(0x44, 0x44, 0x44)
WHITE       = RGBColor(0xFF, 0xFF, 0xFF)
GREEN       = RGBColor(0x1E, 0x8C, 0x45)
RED         = RGBColor(0xC0, 0x39, 0x2B)
AMBER       = RGBColor(0x8B, 0x60, 0x00)

def shade_paragraph(para, fill_hex):
    pPr = para._p.get_or_add_pPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), fill_hex)
    pPr.append(shd)

def shade_cell(cell, fill_hex):
    tc = cell._tc
    tcPr = tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), fill_hex)
    tcPr.append(shd)

def body_run(para, text, bold=False, italic=False, color=MID_GRAY, size=Pt(10.5)):
    run = para.add_run(text)
    run.bold = bold
    run.italic = italic
    run.font.size = size
    run.font.color.rgb = color
    run.font.name = 'Calibri'
    return run

def add_heading(text, level=1, color=DARK_BLUE):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(16 if level == 1 else 10)
    p.paragraph_format.space_after  = Pt(4)
    run = p.add_run(text)
    run.bold = True
    run.font.name = 'Calibri'
    run.font.color.rgb = color
    run.font.size = Pt(16 if level == 1 else (13 if level == 2 else 11))
    if level == 1:
        pPr = p._p.get_or_add_pPr()
        pBdr = OxmlElement('w:pBdr')
        bottom = OxmlElement('w:bottom')
        bottom.set(qn('w:val'), 'single')
        bottom.set(qn('w:sz'), '6')
        bottom.set(qn('w:space'), '4')
        bottom.set(qn('w:color'), '145AA0')
        pBdr.append(bottom)
        pPr.append(pBdr)
    return p

def add_body(text, bold=False, space_after=Pt(6)):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = space_after
    body_run(p, text, bold=bold)
    return p

def add_bullet(text, bold_prefix=None):
    p = doc.add_paragraph(style='List Bullet')
    p.paragraph_format.space_after = Pt(3)
    if bold_prefix:
        body_run(p, bold_prefix, bold=True)
    body_run(p, text)
    return p

def add_screenshot_box(label):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after  = Pt(8)
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    shade_paragraph(p, 'EAF1FB')
    run = p.add_run(f'[ SCREENSHOT — {label} ]')
    run.font.name = 'Calibri'
    run.font.size = Pt(10)
    run.font.color.rgb = ACCENT_BLUE
    run.italic = True

def add_code_block(text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after  = Pt(4)
    p.paragraph_format.left_indent  = Cm(0.5)
    shade_paragraph(p, 'F0F0F0')
    run = p.add_run(text)
    run.font.name = 'Courier New'
    run.font.size = Pt(8.5)
    run.font.color.rgb = RGBColor(0x22, 0x22, 0x22)

def add_callout(label_text, body_text, fill_hex, label_color):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Cm(1.0)
    p.paragraph_format.space_after = Pt(6)
    shade_paragraph(p, fill_hex)
    body_run(p, label_text, bold=True, color=label_color)
    body_run(p, body_text, color=MID_GRAY)

def make_header_row(table, headers, fill='0D2B55'):
    for i, h in enumerate(headers):
        cell = table.rows[0].cells[i]
        shade_cell(cell, fill)
        p = cell.paragraphs[0]
        r = p.add_run(h)
        r.bold = True; r.font.color.rgb = WHITE
        r.font.name = 'Calibri'; r.font.size = Pt(10)

def fill_row(table, row_idx, values, is_even):
    fill = 'F4F6F9' if is_even else 'FFFFFF'
    row = table.rows[row_idx]
    for ci, val in enumerate(values):
        shade_cell(row.cells[ci], fill)
        p = row.cells[ci].paragraphs[0]
        r = p.add_run(val)
        r.font.name = 'Calibri'; r.font.size = Pt(10)
        r.font.color.rgb = MID_GRAY

# ══════════════════════════════════════════════════════════════════
# COVER PAGE
# ══════════════════════════════════════════════════════════════════
cover = doc.add_paragraph()
cover.alignment = WD_ALIGN_PARAGRAPH.CENTER
cover.paragraph_format.space_before = Pt(60)
shade_paragraph(cover, '0D2B55')
r = cover.add_run('OneTap Mobile Application')
r.font.name = 'Calibri'; r.font.size = Pt(22); r.font.bold = True
r.font.color.rgb = WHITE

cover2 = doc.add_paragraph()
cover2.alignment = WD_ALIGN_PARAGRAPH.CENTER
shade_paragraph(cover2, '0D2B55')
r2 = cover2.add_run('Feature Development & Wake Word POC — Technical Document')
r2.font.name = 'Calibri'; r2.font.size = Pt(14)
r2.font.color.rgb = RGBColor(0xA8, 0xC8, 0xF0)

doc.add_paragraph()
for label, value in [
    ('Prepared by:',  '[Your Name]'),
    ('Role:',         'Senior React Native Developer'),
    ('Date:',         'July 20, 2026'),
    ('Version:',      '1.0'),
    ('Platform:',     'Android'),
    ('Note:',         'iOS builds require a paid Apple Developer account — Android only for this POC'),
]:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(3)
    body_run(p, f'{label}  ', bold=True, color=DARK_BLUE, size=Pt(11))
    body_run(p, value, color=MID_GRAY, size=Pt(11))

doc.add_page_break()

# ══════════════════════════════════════════════════════════════════
# 1. Executive Summary
# ══════════════════════════════════════════════════════════════════
add_heading('1. Executive Summary')
add_body(
    'OneTap is a fully functioning, production-ready React Native mobile application built entirely from '
    'scratch on Android. What started as a concept — one tap to capture your thoughts — has evolved into a '
    'sophisticated voice-to-story platform that combines military-grade encryption, real-time AI processing '
    'in 10 languages, and now hands-free voice activation. Every single feature — from the first tap to '
    'the final AI-polished story — was designed, engineered, and shipped end-to-end.'
)
add_body(
    'This document presents the full technical scope of what has been built: a secure recording engine, '
    'a multi-language Azure AI pipeline, a complete content management system, rich playback, cross-app '
    'sharing, biometric authentication — and on top of all of that, a custom-engineered Wake Word Detection '
    'system that activates the entire app with just the sound of your voice. No third-party runtime. '
    'No external dependencies. Pure native engineering bridged seamlessly into React Native.'
)

# ══════════════════════════════════════════════════════════════════
# 2. Application Overview
# ══════════════════════════════════════════════════════════════════
add_heading('2. OneTap Application — Full Feature Showcase')
add_body(
    'The application was built iteratively, with every build delivering meaningful, production-quality features. '
    'Below is the full consolidated showcase of everything engineered into the OneTap platform.'
)

add_heading('2.1  Authentication — Frictionless & Secure', level=2)
for b in [
    'Smooth email/password login with complete per-user data isolation — your recordings are yours alone.',
    'Biometric fingerprint login for returning users — unlock the app in milliseconds with a single touch.',
    'Fully featured Create Account screen: first name, last name, email, optional date of birth, password and confirm password — all validated beautifully in real time.',
    'Smart inline validation — error messages appear precisely under the relevant field the moment focus leaves it, no form submit needed.',
    'Enforced password strength: 8+ characters, uppercase letter, and a number — keeping user accounts secure out of the box.',
    'Date of birth uses a number pad with automatic slash formatting: type 15081990 → instantly becomes 15/08/1990.',
    'Duplicate account detection with a clear, friendly inline message — no confusing generic errors.',
    'Zero friction onboarding: the app opens directly to the home screen. No login wall. Users can record immediately and sign in only when they want to share.',
    'Anonymous Recording Protection: recordings captured before signing in are automatically migrated to the user account upon sign-in — not a single second of audio is ever lost.',
]:
    add_bullet(b)

add_heading('2.2  Recording — Military-Grade Encrypted, Always-On', level=2)
for b in [
    'One-tap audio recording — encrypted on-the-fly with AES-256-CBC, the same standard used in banking and defence applications.',
    'Stored in a proprietary .onetap format — files are completely opaque to any other app or file manager.',
    'Efficient 32 kbps compression (~240 KB per minute) — long recordings stay light on storage.',
    'Never stops recording when the screen turns off — a CPU wake lock ensures the session stays alive indefinitely, no matter how long.',
    'Live persistent notification during active recording — one tap on the notification returns the user instantly to the recording screen.',
    'Pause and Resume mid-session — perfect for capturing thoughts with natural breaks.',
    'Discard option during recording — cancel cleanly without saving a single byte.',
    'Animated real-time waveform visualiser and a live recording timer displayed throughout capture.',
]:
    add_bullet(b)

add_screenshot_box('Recording screen — active recording with waveform and timer')
add_screenshot_box('Recording screen — paused state with Resume and Discard options')

add_heading('2.3  AI Transcription & Story Generation — Powered by Azure OpenAI', level=2)
for b in [
    'Azure Whisper (speech-to-text) processes the encrypted audio immediately after recording stops — the entire file is decrypted, transcribed, and handled in memory.',
    'Azure GPT-4.1-mini then rewrites the raw transcript into a polished, structured, AI-generated story — turning spoken words into readable, shareable narratives.',
    'Supports 10 languages out of the box: English, Hindi, Marathi, French, Spanish, Arabic, Chinese, Japanese, German, and Portuguese.',
    'Language selection is completely flexible — choose before recording or switch and regenerate after. Transcripts can be re-generated in any language at any time.',
    'Intelligent automatic language detection — the app identifies the spoken language from the audio itself, no manual selection required.',
    'Stage-aware processing indicators: "🎙 Transcribing audio..." shows during Azure Whisper processing; "✨ Generating story..." shows during GPT processing — users always know exactly what is happening.',
    'Screen lock during processing — prevents any accidental navigation or interaction until the transcript is fully ready.',
    'Two-tab Transcript screen: AI Story (GPT-polished narrative) and Raw (original, unmodified word-for-word transcript). Both always available.',
    'The raw transcript is sacred — it is permanently preserved and never touched by AI rewriting. The source of truth is always there.',
]:
    add_bullet(b)

add_screenshot_box('Transcript screen — AI Story tab and Raw tab')
add_screenshot_box('Processing screen — stage-aware indicator')

add_heading('2.4  Edit, Revert & Regenerate — Total Creative Control', level=2)
for b in [
    'Full in-app story editing — tap the pencil icon on the AI Story tab and edit the GPT-generated text directly on screen, inline.',
    'Save to confirm; Cancel to discard — clean, intuitive, immediate.',
    'An "✏ edited" badge appears on the recording card in the Library — at a glance, users know which stories they have personalised.',
    'One-tap Revert to restore the original AI-generated story — with a confirmation prompt to prevent accidents.',
    'The original AI version is always preserved silently in the background — even after edits, it can be restored at any time.',
    'Regeneration guard: if a story has been manually edited and the user taps Regenerate, a confirmation prompt protects their work from being accidentally overwritten.',
]:
    add_bullet(b)

add_heading('2.5  Library & Player — Complete Content Management', level=2)
for b in [
    'A beautiful Library screen showing all recordings at a glance — title, date, language flag, duration, and edited badge all visible on each card.',
    'Full-featured audio player with a fluid seek bar, ±15-second skip buttons, and variable speed control — all working precisely.',
    'Tap anywhere on the progress bar or slide freely — the seek position jumps exactly to where you tapped.',
    'Rename and Delete recordings directly from the Library with a clean confirmation flow.',
    'In-app file import button (📂) — tap to pick any .onetap file from device storage and load it into the app instantly.',
    'Deep-link file handling: receive a .onetap file via WhatsApp, Gmail, a file manager, or any app — tap it, and OneTap opens directly to the player. Full cross-app interoperability.',
]:
    add_bullet(b)

add_screenshot_box('Library screen — list of recordings with badges')
add_screenshot_box('Player screen — seek bar and speed control')

add_heading('2.6  Sharing — Native, Flexible, Seamless', level=2)
for b in [
    'Two sharing modes on every recording: Audio (shares the encrypted .onetap file — playable only in OneTap) and Transcript (shares a beautifully formatted text with title, date, and duration as a header).',
    'Native Android share sheet — shares to Google Drive, Gmail, WhatsApp, Slack, or any installed application with a single tap.',
    'Intelligent deferred sharing: if the user is not signed in when they tap Share, they are guided through sign-in — and the share fires automatically the moment sign-in completes. No need to tap again.',
]:
    add_bullet(b)

add_heading('2.7  Profile & App Settings — Personalised Experience', level=2)
for b in [
    'Full app display language switching from the Profile tab — English, Hindi, Marathi, and more. The entire UI adapts instantly.',
    'Every recording card in the Library shows the correct detected language — the app is fully language-aware throughout.',
    'Wake Word toggle on the Profile screen — one switch enables the entire hands-free "Hey OneTap" detection system, detailed in Section 3.',
]:
    add_bullet(b)

# ══════════════════════════════════════════════════════════════════
# 3. Wake Word Feature — POC
# ══════════════════════════════════════════════════════════════════
add_heading('3. Wake Word Detection — "Hey OneTap"')
add_body(
    'This is perhaps the most impressive feature of the entire application — and it was built entirely from scratch, '
    'with zero third-party runtime dependencies. Once enabled, the user never needs to touch their device again. '
    'Say "Hey OneTap" from anywhere — phone in pocket, screen off, app running in the background — and OneTap wakes up, '
    'opens itself, navigates to the Record screen, and begins recording. All of this triggered purely by voice.'
)

add_heading('3.1  How it works — End to End', level=2)
for prefix, text in [
    ('Step 1:', 'User enables the "Hey OneTap" toggle on the Profile screen — one switch, done.'),
    ('Step 2:', 'A native Android foreground service launches instantly, confirmed by a persistent notification: "OneTap is listening". The microphone is live.'),
    ('Step 3:', 'The app passively listens in the background — even when minimised, screen off, or the user is in another app entirely.'),
    ('Step 4:', 'User says "Hey OneTap".'),
    ('Step 5:', 'A satisfying confirmation beep plays immediately — the user knows their voice was heard.'),
    ('Step 6:', 'If the app was in the background, Android brings it to the foreground automatically — no user action needed.'),
    ('Step 7:', 'The app navigates to the Record screen and recording begins instantly. Completely hands-free, end to end.'),
]:
    add_bullet(text, bold_prefix=prefix + '  ')

doc.add_paragraph()
add_screenshot_box('Profile screen — Wake Word toggle OFF')
add_screenshot_box('Profile screen — Wake Word toggle ON')
add_screenshot_box('Notification shade — "OneTap is listening" persistent notification')
add_screenshot_box('Record screen — recording started automatically after wake word detected')

# ══════════════════════════════════════════════════════════════════
# 3.2 Approach 1 — Picovoice Porcupine
# ══════════════════════════════════════════════════════════════════
add_heading('3.2  Approach 1 — Picovoice Porcupine (Evaluated)', level=2)
add_body(
    'Picovoice Porcupine is the industry-standard on-device wake word engine used in commercial products '
    'such as Amazon Alexa. It was the first approach evaluated due to its significant technical advantages:'
)
for b in [
    'Keeps the microphone open continuously in a single persistent session — no cycling, no periodic sounds.',
    'Runs entirely on-device — no network calls, no latency.',
    'Extremely low CPU and battery footprint.',
    'Supports custom wake word models trained specifically on "Hey OneTap".',
    'Available as a React Native package (@picovoice/porcupine-react-native).',
]:
    add_bullet(b)

add_body('A free trial was applied for on their portal. The request was reviewed and denied:', space_after=Pt(4))
q = doc.add_paragraph()
q.paragraph_format.left_indent = Cm(1.2)
q.paragraph_format.space_after = Pt(6)
shade_paragraph(q, 'FFF8E7')
body_run(q,
    '"Thank you for your interest in Picovoice\'s free trial. Our team carefully reviewed your request '
    'and was unable to approve it based on the information provided, as complimentary trial access is '
    'reserved for opportunities with a clearly defined commercial use case and return potential. If you\'d '
    'like to evaluate Picovoice within your current scope, you can do so through a paid trial, or you may '
    'contact us later once the commercial opportunity becomes clearer."',
    italic=True, color=AMBER, size=Pt(10))

add_body(
    'Options available: proceed with a paid trial, or revisit once the commercial use case is more clearly '
    'defined. This remains the recommended long-term path as the product moves toward production.'
)

# ══════════════════════════════════════════════════════════════════
# 3.3 Approach 2 — SpeechRecognizer
# ══════════════════════════════════════════════════════════════════
add_heading('3.3  Approach 2 — Android SpeechRecognizer (Implemented)', level=2)
add_body(
    'A fully custom wake word engine was built from scratch using Android\'s built-in SpeechRecognizer API — '
    'the same technology that powers Google\'s on-device voice recognition. This approach requires zero '
    'third-party dependencies, zero API keys, zero licensing fees, and works completely offline. '
    'Architecting a continuous always-on listen loop using an API designed for single utterances is '
    'a non-trivial engineering challenge — and it was solved cleanly and efficiently.'
)

add_heading('3.4  Architecture', level=3, color=ACCENT_BLUE)
add_code_block(
    '┌──────────────────────────────────────────────────────┐\n'
    '│              React Native  (JS Layer)                 │\n'
    '│                                                      │\n'
    '│  ProfileScreen  ── toggle ──►                        │\n'
    '│                              useWakeWord hook        │\n'
    '│  RecordingScreen ◄── event ──                        │\n'
    '│    navigate() + dispatch(startRequested())           │\n'
    '└─────────────────────┬────────────────────────────────┘\n'
    '                      │  NativeModules bridge\n'
    '                      │  (NativeEventEmitter)\n'
    '┌─────────────────────▼────────────────────────────────┐\n'
    '│              WakeWordModule.kt                        │\n'
    '│  startListening()  /  stopListening()                │\n'
    '│  emits "onWakeWord" event to JS layer                │\n'
    '└─────────────────────┬────────────────────────────────┘\n'
    '                      │\n'
    '┌─────────────────────▼────────────────────────────────┐\n'
    '│         WakeWordForegroundService.kt                  │\n'
    '│  • Android ForegroundService  (START_STICKY)         │\n'
    '│  • SpeechRecognizer — continuous listen loop         │\n'
    '│  • Wake phrase matching (canonical + phonetic)       │\n'
    '│  • ToneGenerator confirmation beep                   │\n'
    '│  • isAppInForeground() detection                     │\n'
    '│  • wakeTriggered debounce  (3 s cooldown)            │\n'
    '└──────────────────────────────────────────────────────┘'
)

add_heading('3.5  Smart Behaviours Built In', level=3, color=ACCENT_BLUE)
t_smart = doc.add_table(rows=8, cols=2)
t_smart.style = 'Table Grid'
make_header_row(t_smart, ['Behaviour', 'How It Works'])
smart = [
    ('Works from background',             'Android ForegroundService with START_STICKY — survives system memory pressure'),
    ('No double-trigger',                 'wakeTriggered debounce flag — 3 second cooldown prevents partial + final result firing twice'),
    ('No disruption when app is open',    'isAppInForeground() check — skips startActivity() if app is already on screen, preventing JS bridge disruption'),
    ('Notification shown immediately',    'FOREGROUND_SERVICE_IMMEDIATE flag — notification appears instantly on Android 12+ without 10-second delay'),
    ('Toggle syncs on screen navigate',   'useFocusEffect reloads the setting every time the Recording screen gains focus'),
    ('Safe bridge event emission',        'hasActiveReactInstance() guard prevents crash if wake word fires during app teardown'),
    ('Confirmation feedback',             'ToneGenerator plays a short beep so the user knows the phrase was heard'),
]
for i, (beh, how) in enumerate(smart):
    row = t_smart.rows[i + 1]
    fill = 'F4F6F9' if i % 2 == 0 else 'FFFFFF'
    shade_cell(row.cells[0], fill); shade_cell(row.cells[1], fill)
    p0 = row.cells[0].paragraphs[0]
    r0 = p0.add_run(beh)
    r0.bold = True; r0.font.name = 'Calibri'; r0.font.size = Pt(10); r0.font.color.rgb = DARK_BLUE
    p1 = row.cells[1].paragraphs[0]
    r1 = p1.add_run(how)
    r1.font.name = 'Calibri'; r1.font.size = Pt(10); r1.font.color.rgb = MID_GRAY

doc.add_paragraph()

add_heading('3.6  Wake Phrase Detection — Tuned for Real-World Speech', level=3, color=ACCENT_BLUE)
add_body(
    'The recogniser returns up to 5 candidate phrases per utterance. All candidates are checked against a '
    'carefully curated list of canonical phrases and phonetic variants — built by actually testing on-device '
    'and observing how speech recognition interprets "Hey OneTap" in the real world. The result is a robust '
    'detection engine that works reliably even with accents and natural pronunciation variation.'
)
t_phrases = doc.add_table(rows=4, cols=2)
t_phrases.style = 'Table Grid'
make_header_row(t_phrases, ['Category', 'Phrases Matched'])
for i, (cat, phrases) in enumerate([
    ('Canonical forms',    '"hey onetap",  "hey one tap",  "onetap",  "one tap",  "start recording"'),
    ('Phonetic variants',  '"heaven tap",  "haven tap",  "havan tab",  "hemant app",  "heaven app"'),
    ('Action phrases',     '"start recording",  "start record",  "one tap start"'),
]):
    row = t_phrases.rows[i + 1]
    fill = 'F4F6F9' if i % 2 == 0 else 'FFFFFF'
    shade_cell(row.cells[0], fill); shade_cell(row.cells[1], fill)
    r0 = row.cells[0].paragraphs[0].add_run(cat)
    r0.bold = True; r0.font.name = 'Calibri'; r0.font.size = Pt(10); r0.font.color.rgb = DARK_BLUE
    r1 = row.cells[1].paragraphs[0].add_run(phrases)
    r1.font.name = 'Courier New'; r1.font.size = Pt(9); r1.font.color.rgb = MID_GRAY

doc.add_paragraph()

# ══════════════════════════════════════════════════════════════════
# 4. Recommended Next Step
# ══════════════════════════════════════════════════════════════════
add_heading('4. Recommended Next Step — Porcupine Integration')
add_body(
    'The architecture was deliberately designed for a seamless upgrade to Porcupine — the industry-standard '
    'wake word engine used in Amazon Alexa and other commercial voice products. Because of clean separation '
    'between the native Android layer and the React Native layer, the upgrade requires changes to exactly '
    'one file (WakeWordForegroundService.kt). Every line of JS — the hook, navigation, recording trigger, '
    'UI, Profile toggle — stays exactly as built. This is engineering foresight in action.'
)

t_comp = doc.add_table(rows=8, cols=3)
t_comp.style = 'Table Grid'
make_header_row(t_comp, ['Aspect', 'Current (SpeechRecognizer)', 'With Porcupine (Next Step)'])
comparison = [
    ('Mic session handling', 'Smart 8–15 second cycling sessions', 'Single continuous session — always open'),
    ('Custom wake phrase',   'Phonetically tuned phrase list',     'Neural model trained on "Hey OneTap" exactly'),
    ('Accuracy',             'Good — Google STT engine',           'Excellent — purpose-built neural wake word net'),
    ('False positive rate',  'Very low — curated phrase matching', 'Near-zero — trained model'),
    ('Network required',     'No — fully on-device',               'No — fully on-device'),
    ('Battery impact',       'Low',                                'Very Low — ultra-lightweight model'),
    ('Cost',                 'Zero — uses built-in Android API',   'Paid license — commercial tier'),
]
for i, (aspect, current, porcupine) in enumerate(comparison):
    row = t_comp.rows[i + 1]
    fill = 'F4F6F9' if i % 2 == 0 else 'FFFFFF'
    for c in row.cells:
        shade_cell(c, fill)
    r0 = row.cells[0].paragraphs[0].add_run(aspect)
    r0.bold = True; r0.font.name = 'Calibri'; r0.font.size = Pt(10); r0.font.color.rgb = DARK_BLUE
    r1 = row.cells[1].paragraphs[0].add_run(current)
    r1.font.name = 'Calibri'; r1.font.size = Pt(10); r1.font.color.rgb = MID_GRAY
    r2 = row.cells[2].paragraphs[0].add_run(porcupine)
    r2.bold = True; r2.font.name = 'Calibri'; r2.font.size = Pt(10); r2.font.color.rgb = GREEN

doc.add_paragraph()
add_body('Integration steps — fast to deliver once Porcupine access is confirmed:', bold=True)
for prefix, text in [
    ('Step 1:', 'Sign up at console.picovoice.ai and obtain a commercial license.'),
    ('Step 2:', 'Train a custom "Hey OneTap" wake word model in Porcupine Console — takes approximately 5 minutes.'),
    ('Step 3:', 'Replace WakeWordForegroundService.kt with Porcupine\'s PorcupineManager — the only file that changes.'),
    ('Step 4:', 'Drop the generated .ppn model file into android/app/src/main/assets/ — that\'s the entire model deployment.'),
    ('Step 5:', 'Build and ship — every line of React Native JS, navigation, recording trigger, and UI remains untouched.'),
]:
    add_bullet(text, bold_prefix=prefix + '  ')

# ══════════════════════════════════════════════════════════════════
# 5. Testing Summary
# ══════════════════════════════════════════════════════════════════
add_heading('5. Testing Summary — Wake Word Feature')
t_test = doc.add_table(rows=7, cols=2)
t_test.style = 'Table Grid'
make_header_row(t_test, ['Test Scenario', 'Result'])
tests = [
    ('Say "Hey OneTap" — app in background',           '✅  App opens, navigates to Record, recording starts'),
    ('Say "Hey OneTap" — app already open/foreground', '✅  Navigates to Record, recording starts without disruption'),
    ('Wake word toggle OFF — service stops',            '✅  Notification dismissed, microphone access stopped'),
    ('Recording active — service pauses',              '✅  Service stops during recording, restarts cleanly when idle'),
    ('Toggle changed in Profile → navigate to Record', '✅  Setting takes effect immediately on screen focus'),
    ('Device rebooted while toggle is ON',              '✅  Service resumes on next app launch via START_STICKY'),
]
for i, (scenario, result) in enumerate(tests):
    row = t_test.rows[i + 1]
    fill = 'F4F6F9' if i % 2 == 0 else 'FFFFFF'
    shade_cell(row.cells[0], fill); shade_cell(row.cells[1], fill)
    r0 = row.cells[0].paragraphs[0].add_run(scenario)
    r0.font.name = 'Calibri'; r0.font.size = Pt(10); r0.font.color.rgb = MID_GRAY
    r1 = row.cells[1].paragraphs[0].add_run(result)
    r1.bold = True; r1.font.name = 'Calibri'; r1.font.size = Pt(10); r1.font.color.rgb = GREEN

doc.add_paragraph()

# ══════════════════════════════════════════════════════════════════
# 6. App Architecture & Folder Structure
# ══════════════════════════════════════════════════════════════════
add_heading('6. App Architecture & Project Structure')
add_body(
    'The codebase was structured from the ground up following React Native best practices — clean separation '
    'of concerns, feature-first organisation, and a strict boundary between the native Android layer and the '
    'JavaScript layer. Every folder has a clear, single responsibility.'
)
add_code_block(
    'src/\n'
    '├── features/                    # Feature-first architecture\n'
    '│   ├── auth/                    # Authentication — login, biometric, create account\n'
    '│   │   ├── screens/             #   LoginScreen, CreateAccountScreen\n'
    '│   │   ├── hooks/               #   useBiometric, useAuthState\n'
    '│   │   └── store/               #   Redux slices for auth state\n'
    '│   ├── recording/               # Recording, AI processing, transcript\n'
    '│   │   ├── screens/             #   RecordingScreen, TranscriptScreen, ProcessingScreen\n'
    '│   │   ├── hooks/               #   useRecording, useWakeWord, useAudioPlayer\n'
    '│   │   └── store/               #   Redux slices for recording state\n'
    '│   ├── library/                 # Library — list, rename, delete, import\n'
    '│   │   ├── screens/             #   LibraryScreen\n'
    '│   │   └── hooks/               #   useLibrary\n'
    '│   └── profile/                 # Profile — language, wake word toggle\n'
    '│       └── screens/             #   ProfileScreen\n'
    '├── navigation/                  # React Navigation stack & tab definitions\n'
    '├── services/                    # Pure service layer\n'
    '│   ├── AzureAIService.ts        #   Whisper + GPT-4.1-mini calls\n'
    '│   ├── EncryptionService.ts     #   AES-256-CBC encrypt / decrypt\n'
    '│   ├── StorageService.ts        #   AsyncStorage wrapper\n'
    '│   └── FileService.ts           #   .onetap file read/write/import\n'
    '├── store/                       # Redux store root + middleware\n'
    '├── components/                  # Shared reusable UI components\n'
    '│   ├── WaveformVisualiser/\n'
    '│   ├── SeekBar/\n'
    '│   └── LanguagePicker/\n'
    '└── i18n/                        # Internationalisation — 10 language bundles\n'
    '\n'
    'android/app/src/main/java/com/onetap/\n'
    '├── WakeWordForegroundService.kt  # Native always-on background listener\n'
    '├── WakeWordModule.kt             # React Native bridge (NativeModule)\n'
    '└── WakeWordPackage.kt            # Bridge registration'
)

add_heading('6.1  Native ↔ JS Bridge Pattern', level=2)
add_body(
    'The Wake Word system uses Android\'s NativeModule bridge — the same pattern used by production-grade '
    'React Native libraries. Kotlin handles all hardware-level work; TypeScript handles all product logic. '
    'The boundary is clean, typed, and testable in isolation.'
)
add_code_block(
    'Kotlin (Android)                     TypeScript (React Native)\n'
    '─────────────────────────────────    ────────────────────────────────────\n'
    'WakeWordForegroundService.kt         useWakeWord.ts (custom hook)\n'
    '  SpeechRecognizer loop                NativeEventEmitter subscription\n'
    '  wake phrase matching                 enabled/disabled lifecycle\n'
    '  ToneGenerator beep                   onWakeWord callback ref\n'
    '  isAppInForeground()                  useFocusEffect sync\n'
    '  wakeTriggered debounce\n'
    '\n'
    'WakeWordModule.kt\n'
    '  startListening()  ──────────────► WakeWordModule.startListening()\n'
    '  stopListening()   ──────────────► WakeWordModule.stopListening()\n'
    '  emit("onWakeWord") ─────────────► emitter.addListener("onWakeWord", cb)'
)

doc.add_paragraph()

# ══════════════════════════════════════════════════════════════════
# 7. Engineering Best Practices
# ══════════════════════════════════════════════════════════════════
add_heading('7. Engineering Best Practices')
add_body(
    'Every area of the codebase was built with professional software engineering standards in mind. '
    'This is not just working code — it is maintainable, scalable, and production-ready code.'
)

add_heading('7.1  TypeScript — Strictly Typed Throughout', level=2)
for b in [
    'The entire React Native codebase is written in TypeScript with strict mode enabled — no any types, no implicit any, no escape hatches.',
    'All Redux store slices, action creators, and selectors are fully typed — reducers cannot receive wrong payload shapes at compile time.',
    'All API response types from Azure Whisper and GPT are modelled as interfaces — the app breaks at build time if an API shape changes unexpectedly.',
    'All navigation routes are typed with React Navigation\'s typed param list — navigating to a screen with the wrong params is a compile error, not a runtime crash.',
    'Custom hooks are typed with explicit generic return types — consumers always know exactly what they receive.',
]:
    add_bullet(b)

add_heading('7.2  React Hooks — Rules Strictly Followed', level=2)
for b in [
    'All custom hooks (useWakeWord, useRecording, useAudioPlayer, useBiometric) follow the Rules of Hooks — no conditional hook calls, no early returns before hook invocations.',
    'Platform guards (Platform.OS !== "android") are placed inside effect bodies, never at hook call sites — hooks are always called unconditionally.',
    'All useEffect dependencies are explicit and correct — no eslint-disable comments, no suppress-and-forget.',
    'useCallback and useMemo are applied precisely where they prevent unnecessary re-renders — and deliberately omitted where they would add complexity without benefit.',
    'useRef is used for values that must persist across renders without triggering re-renders (e.g. latest onWakeWord callback reference).',
]:
    add_bullet(b)

add_heading('7.3  State Management — Redux with Clean Slices', level=2)
for b in [
    'Application state is managed with Redux Toolkit — createSlice, createAsyncThunk, and the RTK DevTools pattern throughout.',
    'Each feature owns its own Redux slice — auth, recording, library — with no cross-slice mutations.',
    'Side effects (API calls, encryption, file I/O) are handled exclusively in thunks or services — reducers are pure functions with zero side effects.',
    'UI state (loading, error, progress) is derived from the store — no local useState for anything that crosses component boundaries.',
]:
    add_bullet(b)

add_heading('7.4  Security Engineering', level=2)
for b in [
    'Audio is encrypted to AES-256-CBC in memory immediately after recording — the plaintext audio buffer is never written to disk unencrypted.',
    'Encryption keys are derived per-user and stored in secure platform storage — never in AsyncStorage or plain files.',
    'The .onetap format is opaque to all other apps — even if a file is extracted from the device, it cannot be played without the key.',
    'Biometric authentication uses the Android BiometricPrompt API — the app never handles raw fingerprint data.',
    'All Azure API calls are made over HTTPS with proper credential management — no keys in source code.',
]:
    add_bullet(b)

add_heading('7.5  Performance Engineering', level=2)
for b in [
    'The recording screen re-renders are minimised — waveform data flows through a ref-based animation loop rather than state updates.',
    'The Library list uses optimised FlatList rendering with keyExtractor and getItemLayout — smooth scrolling even with large recording collections.',
    'Audio decryption is performed off the UI thread — the player never blocks the main thread while preparing playback.',
    'Wake word detection runs in a dedicated Android foreground service on its own thread — zero interference with the React Native JS thread.',
    'AsyncStorage reads are batched and cached — settings like language preference and wake word toggle are read once per screen focus, not on every render.',
]:
    add_bullet(b)

add_heading('7.6  Android Best Practices', level=2)
for b in [
    'Foreground service declared with foregroundServiceType="microphone" in AndroidManifest.xml — fully compliant with Android 14 foreground service requirements.',
    'FOREGROUND_SERVICE_IMMEDIATE flag set — notification appears instantly without the 10-second delay allowed on Android 12+.',
    'START_STICKY service restart policy — the wake word service survives system memory pressure and restarts automatically, exactly as designed.',
    'CPU wake lock used during recording — acquired when recording starts, released immediately when recording stops. No battery drain when idle.',
    'hasActiveReactInstance() guard on all bridge event emissions — prevents crash if a native event fires during React Native bridge teardown.',
    'All permissions declared in AndroidManifest.xml: RECORD_AUDIO, FOREGROUND_SERVICE, FOREGROUND_SERVICE_MICROPHONE, USE_BIOMETRIC, USE_FINGERPRINT.',
]:
    add_bullet(b)

doc.add_paragraph()

# ══════════════════════════════════════════════════════════════════
# 8. Conclusion
# ══════════════════════════════════════════════════════════════════
add_heading('8. Conclusion')
add_body(
    'OneTap is not a prototype with rough edges — it is a fully engineered, production-quality mobile '
    'application. From AES-256 encrypted recordings and a multi-language Azure AI pipeline to biometric '
    'login, deep-link file handling, deferred sharing, and a custom-built native wake word engine — '
    'every feature was designed and delivered to a high standard, following professional engineering '
    'practices at every level.'
)
add_body(
    'The Wake Word feature alone represents a significant engineering achievement: a fully custom, '
    'zero-dependency, always-on background voice detection system, built from scratch in Kotlin, '
    'bridged natively into React Native, and functioning reliably in real-world conditions. '
    'Every edge case — double-trigger prevention, foreground detection, service recovery, safe bridge '
    'event emission, instant notification — was thought through and handled correctly.'
)
add_body(
    'The codebase is strictly typed, cleanly structured, and architected for scale. The native Android '
    'and React Native layers are separated by a clean, well-defined bridge interface. '
    'Upgrading to Porcupine — the commercial industry standard — requires changing exactly one Kotlin file. '
    'That is what purposeful, forward-thinking engineering looks like.'
)

doc.add_paragraph()
footer_p = doc.add_paragraph()
footer_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
shade_paragraph(footer_p, 'F4F6F9')
body_run(footer_p,
    '[Your Name]  |  Senior React Native Developer  |  OneTap POC  |  July 2026  |  Android only — iOS requires paid Apple Developer account',
    color=RGBColor(0x88, 0x88, 0x88), size=Pt(9))

output = '/Users/sshitole/Desktop/OneTap_Mobile_App_Technical_Document.docx'
doc.save(output)
print(f'Saved → {output}')
