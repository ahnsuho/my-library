import { useState, useEffect, useCallback, useRef } from "react";

const CATEGORIES = ["전체", "문학", "인문", "경영/경제", "자기계발", "과학/기술", "역사", "예술", "사회", "기타"];

// ─── Icons ───
const Icons = {
  plus: <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>,
  search: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="7.5" cy="7.5" r="5" stroke="currentColor" strokeWidth="1.8"/><path d="M12 12l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>,
  book: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M3 18V4a2 2 0 012-2h10a2 2 0 012 2v14" stroke="currentColor" strokeWidth="1.5"/><path d="M3 18a2 2 0 012-2h12v4H5a2 2 0 01-2-2z" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity="0.08"/></svg>,
  back: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M14 5l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  edit: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M11.5 2.5l2 2L5 13H3v-2l8.5-8.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/></svg>,
  trash: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 4h10M6 4V3h4v1M5 4v9h6V4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  calendar: <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1.5" y="2.5" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.2"/><path d="M1.5 5.5h11M4.5 1v2.5M9.5 1v2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>,
  check: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4 9.5l3.5 3.5 6.5-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  sort: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 5h8M4 8h6M4 11h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  close: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M5 5l8 8M13 5l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>,
  download: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 2v9M4.5 7.5L8 11l3.5-3.5M3 13h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  upload: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 11V2M4.5 5.5L8 2l3.5 3.5M3 13h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>,
};

const SPINE_COLORS = [
  "#8B4513", "#2F4F4F", "#800020", "#1B3F5C", "#4A5D23",
  "#6B3A5D", "#C17817", "#3C4F65", "#7A3B2E", "#2D5043",
  "#5C4033", "#3D5A80", "#8B635C", "#4A6741", "#6E4B3A",
];

const getSpineColor = (title) => {
  let hash = 0;
  for (let i = 0; i < (title || "").length; i++) hash = ((hash << 5) - hash + title.charCodeAt(i)) | 0;
  return SPINE_COLORS[Math.abs(hash) % SPINE_COLORS.length];
};

const genId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const formatDate = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  return `${dt.getFullYear()}.${String(dt.getMonth()+1).padStart(2,"0")}.${String(dt.getDate()).padStart(2,"0")}`;
};

// ─── Storage helpers (localStorage) ───
const STORAGE_KEY = "my-library-books";

const saveBooks = (books) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
  } catch (e) {
    console.error("Save failed:", e);
  }
};

const loadBooks = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Load failed:", e);
    return [];
  }
};

// ─── Export / Import ───
const exportBooks = (books) => {
  const json = JSON.stringify(books, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `나의서재_백업_${new Date().toISOString().split("T")[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

const importBooks = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (Array.isArray(data)) resolve(data);
        else reject(new Error("잘못된 형식"));
      } catch { reject(new Error("파일을 읽을 수 없습니다")); }
    };
    reader.readAsText(file);
  });
};

// ─── Star Rating ───
function StarRating({ value, onChange, size = 22 }) {
  return (
    <div style={{ display: "flex", gap: 2 }}>
      {[1,2,3,4,5].map(n => (
        <button key={n} onClick={() => onChange?.(n === value ? 0 : n)}
          style={{ background: "none", border: "none", padding: 2, cursor: onChange ? "pointer" : "default" }}>
          <svg width={size} height={size} viewBox="0 0 14 14">
            <path d="M7 1l1.76 3.57 3.94.57-2.85 2.78.67 3.93L7 10.07 3.48 11.85l.67-3.93L1.3 5.14l3.94-.57L7 1z"
              stroke="#C17817" strokeWidth="0.8"
              fill={n <= value ? "#C17817" : "transparent"} />
          </svg>
        </button>
      ))}
    </div>
  );
}

// ─── Main App ───
export default function MyLibrary() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("list");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("전체");
  const [sortBy, setSortBy] = useState("recent");
  const [selectedBook, setSelectedBook] = useState(null);
  const [editingBook, setEditingBook] = useState(null);
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [toast, setToast] = useState("");
  const saveTimer = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const b = loadBooks();
    setBooks(b);
    setLoading(false);
  }, []);

  const debouncedSave = useCallback((newBooks) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveBooks(newBooks), 300);
  }, []);

  const updateBooks = (newBooks) => {
    setBooks(newBooks);
    debouncedSave(newBooks);
  };

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2000); };

  const addBook = (book) => {
    const newBooks = [{ ...book, id: genId(), createdAt: new Date().toISOString() }, ...books];
    updateBooks(newBooks);
    showToast("책이 등록되었습니다");
    setView("list");
  };

  const updateBook = (book) => {
    const newBooks = books.map(b => b.id === book.id ? book : b);
    updateBooks(newBooks);
    showToast("수정되었습니다");
    setSelectedBook(book);
    setEditingBook(null);
  };

  const deleteBook = (id) => {
    updateBooks(books.filter(b => b.id !== id));
    showToast("삭제되었습니다");
    setSelectedBook(null);
    setView("list");
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importBooks(file);
      const merged = [...imported.filter(ib => !books.find(b => b.id === ib.id)), ...books];
      updateBooks(merged);
      showToast(`${imported.length}권 가져오기 완료`);
    } catch (err) {
      showToast(err.message);
    }
    e.target.value = "";
  };

  const filtered = books
    .filter(b => catFilter === "전체" || b.category === catFilter)
    .filter(b => {
      if (!search) return true;
      const s = search.toLowerCase();
      return (b.title||"").toLowerCase().includes(s) ||
             (b.author||"").toLowerCase().includes(s) ||
             (b.publisher||"").toLowerCase().includes(s);
    })
    .sort((a, b) => {
      if (sortBy === "recent") return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortBy === "title") return (a.title||"").localeCompare(b.title||"", "ko");
      if (sortBy === "author") return (a.author||"").localeCompare(b.author||"", "ko");
      if (sortBy === "rating") return (b.rating||0) - (a.rating||0);
      return 0;
    });

  if (loading) return (
    <div style={S.loadingWrap}>
      <div style={S.loadingBook}>{Icons.book}</div>
      <p style={S.loadingText}>서재를 여는 중...</p>
    </div>
  );

  return (
    <div style={S.app}>
      {toast && <div style={S.toast}>{toast}</div>}
      <input ref={fileInputRef} type="file" accept=".json" style={{ display: "none" }} onChange={handleImport} />

      {view === "list" && (
        <ListView books={filtered} total={books.length} search={search} setSearch={setSearch}
          catFilter={catFilter} setCatFilter={setCatFilter} sortBy={sortBy} setSortBy={setSortBy}
          showSortMenu={showSortMenu} setShowSortMenu={setShowSortMenu}
          showSettings={showSettings} setShowSettings={setShowSettings}
          onAdd={() => { setEditingBook(null); setView("form"); }}
          onSelect={(b) => { setSelectedBook(b); setView("detail"); }}
          onExport={() => { exportBooks(books); showToast("백업 파일 다운로드 완료"); }}
          onImport={() => fileInputRef.current?.click()}
          allBooks={books} />
      )}
      {view === "form" && (
        <BookForm book={editingBook} onSave={editingBook ? updateBook : addBook}
          onCancel={() => { setView(editingBook ? "detail" : "list"); setEditingBook(null); }} />
      )}
      {view === "detail" && selectedBook && (
        <BookDetail book={selectedBook}
          onBack={() => { setSelectedBook(null); setView("list"); }}
          onEdit={() => { setEditingBook(selectedBook); setView("form"); }}
          onDelete={() => deleteBook(selectedBook.id)}
          onUpdate={(b) => { updateBook(b); }} />
      )}
    </div>
  );
}

// ─── List View ───
function ListView({ books, total, search, setSearch, catFilter, setCatFilter, sortBy, setSortBy,
  showSortMenu, setShowSortMenu, showSettings, setShowSettings, onAdd, onSelect, onExport, onImport, allBooks }) {

  // Stats
  const readBooks = allBooks.filter(b => b.readings?.length > 0).length;
  const totalReadings = allBooks.reduce((sum, b) => sum + (b.readings?.length || 0), 0);

  return (
    <div style={S.listView}>
      {/* Header */}
      <div style={S.header}>
        <div style={S.headerTop}>
          <div>
            <h1 style={S.headerTitle}>나의 서재</h1>
            <p style={S.headerSub}>{total}권의 책 · {readBooks}권 읽음 · 총 {totalReadings}회 독서</p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button style={S.settingsBtn} onClick={() => setShowSettings(!showSettings)}>⋯</button>
            <button style={S.addBtn} onClick={onAdd}>{Icons.plus}<span>등록</span></button>
          </div>
        </div>

        {/* Settings dropdown */}
        {showSettings && (
          <div style={S.settingsMenu}>
            <button style={S.settingsItem} onClick={() => { onExport(); setShowSettings(false); }}>
              {Icons.download}<span>백업 내보내기 (JSON)</span>
            </button>
            <button style={S.settingsItem} onClick={() => { onImport(); setShowSettings(false); }}>
              {Icons.upload}<span>백업 가져오기</span>
            </button>
          </div>
        )}

        {/* Search */}
        <div style={S.searchWrap}>
          <span style={S.searchIcon}>{Icons.search}</span>
          <input style={S.searchInput} placeholder="제목, 작가, 출판사 검색..."
            value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button style={S.clearBtn} onClick={() => setSearch("")}>{Icons.close}</button>}
        </div>

        {/* Categories */}
        <div style={S.catScroll}>
          {CATEGORIES.map(c => (
            <button key={c} onClick={() => setCatFilter(c)}
              style={{ ...S.catChip, ...(catFilter === c ? S.catChipActive : {}) }}>{c}</button>
          ))}
        </div>

        {/* Sort */}
        <div style={S.sortRow}>
          <span style={S.resultCount}>{books.length}권</span>
          <div style={{ position: "relative" }}>
            <button style={S.sortBtn} onClick={() => setShowSortMenu(!showSortMenu)}>
              {Icons.sort}
              <span>{{ recent: "최근 등록순", title: "제목순", author: "작가순", rating: "별점순" }[sortBy]}</span>
            </button>
            {showSortMenu && (
              <div style={S.sortMenu}>
                {[["recent","최근 등록순"],["title","제목순"],["author","작가순"],["rating","별점순"]].map(([k,v]) => (
                  <button key={k} style={{...S.sortMenuItem, ...(sortBy===k?{color:"#C17817",fontWeight:600}:{})}}
                    onClick={() => { setSortBy(k); setShowSortMenu(false); }}>{v}</button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Book List */}
      <div style={S.bookList}>
        {books.length === 0 ? (
          <div style={S.empty}>
            <div style={{ fontSize: 48, marginBottom: 12, opacity: 0.3 }}>{Icons.book}</div>
            <p style={{ color: "#8B7355", fontSize: 15 }}>
              {search || catFilter !== "전체" ? "검색 결과가 없습니다" : "아직 등록된 책이 없습니다"}
            </p>
            {!search && catFilter === "전체" && (
              <p style={{ color: "#A89880", fontSize: 13, marginTop: 8 }}>
                상단의 '등록' 버튼을 눌러 첫 책을 추가해보세요
              </p>
            )}
          </div>
        ) : (
          books.map(book => (
            <button key={book.id} style={S.bookCard} onClick={() => onSelect(book)}>
              <div style={{ ...S.bookSpine, background: getSpineColor(book.title) }} />
              <div style={S.bookInfo}>
                <div style={S.bookTitle}>{book.title || "제목 없음"}</div>
                <div style={S.bookMeta}>
                  {book.author && <span>{book.author}</span>}
                  {book.author && book.publisher && <span style={S.dot}>·</span>}
                  {book.publisher && <span>{book.publisher}</span>}
                </div>
                <div style={S.bookFooter}>
                  {book.category && book.category !== "기타" && <span style={S.catBadge}>{book.category}</span>}
                  {book.rating > 0 && <span style={S.ratingBadge}>{"★".repeat(book.rating)}</span>}
                  {book.readings?.length > 0 && (
                    <span style={S.readCount}>{Icons.calendar} {book.readings.length}회 읽음</span>
                  )}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

// ─── Book Detail ───
function BookDetail({ book, onBack, onEdit, onDelete, onUpdate }) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [newNote, setNewNote] = useState("");
  const [showAddReading, setShowAddReading] = useState(false);

  const addReading = () => {
    if (!newDate) return;
    const updated = {
      ...book,
      readings: [...(book.readings || []), { date: newDate, note: newNote, id: genId() }]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
    };
    onUpdate(updated);
    setNewDate(""); setNewNote(""); setShowAddReading(false);
  };

  const removeReading = (rid) => {
    onUpdate({ ...book, readings: (book.readings || []).filter(r => r.id !== rid) });
  };

  return (
    <div style={S.detailView}>
      <div style={S.detailHeader}>
        <button style={S.backBtn} onClick={onBack}>{Icons.back}</button>
        <div style={S.detailActions}>
          <button style={S.iconBtn} onClick={onEdit}>{Icons.edit}</button>
          <button style={{ ...S.iconBtn, color: "#B33" }} onClick={() => setShowDeleteConfirm(true)}>{Icons.trash}</button>
        </div>
      </div>

      <div style={S.detailBookVisual}>
        <div style={{ ...S.detailCover, background: getSpineColor(book.title) }}>
          <span style={S.coverTitle}>{book.title}</span>
          <span style={S.coverAuthor}>{book.author}</span>
        </div>
      </div>

      <div style={S.detailBody}>
        <h2 style={S.detailTitle}>{book.title}</h2>
        <div style={S.detailMetaRow}>
          {book.author && <span style={S.detailMetaItem}>✍ {book.author}</span>}
          {book.publisher && <span style={S.detailMetaItem}>📖 {book.publisher}</span>}
        </div>
        <div style={S.detailMetaRow}>
          {book.category && <span style={S.catBadgeLg}>{book.category}</span>}
          {book.isbn && <span style={S.detailMetaItem}>ISBN: {book.isbn}</span>}
        </div>
        {book.rating > 0 && (
          <div style={{ marginTop: 8 }}><StarRating value={book.rating} size={20} /></div>
        )}

        {book.memo && (
          <div style={S.section}>
            <h3 style={S.sectionTitle}>메모</h3>
            <p style={S.memoText}>{book.memo}</p>
          </div>
        )}

        <div style={S.section}>
          <div style={S.sectionHeader}>
            <h3 style={S.sectionTitle}>읽은 기록</h3>
            <button style={S.smallBtn} onClick={() => setShowAddReading(!showAddReading)}>
              {showAddReading ? "취소" : "+ 추가"}
            </button>
          </div>

          {showAddReading && (
            <div style={S.addReadingForm}>
              <div style={S.formField}>
                <label style={S.label}>읽은 날짜</label>
                <input type="date" style={S.input} value={newDate} onChange={e => setNewDate(e.target.value)} />
              </div>
              <div style={S.formField}>
                <label style={S.label}>감상</label>
                <textarea style={S.textarea} rows={3} placeholder="이번 독서의 감상을 적어주세요..."
                  value={newNote} onChange={e => setNewNote(e.target.value)} />
              </div>
              <button style={S.saveBtn} onClick={addReading}>기록 추가</button>
            </div>
          )}

          {(!book.readings || book.readings.length === 0) && !showAddReading && (
            <p style={S.emptyNote}>아직 읽은 기록이 없습니다</p>
          )}

          {(book.readings || []).map((r, i) => (
            <div key={r.id || i} style={S.readingCard}>
              <div style={S.readingHeader}>
                <span style={S.readingDate}>{Icons.calendar} {formatDate(r.date)}</span>
                <button style={{ ...S.iconBtn, padding: 4 }} onClick={() => removeReading(r.id)}>
                  {Icons.close}
                </button>
              </div>
              {r.note && <p style={S.readingNote}>{r.note}</p>}
            </div>
          ))}
        </div>
      </div>

      {showDeleteConfirm && (
        <div style={S.overlay} onClick={() => setShowDeleteConfirm(false)}>
          <div style={S.modal} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", fontSize: 17, color: "#3D2B1F" }}>책 삭제</h3>
            <p style={{ color: "#6B5744", fontSize: 14, margin: "0 0 20px" }}>
              "{book.title}"을(를) 삭제하시겠습니까?<br/>이 작업은 되돌릴 수 없습니다.
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <button style={S.cancelBtn} onClick={() => setShowDeleteConfirm(false)}>취소</button>
              <button style={{ ...S.saveBtn, background: "#B33" }}
                onClick={() => { setShowDeleteConfirm(false); onDelete(); }}>삭제</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Book Form ───
function BookForm({ book, onSave, onCancel }) {
  const [form, setForm] = useState({
    title: "", author: "", publisher: "", category: "기타",
    isbn: "", rating: 0, memo: "", readings: [],
    ...(book || {})
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = () => {
    if (!form.title.trim()) { alert("제목을 입력해주세요"); return; }
    onSave(form);
  };

  return (
    <div style={S.formView}>
      <div style={S.detailHeader}>
        <button style={S.backBtn} onClick={onCancel}>{Icons.back}</button>
        <h2 style={S.formTitle}>{book ? "책 수정" : "새 책 등록"}</h2>
        <button style={S.saveHeaderBtn} onClick={handleSave}>{Icons.check}<span>저장</span></button>
      </div>

      <div style={S.formBody}>
        <div style={S.formField}>
          <label style={S.label}>제목 *</label>
          <input style={S.input} placeholder="책 제목" value={form.title} onChange={e => set("title", e.target.value)} />
        </div>

        <div style={S.formRow}>
          <div style={{ ...S.formField, flex: 1 }}>
            <label style={S.label}>작가</label>
            <input style={S.input} placeholder="작가명" value={form.author} onChange={e => set("author", e.target.value)} />
          </div>
          <div style={{ ...S.formField, flex: 1 }}>
            <label style={S.label}>출판사</label>
            <input style={S.input} placeholder="출판사명" value={form.publisher} onChange={e => set("publisher", e.target.value)} />
          </div>
        </div>

        <div style={S.formRow}>
          <div style={{ ...S.formField, flex: 1 }}>
            <label style={S.label}>분류</label>
            <select style={S.input} value={form.category} onChange={e => set("category", e.target.value)}>
              {CATEGORIES.filter(c => c !== "전체").map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div style={{ ...S.formField, flex: 1 }}>
            <label style={S.label}>ISBN</label>
            <input style={S.input} placeholder="ISBN (선택)" value={form.isbn} onChange={e => set("isbn", e.target.value)} />
          </div>
        </div>

        <div style={S.formField}>
          <label style={S.label}>별점</label>
          <StarRating value={form.rating} onChange={v => set("rating", v)} />
        </div>

        <div style={S.formField}>
          <label style={S.label}>메모</label>
          <textarea style={S.textarea} rows={4} placeholder="이 책에 대한 전반적인 메모..." value={form.memo}
            onChange={e => set("memo", e.target.value)} />
        </div>

        <div style={S.formField}>
          <label style={S.label}>읽은 기록</label>
          {(form.readings || []).map((r, i) => (
            <div key={r.id || i} style={S.readingEditRow}>
              <input type="date" style={{ ...S.input, flex: 1 }} value={r.date}
                onChange={e => {
                  const readings = [...form.readings];
                  readings[i] = { ...readings[i], date: e.target.value };
                  set("readings", readings);
                }} />
              <input style={{ ...S.input, flex: 2 }} placeholder="감상" value={r.note || ""}
                onChange={e => {
                  const readings = [...form.readings];
                  readings[i] = { ...readings[i], note: e.target.value };
                  set("readings", readings);
                }} />
              <button style={{ ...S.iconBtn, flexShrink: 0 }}
                onClick={() => set("readings", form.readings.filter((_, j) => j !== i))}>{Icons.close}</button>
            </div>
          ))}
          <button style={S.smallBtn} onClick={() => set("readings", [...(form.readings||[]), { date: new Date().toISOString().split("T")[0], note: "", id: genId() }])}>
            + 읽은 날짜 추가
          </button>
        </div>

        <button style={S.saveBtn} onClick={handleSave}>
          {book ? "수정 완료" : "등록하기"}
        </button>
      </div>
    </div>
  );
}

// ─── Styles ───
const font = `'Pretendard', 'Noto Sans KR', -apple-system, BlinkMacSystemFont, sans-serif`;

const S = {
  app: {
    fontFamily: font, maxWidth: 480, margin: "0 auto", minHeight: "100vh",
    background: "#FAF6F0", color: "#3D2B1F", WebkitFontSmoothing: "antialiased",
    position: "relative", overflow: "hidden",
  },
  loadingWrap: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100vh", background: "#FAF6F0" },
  loadingBook: { color: "#C17817", animation: "pulse 1.5s ease infinite" },
  loadingText: { color: "#8B7355", fontSize: 15, marginTop: 12, fontFamily: font },
  toast: {
    position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", zIndex: 999,
    background: "#3D2B1F", color: "#FAF6F0", padding: "10px 24px", borderRadius: 24,
    fontSize: 14, fontFamily: font, boxShadow: "0 4px 20px rgba(0,0,0,0.2)",
    animation: "slideDown .3s ease"
  },
  header: { padding: "16px 16px 0", background: "linear-gradient(180deg, #F0E6D6 0%, #FAF6F0 100%)", position: "sticky", top: 0, zIndex: 10 },
  headerTop: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 },
  headerTitle: { margin: 0, fontSize: 26, fontWeight: 800, color: "#3D2B1F", letterSpacing: -0.5 },
  headerSub: { margin: "2px 0 0", fontSize: 12, color: "#8B7355" },
  addBtn: {
    display: "flex", alignItems: "center", gap: 5, background: "#C17817", color: "#fff",
    border: "none", borderRadius: 20, padding: "8px 16px", fontSize: 14, fontWeight: 600,
    cursor: "pointer", fontFamily: font
  },
  settingsBtn: {
    background: "none", border: "1.5px solid #DDD0C0", borderRadius: 20, width: 36, height: 36,
    fontSize: 18, color: "#6B5744", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
  },
  settingsMenu: {
    background: "#fff", borderRadius: 12, boxShadow: "0 4px 24px rgba(0,0,0,0.1)",
    padding: 4, marginBottom: 12, border: "1px solid #EDE6DA",
  },
  settingsItem: {
    display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "12px 16px",
    background: "none", border: "none", fontSize: 14, color: "#3D2B1F", cursor: "pointer",
    fontFamily: font, borderRadius: 8, textAlign: "left",
  },
  searchWrap: { position: "relative", marginBottom: 12 },
  searchIcon: { position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#8B7355" },
  searchInput: {
    width: "100%", boxSizing: "border-box", border: "1.5px solid #DDD0C0", borderRadius: 12,
    padding: "10px 36px 10px 38px", fontSize: 15, background: "#fff", fontFamily: font,
    outline: "none", color: "#3D2B1F",
  },
  clearBtn: { position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#8B7355", cursor: "pointer", padding: 4 },
  catScroll: { display: "flex", gap: 6, overflowX: "auto", paddingBottom: 10, scrollbarWidth: "none" },
  catChip: {
    flexShrink: 0, padding: "5px 14px", borderRadius: 16, border: "1.5px solid #DDD0C0",
    background: "#fff", color: "#6B5744", fontSize: 13, cursor: "pointer", fontFamily: font, fontWeight: 500,
  },
  catChipActive: { background: "#3D2B1F", color: "#FAF6F0", borderColor: "#3D2B1F" },
  sortRow: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0 10px" },
  resultCount: { fontSize: 13, color: "#8B7355" },
  sortBtn: {
    display: "flex", alignItems: "center", gap: 4, background: "none", border: "none",
    color: "#6B5744", fontSize: 13, cursor: "pointer", fontFamily: font
  },
  sortMenu: {
    position: "absolute", right: 0, top: "100%", background: "#fff", borderRadius: 12,
    boxShadow: "0 4px 24px rgba(0,0,0,0.12)", padding: 4, zIndex: 20, minWidth: 140
  },
  sortMenuItem: {
    display: "block", width: "100%", textAlign: "left", padding: "10px 16px", border: "none",
    background: "none", fontSize: 14, color: "#3D2B1F", cursor: "pointer", fontFamily: font, borderRadius: 8,
  },
  listView: { minHeight: "100vh" },
  bookList: { padding: "0 16px 80px" },
  bookCard: {
    display: "flex", width: "100%", textAlign: "left", background: "#fff", border: "1px solid #EDE6DA",
    borderRadius: 12, padding: 0, marginBottom: 8, cursor: "pointer", overflow: "hidden",
    fontFamily: font, transition: "transform .15s",
  },
  bookSpine: { width: 6, flexShrink: 0, borderRadius: "12px 0 0 12px" },
  bookInfo: { padding: "12px 14px", flex: 1, minWidth: 0 },
  bookTitle: { fontSize: 15, fontWeight: 700, color: "#3D2B1F", marginBottom: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  bookMeta: { fontSize: 13, color: "#8B7355", marginBottom: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  dot: { margin: "0 5px", opacity: 0.5 },
  bookFooter: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" },
  catBadge: { fontSize: 11, color: "#8B7355", background: "#F0E6D6", padding: "2px 8px", borderRadius: 8 },
  ratingBadge: { fontSize: 11, color: "#C17817" },
  readCount: { fontSize: 11, color: "#8B7355", display: "flex", alignItems: "center", gap: 3 },
  empty: { textAlign: "center", padding: "60px 20px" },
  detailView: { minHeight: "100vh", background: "#FAF6F0" },
  detailHeader: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "12px 16px", position: "sticky", top: 0, background: "#FAF6F0", zIndex: 10,
  },
  backBtn: { background: "none", border: "none", color: "#3D2B1F", cursor: "pointer", padding: 6 },
  detailActions: { display: "flex", gap: 8 },
  iconBtn: { background: "none", border: "none", color: "#6B5744", cursor: "pointer", padding: 6 },
  detailBookVisual: { display: "flex", justifyContent: "center", padding: "10px 20px 20px" },
  detailCover: {
    width: 130, height: 185, borderRadius: "4px 12px 12px 4px", display: "flex",
    flexDirection: "column", justifyContent: "center", alignItems: "center", padding: 16,
    boxShadow: "4px 4px 16px rgba(0,0,0,0.2), inset -2px 0 4px rgba(255,255,255,0.1)",
    boxSizing: "border-box",
  },
  coverTitle: { color: "#FAF6F0", fontSize: 14, fontWeight: 700, textAlign: "center", lineHeight: 1.3, marginBottom: 8, wordBreak: "keep-all" },
  coverAuthor: { color: "rgba(250,246,240,0.7)", fontSize: 11, textAlign: "center" },
  detailBody: { padding: "0 20px 40px" },
  detailTitle: { margin: "0 0 8px", fontSize: 22, fontWeight: 800, color: "#3D2B1F", lineHeight: 1.3 },
  detailMetaRow: { display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 4, alignItems: "center" },
  detailMetaItem: { fontSize: 14, color: "#6B5744" },
  catBadgeLg: { fontSize: 12, background: "#F0E6D6", color: "#6B5744", padding: "3px 12px", borderRadius: 10 },
  section: { marginTop: 28 },
  sectionHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  sectionTitle: { margin: 0, fontSize: 16, fontWeight: 700, color: "#3D2B1F" },
  memoText: { fontSize: 14, lineHeight: 1.7, color: "#4A3728", margin: 0, whiteSpace: "pre-wrap" },
  smallBtn: {
    background: "none", border: "1.5px solid #C17817", color: "#C17817", borderRadius: 16,
    padding: "5px 14px", fontSize: 13, cursor: "pointer", fontFamily: font, fontWeight: 600,
  },
  addReadingForm: { background: "#fff", borderRadius: 12, padding: 16, marginBottom: 12, border: "1px solid #EDE6DA" },
  emptyNote: { color: "#8B7355", fontSize: 14 },
  readingCard: { background: "#fff", borderRadius: 10, padding: "12px 14px", marginBottom: 8, border: "1px solid #EDE6DA" },
  readingHeader: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  readingDate: { fontSize: 13, color: "#C17817", fontWeight: 600, display: "flex", alignItems: "center", gap: 5 },
  readingNote: { fontSize: 14, color: "#4A3728", margin: "8px 0 0", lineHeight: 1.6, whiteSpace: "pre-wrap" },
  formView: { minHeight: "100vh", background: "#FAF6F0" },
  formTitle: { margin: 0, fontSize: 18, fontWeight: 700, color: "#3D2B1F" },
  saveHeaderBtn: {
    display: "flex", alignItems: "center", gap: 4, background: "#C17817", color: "#fff",
    border: "none", borderRadius: 18, padding: "7px 16px", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: font,
  },
  formBody: { padding: "8px 20px 40px" },
  formField: { marginBottom: 18 },
  formRow: { display: "flex", gap: 12 },
  label: { display: "block", fontSize: 13, fontWeight: 600, color: "#6B5744", marginBottom: 6 },
  input: {
    width: "100%", boxSizing: "border-box", border: "1.5px solid #DDD0C0", borderRadius: 10,
    padding: "10px 12px", fontSize: 15, background: "#fff", fontFamily: font, color: "#3D2B1F", outline: "none",
  },
  textarea: {
    width: "100%", boxSizing: "border-box", border: "1.5px solid #DDD0C0", borderRadius: 10,
    padding: "10px 12px", fontSize: 15, background: "#fff", fontFamily: font, color: "#3D2B1F",
    outline: "none", resize: "vertical", lineHeight: 1.6,
  },
  readingEditRow: { display: "flex", gap: 8, marginBottom: 8, alignItems: "center" },
  saveBtn: {
    width: "100%", padding: "14px", background: "#C17817", color: "#fff", border: "none",
    borderRadius: 12, fontSize: 16, fontWeight: 700, cursor: "pointer", fontFamily: font, marginTop: 8,
  },
  cancelBtn: {
    flex: 1, padding: "12px", background: "#EDE6DA", color: "#3D2B1F", border: "none",
    borderRadius: 12, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: font,
  },
  overlay: {
    position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex",
    alignItems: "center", justifyContent: "center", zIndex: 100, padding: 20,
  },
  modal: { background: "#FAF6F0", borderRadius: 16, padding: 24, maxWidth: 320, width: "100%" },
};
