/**
 * Bijak Math: pieces shared by the login page (app config) and the app itself (engine):
 * the words in BM and English, the three Web Audio sounds and the side menu frame.
 * A 1:1 copy of the original site (bijakdigital21-lang.github.io/bijakmath), except that
 * login uses our own accounts (email + password, admin-approved emails) instead of Google.
 */
import { el } from '../../core/ui.js';
import { store } from '../../core/storage.js';
import { setLang as setCoreLang } from '../../core/i18n/index.js';

export const TEXT = {
  ms: {
    app_title: 'Minda Math - Sekolah Rendah KSSR',
    nav_home: '📚 Halaman Utama',
    nav_profile: '👤 Profil Pelajar',
    nav_scores: '🏆 Rekod Skor',
    nav_logout: '🚪 Log Keluar',
    login_welcome: 'Selamat Kembali! 👋',
    login_desc: 'Sila log masuk menggunakan emel yang dibenarkan.',
    login_email: 'Alamat Emel',
    login_pass: 'Kata Laluan',
    login_btn: 'Log Masuk 🚀',
    login_forgot: 'Lupa kata laluan?',
    login_contact: 'Hubungi Kami',
    prof_title: 'Siapa yang Sedang Belajar? 🧒👧',
    prof_desc: 'Pilih profil pelajar atau tambah profil baharu.',
    prof_add_title: 'Tambah Profil Baharu',
    prof_placeholder: 'Masukkan nama pelajar...',
    prof_add_btn: 'Tambah Profil ➕',
    prof_need_name: 'Sila masukkan nama pelajar.',
    no_profiles: 'Tiada profil lagi. Sila cipta profil di bawah!',
    year_title: 'Pilih Tahap Tahun 📚',
    year_desc: 'Sila pilih tahun persekolahan anda.',
    switch_prof_btn: 'Tukar Profil 🔄',
    badge_profile: 'Profil',
    badge_level: 'Tahap',
    switch_year_btn: 'Tukar Tahap 🔄',
    home_subtitle: 'Pilih topik matematik di bawah untuk mula menjawab soalan.',
    count_title: 'Pilih Bilangan Soalan 📝',
    count_desc: 'Berapa banyak soalan yang anda ingin jawab?',
    questions_lbl: 'Soalan',
    back_home_btn: 'Kembali ke Utama 🏠',
    acc_title: 'Akaun & Profil Pelajar 👤',
    acc_email: 'Emel Akaun:',
    acc_active_prof: 'Profil Pelajar Aktif:',
    acc_active_year: 'Tahap Dipilih:',
    acc_switch_btn: 'Tukar / Tambah Profil 🔄',
    scores_title: '🏆 Rekod Percubaan Kuiz',
    scores_desc: 'Sejarah pencapaian latihan matematik anda!',
    scores_loading: 'Memuatkan sejarah...',
    scores_none: 'Tiada rekod kuiz lagi!',
    scores_error: 'Ralat memuatkan sejarah.',
    clear_confirm: 'Adakah anda pasti mahu mengosongkan semua rekod untuk {name}?',
    th_no: 'No.',
    th_topic: 'Topik',
    th_score: 'Skor (%)',
    th_date: 'Tarikh & Masa',
    clear_history_btn: 'Kosongkan Rekod 🗑️',
    quiz_q_label: 'Soalan',
    quiz_score_label: 'Skor',
    next_q_btn: 'Soalan Seterusnya',
    menu_btn: 'Utama 🏠',
    quit_confirm: 'Adakah anda pasti mahu keluar ke halaman utama? Kemajuan kuiz ini akan ditutup.',
    res_title: 'Syabas! Tahniah! 🎉',
    res_desc: 'Anda telah selesai menjawab kuiz!',
    res_menu_btn: 'Kembali ke Menu 🏠',
    res_date: 'Tarikh',
    fb_100: 'Hebat! Cemerlang sepenuhnya! 🌟',
    fb_80: 'Syabas! Prestasi yang sangat baik! 👍',
    fb_50: 'Bagus, teruskan berusaha! 💪',
    fb_0: 'Jangan putus asa, cuba lagi ya! 🚀',
    logged_out: 'Anda telah berjaya log keluar.',
    year: 'Tahun',
    hi: 'Hai',
    pupil: 'Pelajar',
    lang_other: 'English',
    year_1: 'Tahun 1 🎒', year_2: 'Tahun 2 ✏️', year_3: 'Tahun 3 📐', year_4: 'Tahun 4 🧮', year_5: 'Tahun 5 📈', year_6: 'Tahun 6 🎓',
    check_btn: 'Semak ✔',
    how_title: '🧮 Cara kira',
    clear_btn: 'Padam 🧽',
    correct_msg: 'Betul! Syabas! 🎉',
    wrong_msg: 'Jawapan yang betul:',
    total_lbl: 'Jumlah',
    hour_lbl: 'Jam',
    minute_lbl: 'Minit',
    type_here: 'Taip jawapan',
    shaded_lbl: 'Diwarnakan',
    order_hint: 'Tekan nombor mengikut susunan. Tekan sekali lagi untuk buang.',
    coins_hint: 'Tekan wang di bawah. Tekan wang dalam dulang untuk buang.',
    shade_hint: 'Tekan bahagian rajah untuk mewarnakannya.',
  },
  en: {
    app_title: 'Minda Math - Primary School KSSR',
    nav_home: '📚 Home Page',
    nav_profile: '👤 Student Profile',
    nav_scores: '🏆 Score Records',
    nav_logout: '🚪 Log Out',
    login_welcome: 'Welcome Back! 👋',
    login_desc: 'Please log in using your authorised email.',
    login_email: 'Email Address',
    login_pass: 'Password',
    login_btn: 'Log In 🚀',
    login_forgot: 'Forgot password?',
    login_contact: 'Contact Us',
    prof_title: 'Who is Learning? 🧒👧',
    prof_desc: 'Choose a student profile or add a new one.',
    prof_add_title: 'Add New Profile',
    prof_placeholder: 'Enter student name...',
    prof_add_btn: 'Add Profile ➕',
    prof_need_name: 'Please enter student name.',
    no_profiles: 'No profiles yet. Please create a profile below!',
    year_title: 'Select Year Level 📚',
    year_desc: 'Please select your school year level.',
    switch_prof_btn: 'Switch Profile 🔄',
    badge_profile: 'Profile',
    badge_level: 'Level',
    switch_year_btn: 'Switch Level 🔄',
    home_subtitle: 'Choose a math topic below to start answering questions.',
    count_title: 'Select Question Count 📝',
    count_desc: 'How many questions would you like to answer?',
    questions_lbl: 'Questions',
    back_home_btn: 'Back to Home 🏠',
    acc_title: 'Account & Student Profile 👤',
    acc_email: 'Account Email:',
    acc_active_prof: 'Active Student Profile:',
    acc_active_year: 'Selected Level:',
    acc_switch_btn: 'Switch / Add Profile 🔄',
    scores_title: '🏆 Quiz Attempt Records',
    scores_desc: 'Your math practice achievement history!',
    scores_loading: 'Loading history...',
    scores_none: 'No quiz records yet!',
    scores_error: 'Error loading history.',
    clear_confirm: 'Are you sure you want to clear all records for {name}?',
    th_no: 'No.',
    th_topic: 'Topic',
    th_score: 'Score (%)',
    th_date: 'Date & Time',
    clear_history_btn: 'Clear Records 🗑️',
    quiz_q_label: 'Question',
    quiz_score_label: 'Score',
    next_q_btn: 'Next Question',
    menu_btn: 'Home 🏠',
    quit_confirm: 'Are you sure you want to return home? Current quiz progress will be closed.',
    res_title: 'Well Done! Congratulations! 🎉',
    res_desc: 'You have completed the quiz!',
    res_menu_btn: 'Back to Menu 🏠',
    res_date: 'Date',
    fb_100: 'Outstanding! Perfect score! 🌟',
    fb_80: 'Great job! Excellent performance! 👍',
    fb_50: 'Good effort, keep practicing! 💪',
    fb_0: "Don't give up, try again! 🚀",
    logged_out: 'You have successfully logged out.',
    year: 'Year',
    hi: 'Hi',
    pupil: 'Student',
    lang_other: 'Bahasa Melayu',
    year_1: 'Year 1 🎒', year_2: 'Year 2 ✏️', year_3: 'Year 3 📐', year_4: 'Year 4 🧮', year_5: 'Year 5 📈', year_6: 'Year 6 🎓',
    check_btn: 'Check ✔',
    how_title: '🧮 How to work it out',
    clear_btn: 'Clear 🧽',
    correct_msg: 'Correct! Well done! 🎉',
    wrong_msg: 'The right answer:',
    total_lbl: 'Total',
    hour_lbl: 'Hour',
    minute_lbl: 'Minute',
    type_here: 'Type your answer',
    shaded_lbl: 'Coloured',
    order_hint: 'Tap the numbers in order. Tap again to take one back.',
    coins_hint: 'Tap the money below. Tap money in the tray to take it back.',
    shade_hint: 'Tap the parts of the shape to colour them.',
  },
};

/** The app starts in Bahasa Melayu, like the original; the choice is remembered on this device. */
export const lang = () => (store.get('bm-lang') === 'en' ? 'en' : 'ms');
export function setLang(l) {
  store.set('bm-lang', l);
  setCoreLang(l); // login error messages follow too
  document.title = TEXT[l].app_title;
}
export const T = (key, vars = {}) => (TEXT[lang()][key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

/* ---------- Sounds: the original's Web Audio notes ---------- */
let ctx;
const audio = () => {
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};
export function playClickSound() {
  try {
    const a = audio(); const osc = a.createOscillator(); const gain = a.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, a.currentTime);
    osc.frequency.exponentialRampToValueAtTime(300, a.currentTime + 0.08);
    gain.gain.setValueAtTime(0.2, a.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, a.currentTime + 0.08);
    osc.connect(gain); gain.connect(a.destination);
    osc.start(); osc.stop(a.currentTime + 0.08);
  } catch { /* no sound on this device */ }
}
export function playCorrectSound() {
  try {
    const a = audio(); const now = a.currentTime;
    [[523.25, now, now + 0.15], [659.25, now + 0.1, now + 0.3]].forEach(([f, s, e]) => {
      const osc = a.createOscillator(); const gain = a.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, s);
      gain.gain.setValueAtTime(0.3, s);
      gain.gain.linearRampToValueAtTime(0.01, e);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(s); osc.stop(e);
    });
  } catch { /* no sound */ }
}
export function playWrongSound() {
  try {
    const a = audio(); const now = a.currentTime;
    const osc = a.createOscillator(); const gain = a.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(130, now + 0.25);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.25);
    osc.connect(gain); gain.connect(a.destination);
    osc.start(); osc.stop(now + 0.25);
  } catch { /* no sound */ }
}

/* ---------- Frame: side menu + white card with the yellow border ---------- */
export const LOGO = 'images/bijakmath/logo.webp';

/**
 * Builds the page: the ☰ button (phones), the side menu (logo, title, and the menu once signed in)
 * and the main card. `menu` is a list of { key, onClick, cls, active, label }.
 */
export function frame({ menu = null }, ...content) {
  const sidebar = el('div.bm-sidebar', {},
    el('div.bm-sidebar-logo', {}, el('img', { src: LOGO, alt: 'Logo Minda Math' })),
    el('div.bm-sidebar-title', {}, 'Minda Math'),
    el('div.bm-sidebar-subtitle', {}, 'Sekolah Rendah KSSR'),
    menu ? el('ul.bm-nav-menu', {}, menu.map((m) => el(`li.bm-nav-item${m.cls ? `.${m.cls}` : ''}${m.active ? '.active' : ''}`, {
      role: 'button', tabindex: '0',
      onclick: () => { playClickSound(); sidebar.classList.remove('open'); m.onClick(); },
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } },
    }, m.label ?? T(m.key)))) : null);
  const toggle = el('button.bm-mobile-toggle', {
    type: 'button', 'aria-label': 'Menu',
    onclick: (e) => { e.stopPropagation(); sidebar.classList.toggle('open'); },
  }, '☰');
  const container = el('div.bm-container', {}, ...content);
  const root = el('div.bm-app', {
    // Tap outside the side menu closes it on phones.
    onclick: (e) => {
      if (innerWidth <= 768 && sidebar.classList.contains('open') && !sidebar.contains(e.target) && !toggle.contains(e.target)) sidebar.classList.remove('open');
    },
  }, toggle, sidebar, el('div.bm-main-content', {}, container));
  return { root, sidebar, container };
}
