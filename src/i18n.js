// Interface language: English and Turkish.
// The reader's choice is remembered; the first visit follows the browser language.
// Saved books keep their status and genres in English (the stable keys), so a shelf
// reads correctly in either language. Only what is shown on screen is translated.

const STRINGS = {
  en: {
    docTitle: 'Folio — a reading library',
    brandSub: 'a reading library',
    goalKicker: 'Reading goal',
    loading: 'Opening the library…',
    loadError: 'The library could not open — WebGL may be unavailable in this browser.',
    introTitle: 'How many books do you want to read?',
    introText: "We'll set aside that many places on the shelf. Each book you read takes its place there.",
    goalAria: 'Number of books',
    booksUnit: 'books',
    reserve: 'Reserve my shelf',
    orPick: 'or pick',
    toDay: 'Switch to daylight',
    toEvening: 'Switch to evening',
    hintWide: 'Drag to look around. Scroll or select a book to return to your shelf.',
    hintEmpty: (n) => `Place ${n} · empty`,
    hintSome: 'Choose a book to add or update its details.',
    hintFirst: 'Your shelf is ready. Choose an empty place for your first book.',
    wideView: 'Wide view',
    backToShelf: 'Back to my shelf',
    changeGoal: 'Change goal',
    card: 'Catalogue card',
    close: 'Close',
    fTitle: 'Title',
    titlePh: 'Search Open Library…',
    fAuthor: 'Author',
    fStarted: 'Started',
    fFinished: 'Finished',
    fPages: 'Pages',
    of: 'of',
    fStatus: 'Status',
    fGenre: 'Genre',
    fRating: 'Rating',
    fNotes: 'Notes',
    notesPh: 'A line you underlined…',
    withdraw: 'Withdraw',
    cancel: 'Cancel',
    save: 'File on shelf',
    coverTitle: 'Title',
    coverAuthor: 'Author',
    changeCover: 'Change cover',
    uploadCover: 'Upload cover',
    stars: (n) => `${n} star${n > 1 ? 's' : ''}`,
    spineColour: (c) => `Spine colour ${c}`,
    searchError: 'Open Library could not be reached. You can still type the details yourself.',
    unknownAuthor: 'Unknown author',
    fromOL: 'From Open Library',
    noMatches: 'No matches. Keep typing, or fill the card in by hand.',
    untitled: 'Untitled',
    plate: (n) => `${n} ${n === 1 ? 'book' : 'books'}`,
    language: 'Language',
    // years
    year: 'Year',
    // list and stats panel
    myBooks: 'My books',
    tabList: 'List',
    tabStats: 'Stats',
    listSearch: 'Search your books…',
    sortLabel: 'Sort',
    sortShelf: 'Shelf order',
    sortTitle: 'Title',
    sortAuthor: 'Author',
    sortRating: 'Rating',
    sortFinished: 'Date finished',
    all: 'All',
    listEmpty: 'No books on this shelf yet. Choose an empty place on the shelf to add one.',
    listNoMatch: 'No books match.',
    pagesShort: (n) => `${n} p.`,
    statFiled: 'On the shelf',
    statFinished: 'Finished',
    statPages: 'Pages read',
    statRating: 'Average rating',
    ofGoal: (n) => `of ${n}`,
    noRating: 'no ratings yet',
    paceAhead: (n) => `${n} ${n === 1 ? 'book' : 'books'} ahead of an even pace for your goal`,
    paceBehind: (n) => `${n} ${n === 1 ? 'book' : 'books'} behind an even pace for your goal`,
    paceOn: 'Right on an even pace for your goal',
    perMonth: 'Books finished per month',
    monthTip: (m, n) => `${m}: ${n} ${n === 1 ? 'book' : 'books'}`,
    undated: (n) => `${n} finished ${n === 1 ? 'book has' : 'books have'} no finish date in this year, so ${n === 1 ? 'it is' : 'they are'} not in the chart.`,
    genresTitle: 'Genres',
    noGenres: 'No genres chosen yet.',
    statsEmpty: 'Stats appear here as you file books.',
    // ISBN barcode scanner
    scan: 'Scan barcode',
    scanHint: 'Point the camera at the barcode on the back of the book.',
    scanStarting: 'Starting the camera…',
    scanDenied: 'Camera access was not allowed. You can also type the ISBN in the title field.',
    scanUnavailable: 'The camera cannot be used in this browser. You can type the ISBN in the title field.',
    scanNotIsbn: 'That barcode is not an ISBN. Look for the one starting with 978 or 979.',
    isbnSearching: (i) => `Looking up ISBN ${i}…`,
    isbnNone: (i) => `No book found for ISBN ${i}. You can fill the card in by hand.`,
  },
  tr: {
    docTitle: 'Folio — bir okuma kütüphanesi',
    brandSub: 'bir okuma kütüphanesi',
    goalKicker: 'Okuma hedefi',
    loading: 'Kütüphane açılıyor…',
    loadError: 'Kütüphane açılamadı. Bu tarayıcıda WebGL kullanılamıyor olabilir.',
    introTitle: 'Kaç kitap okumak istiyorsun?',
    introText: 'Rafta o kadar yer ayıracağız. Okuduğun her kitap oradaki yerini alacak.',
    goalAria: 'Kitap sayısı',
    booksUnit: 'kitap',
    reserve: 'Rafımı ayır',
    orPick: 'ya da seç',
    toDay: 'Gün ışığına geç',
    toEvening: 'Akşama geç',
    hintWide: 'Etrafa bakmak için sürükle. Rafına dönmek için kaydır ya da bir kitap seç.',
    hintEmpty: (n) => `${n}. yer · boş`,
    hintSome: 'Eklemek ya da bilgilerini güncellemek için bir kitap seç.',
    hintFirst: 'Rafın hazır. İlk kitabın için boş bir yer seç.',
    wideView: 'Geniş görünüm',
    backToShelf: 'Rafıma dön',
    changeGoal: 'Hedefi değiştir',
    card: 'Katalog kartı',
    close: 'Kapat',
    fTitle: 'Kitap',
    titlePh: 'Open Library’de ara…',
    fAuthor: 'Yazar',
    fStarted: 'Başlangıç',
    fFinished: 'Bitiş',
    fPages: 'Sayfa',
    of: '/',
    fStatus: 'Durum',
    fGenre: 'Tür',
    fRating: 'Puan',
    fNotes: 'Notlar',
    notesPh: 'Altını çizdiğin bir satır…',
    withdraw: 'Raftan kaldır',
    cancel: 'Vazgeç',
    save: 'Rafa yerleştir',
    coverTitle: 'Kitap adı',
    coverAuthor: 'Yazar',
    changeCover: 'Kapağı değiştir',
    uploadCover: 'Kapak yükle',
    stars: (n) => `${n} yıldız`,
    spineColour: (c) => `Sırt rengi ${c}`,
    searchError: 'Open Library’ye ulaşılamadı. Bilgileri yine de kendin yazabilirsin.',
    unknownAuthor: 'Bilinmeyen yazar',
    fromOL: 'Open Library’den',
    noMatches: 'Sonuç yok. Yazmaya devam et ya da kartı elle doldur.',
    untitled: 'Adsız',
    plate: (n) => `${n} kitap`,
    language: 'Dil',
    // yıllar
    year: 'Yıl',
    // liste ve istatistik paneli
    myBooks: 'Kitaplarım',
    tabList: 'Liste',
    tabStats: 'İstatistik',
    listSearch: 'Kitaplarında ara…',
    sortLabel: 'Sırala',
    sortShelf: 'Raf sırası',
    sortTitle: 'Kitap adı',
    sortAuthor: 'Yazar',
    sortRating: 'Puan',
    sortFinished: 'Bitiş tarihi',
    all: 'Tümü',
    listEmpty: 'Bu rafta henüz kitap yok. Eklemek için raftan boş bir yer seç.',
    listNoMatch: 'Eşleşen kitap yok.',
    pagesShort: (n) => `${n} s.`,
    statFiled: 'Rafta',
    statFinished: 'Biten',
    statPages: 'Okunan sayfa',
    statRating: 'Ortalama puan',
    ofGoal: (n) => `hedef ${n}`,
    noRating: 'henüz puan yok',
    paceAhead: (n) => `Hedefine eşit tempoya göre ${n} kitap öndesin`,
    paceBehind: (n) => `Hedefine eşit tempoya göre ${n} kitap geridesin`,
    paceOn: 'Hedefine eşit tempodasın',
    perMonth: 'Aylara göre biten kitaplar',
    monthTip: (m, n) => `${m}: ${n} kitap`,
    undated: (n) => `Biten ${n} kitabın bu yıl içinde bitiş tarihi yok, bu yüzden grafikte değil.`,
    genresTitle: 'Türler',
    noGenres: 'Henüz tür seçilmedi.',
    statsEmpty: 'Kitap ekledikçe istatistikler burada görünecek.',
    // ISBN barkod okuyucu
    scan: 'Barkod tara',
    scanHint: 'Kamerayı kitabın arkasındaki barkoda tut.',
    scanStarting: 'Kamera açılıyor…',
    scanDenied: 'Kamera izni verilmedi. ISBN numarasını kitap adı alanına da yazabilirsin.',
    scanUnavailable: 'Bu tarayıcıda kamera kullanılamıyor. ISBN numarasını kitap adı alanına yazabilirsin.',
    scanNotIsbn: 'Bu barkod bir ISBN değil. 978 ya da 979 ile başlayanı bul.',
    isbnSearching: (i) => `ISBN ${i} aranıyor…`,
    isbnNone: (i) => `ISBN ${i} için kitap bulunamadı. Kartı elle doldurabilirsin.`,
  },
};

// Statuses and genres as they are saved (English) → how they read in other languages.
const LABELS = {
  tr: {
    'To read': 'Okunacak', Reading: 'Okunuyor', Finished: 'Bitti',
    Fiction: 'Kurgu', 'Non-fiction': 'Kurgu dışı', Poetry: 'Şiir', History: 'Tarih',
    Philosophy: 'Felsefe', Science: 'Bilim', Biography: 'Biyografi', Essays: 'Deneme',
  },
};

export const LANGS = Object.keys(STRINGS);
const KEY = 'folio-lang';

function initial() {
  try { const s = localStorage.getItem(KEY); if (STRINGS[s]) return s; } catch (e) { /* private mode */ }
  const nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
  return LANGS.find(l => nav.toLowerCase().startsWith(l)) || 'en';
}
let lang = initial();

export const getLang = () => lang;

export function t(key, ...args) {
  const s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
  return typeof s === 'function' ? s(...args) : s;
}

// A saved status or genre, in the current language.
export const label = (v) => (LABELS[lang] && LABELS[lang][v]) || v;

// A status or genre written in any language → the English value that is saved.
export function toKey(v) {
  for (const map of Object.values(LABELS)) {
    const hit = Object.keys(map).find(k => map[k] === v);
    if (hit) return hit;
  }
  return v;
}

// Fills in every element marked with data-i18n (text) or data-i18n-<attr> (attribute).
export function applyStatic(root = document) {
  document.documentElement.lang = lang;
  document.title = t('docTitle');
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  for (const attr of ['placeholder', 'aria-label', 'title']) {
    root.querySelectorAll(`[data-i18n-${attr}]`).forEach(el => el.setAttribute(attr, t(el.getAttribute(`data-i18n-${attr}`))));
  }
}

export function setLang(l) {
  if (!STRINGS[l] || l === lang) return false;
  lang = l;
  try { localStorage.setItem(KEY, l); } catch (e) { /* not saved, still switches */ }
  applyStatic();
  return true;
}
