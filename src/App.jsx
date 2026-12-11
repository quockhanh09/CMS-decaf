import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  FileText,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Scale,
  Settings,
  Star,
  Trash2,
} from 'lucide-react'
import {
  createLaw,
  createQuickLink,
  deleteLaw,
  deleteQuickLink,
  fetchLaws,
  fetchQuickLinks,
  fetchSiteSettings,
  resetQuickLinks,
  updateLaw,
  updateQuickLink,
  updateSiteSettings,
} from './api.js'
import './App.css'

const EMPTY_QUICK_LINK = { id: null, label: '', query: '', icon: 'file' }
const EMPTY_ARTICLE = () => ({ id: `art-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, no: '', title: '', content: '' })
const EMPTY_LAW = {
  id: null,
  name: '',
  shortName: '',
  abbr: '',
  status: '',
  promulgated: '',
  promulgatedNo: '',
  effective: '',
  lawNo: '',
  lawType: 'Luật',
  amendmentType: 'Ban hành',
  ministry: 'Quốc hội',
  ministryDetail: '',
  historyOptions: '',
  articles: [EMPTY_ARTICLE()],
}

function QuickLinkIcon({ icon }) {
  return icon === 'scale' ? <Scale size={22} /> : icon === 'star' ? <Star size={20} /> : <FileText size={22} />
}

function lawToFormState(law) {
  return {
    id: law.id,
    name: law.name,
    shortName: law.shortName,
    abbr: law.abbr,
    status: law.status,
    promulgated: law.promulgated,
    promulgatedNo: law.promulgatedNo,
    effective: law.effective,
    lawNo: law.lawNo,
    lawType: law.lawType,
    amendmentType: law.amendmentType,
    ministry: law.ministry,
    ministryDetail: law.ministryDetail,
    historyOptions: (law.historyOptions || []).join('\n'),
    articles: (law.articles || []).map((article) => ({ ...article })),
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('identity')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [toast, setToast] = useState('')

  const [siteSettings, setSiteSettings] = useState({ eyebrow: '', title: '' })
  const [quickLinks, setQuickLinks] = useState([])
  const [quickLinkDraft, setQuickLinkDraft] = useState(EMPTY_QUICK_LINK)

  const [laws, setLaws] = useState([])
  const [lawDraft, setLawDraft] = useState(EMPTY_LAW)
  const [savingLaw, setSavingLaw] = useState(false)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  const notify = (message) => setToast(message)

  const loadAll = async () => {
    setLoading(true)
    setLoadError('')
    try {
      const [settings, links, lawList] = await Promise.all([
        fetchSiteSettings(),
        fetchQuickLinks(),
        fetchLaws(),
      ])
      setSiteSettings(settings)
      setQuickLinks(links)
      setLaws(lawList)
    } catch (err) {
      setLoadError(
        err.message ||
          'Không kết nối được tới backend. Hãy chắc chắn BE-decaf/my-node-app đang chạy (npm start).',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const submitSiteSettings = async (event) => {
    event.preventDefault()
    try {
      const saved = await updateSiteSettings(siteSettings)
      setSiteSettings(saved)
      notify('Đã lưu nhận diện website.')
    } catch (err) {
      notify(err.message)
    }
  }

  const submitQuickLink = async (event) => {
    event.preventDefault()
    if (!quickLinkDraft.label.trim()) {
      notify('Vui lòng nhập tên mục nhanh.')
      return
    }
    try {
      if (quickLinkDraft.id) {
        const saved = await updateQuickLink(quickLinkDraft.id, {
          label: quickLinkDraft.label,
          query: quickLinkDraft.query,
          icon: quickLinkDraft.icon,
        })
        setQuickLinks((current) => current.map((item) => (item.id === saved.id ? saved : item)))
        notify('Đã cập nhật mục nhanh.')
      } else {
        const created = await createQuickLink({
          label: quickLinkDraft.label,
          query: quickLinkDraft.query,
          icon: quickLinkDraft.icon,
        })
        setQuickLinks((current) => [...current, created])
        notify('Đã thêm mục nhanh.')
      }
      setQuickLinkDraft(EMPTY_QUICK_LINK)
    } catch (err) {
      notify(err.message)
    }
  }

  const removeQuickLink = async (id) => {
    try {
      await deleteQuickLink(id)
      setQuickLinks((current) => current.filter((item) => item.id !== id))
      if (quickLinkDraft.id === id) setQuickLinkDraft(EMPTY_QUICK_LINK)
      notify('Đã xóa mục nhanh.')
    } catch (err) {
      notify(err.message)
    }
  }

  const resetQuickLinksToDefault = async () => {
    try {
      const reset = await resetQuickLinks()
      setQuickLinks(reset)
      notify('Đã khôi phục danh mục mặc định.')
    } catch (err) {
      notify(err.message)
    }
  }

  const selectLawForEdit = (law) => {
    setLawDraft(lawToFormState(law))
    setActiveTab('laws')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const updateArticleField = (index, field, value) => {
    setLawDraft((current) => ({
      ...current,
      articles: current.articles.map((article, idx) =>
        idx === index ? { ...article, [field]: value } : article,
      ),
    }))
  }

  const addArticleRow = () => {
    setLawDraft((current) => ({ ...current, articles: [...current.articles, EMPTY_ARTICLE()] }))
  }

  const removeArticleRow = (index) => {
    setLawDraft((current) => ({
      ...current,
      articles: current.articles.filter((_, idx) => idx !== index),
    }))
  }

  const submitLaw = async (event) => {
    event.preventDefault()
    if (!lawDraft.name.trim()) {
      notify('Vui lòng nhập tên văn bản.')
      return
    }
    const payload = {
      ...lawDraft,
      historyOptions: lawDraft.historyOptions
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      articles: lawDraft.articles.filter((article) => article.no.trim() || article.content.trim()),
    }
    setSavingLaw(true)
    try {
      if (lawDraft.id) {
        const saved = await updateLaw(lawDraft.id, payload)
        setLaws((current) => current.map((item) => (item.id === saved.id ? saved : item)))
        notify('Đã lưu thay đổi văn bản.')
      } else {
        const created = await createLaw(payload)
        setLaws((current) => [...current, created])
        notify('Đã thêm văn bản mới.')
      }
      setLawDraft(EMPTY_LAW)
    } catch (err) {
      notify(err.message)
    } finally {
      setSavingLaw(false)
    }
  }

  const removeLaw = async (id) => {
    try {
      await deleteLaw(id)
      setLaws((current) => current.filter((item) => item.id !== id))
      if (lawDraft.id === id) setLawDraft(EMPTY_LAW)
      notify('Đã xóa văn bản.')
    } catch (err) {
      notify(err.message)
    }
  }

  return (
    <div className="cms-shell">
      <header className="cms-topbar">
        <div className="cms-topbar-inner">
          <div className="cms-brand">
            <span className="cms-brand-mark" aria-hidden="true" />
            <div>
              <span className="cms-brand-eyebrow">CMS quản trị nội dung</span>
              <h1>{siteSettings.title || 'Pháp luật Việt Nam'}</h1>
            </div>
          </div>
          <nav className="cms-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'identity'}
              className={`cms-tab ${activeTab === 'identity' ? 'active' : ''}`}
              onClick={() => setActiveTab('identity')}
            >
              <Settings size={15} /> Nhận diện
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'quick-links'}
              className={`cms-tab ${activeTab === 'quick-links' ? 'active' : ''}`}
              onClick={() => setActiveTab('quick-links')}
            >
              <Star size={15} /> Mục nhanh
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'laws'}
              className={`cms-tab ${activeTab === 'laws' ? 'active' : ''}`}
              onClick={() => setActiveTab('laws')}
            >
              <Scale size={15} /> Văn bản pháp luật
            </button>
          </nav>
        </div>
      </header>

      <main className="cms-main">
        {loading && (
          <div className="cms-state-banner">
            <Loader2 size={16} className="spin" /> Đang tải dữ liệu từ backend...
          </div>
        )}

        {!loading && loadError && (
          <div className="cms-state-banner error">
            <AlertTriangle size={16} /> {loadError}
            <button type="button" className="cms-action-btn" onClick={loadAll}>
              Thử lại
            </button>
          </div>
        )}

        {!loading && !loadError && (
          <>
            {activeTab === 'identity' && (
              <section className="cms-card">
                <div className="cms-card-head">
                  <div>
                    <h2>Nhận diện website</h2>
                    <p>Dòng giới thiệu và tên hiển thị cạnh logo trên trang công khai.</p>
                  </div>
                </div>
                <form className="cms-form-grid" onSubmit={submitSiteSettings}>
                  <label className="cms-field">
                    <span>Dòng giới thiệu</span>
                    <input
                      type="text"
                      value={siteSettings.eyebrow}
                      onChange={(event) =>
                        setSiteSettings((current) => ({ ...current, eyebrow: event.target.value }))
                      }
                      maxLength={48}
                    />
                  </label>
                  <label className="cms-field">
                    <span>Tên website</span>
                    <input
                      type="text"
                      value={siteSettings.title}
                      onChange={(event) =>
                        setSiteSettings((current) => ({ ...current, title: event.target.value }))
                      }
                      maxLength={40}
                    />
                  </label>
                  <div className="cms-form-actions">
                    <button type="submit" className="cms-btn-primary">
                      <Save size={14} /> Lưu thay đổi
                    </button>
                  </div>
                </form>
              </section>
            )}

            {activeTab === 'quick-links' && (
              <>
                <section className="cms-card">
                  <div className="cms-card-head">
                    <div>
                      <h2>{quickLinkDraft.id ? 'Cập nhật mục nhanh' : 'Thêm mục nhanh'}</h2>
                      <p>Các mục này hiển thị trên trang chủ công khai, bên dưới ô tìm kiếm.</p>
                    </div>
                  </div>
                  <form className="cms-form-grid" onSubmit={submitQuickLink}>
                    <label className="cms-field">
                      <span>Tên hiển thị</span>
                      <input
                        type="text"
                        value={quickLinkDraft.label}
                        onChange={(event) =>
                          setQuickLinkDraft((current) => ({ ...current, label: event.target.value }))
                        }
                        placeholder="Ví dụ: Luật lao động"
                        required
                        maxLength={36}
                      />
                    </label>
                    <label className="cms-field">
                      <span>Từ khóa tìm kiếm</span>
                      <input
                        type="text"
                        value={quickLinkDraft.query}
                        onChange={(event) =>
                          setQuickLinkDraft((current) => ({ ...current, query: event.target.value }))
                        }
                        placeholder="Ví dụ: Lao động"
                        maxLength={80}
                      />
                    </label>
                    <label className="cms-field">
                      <span>Biểu tượng</span>
                      <select
                        value={quickLinkDraft.icon}
                        onChange={(event) =>
                          setQuickLinkDraft((current) => ({ ...current, icon: event.target.value }))
                        }
                      >
                        <option value="scale">Cán cân công lý</option>
                        <option value="file">Văn bản</option>
                        <option value="star">Nổi bật</option>
                      </select>
                    </label>
                    <div className="cms-form-actions">
                      {quickLinkDraft.id && (
                        <button
                          type="button"
                          className="cms-btn-ghost"
                          onClick={() => setQuickLinkDraft(EMPTY_QUICK_LINK)}
                        >
                          Hủy sửa
                        </button>
                      )}
                      <button type="submit" className="cms-btn-primary">
                        {quickLinkDraft.id ? 'Lưu thay đổi' : <><Plus size={14} /> Thêm mục</>}
                      </button>
                    </div>
                  </form>
                </section>

                <section className="cms-card">
                  <div className="cms-card-head">
                    <div>
                      <h2>Danh sách mục nhanh</h2>
                      <p>{quickLinks.length} mục đang hiển thị trên trang chủ.</p>
                    </div>
                    <button type="button" className="cms-action-btn" onClick={resetQuickLinksToDefault}>
                      <RotateCcw size={14} /> Khôi phục mặc định
                    </button>
                  </div>
                  <div className="cms-items">
                    {quickLinks.map((item, index) => (
                      <div className="cms-item" key={item.id}>
                        <span className="cms-item-order">{index + 1}</span>
                        <span className="cms-item-icon">
                          <QuickLinkIcon icon={item.icon} />
                        </span>
                        <div className="cms-item-copy">
                          <strong>{item.label}</strong>
                          <span>Từ khóa: {item.query || 'Tất cả văn bản'}</span>
                        </div>
                        <div className="cms-item-actions">
                          <button
                            type="button"
                            className="cms-action-btn"
                            onClick={() => setQuickLinkDraft(item)}
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="cms-action-btn danger"
                            onClick={() => removeQuickLink(item.id)}
                          >
                            <Trash2 size={14} /> Xóa
                          </button>
                        </div>
                      </div>
                    ))}
                    {quickLinks.length === 0 && (
                      <div className="cms-empty">Chưa có mục nào. Hãy thêm mục nhanh đầu tiên.</div>
                    )}
                  </div>
                </section>
              </>
            )}

            {activeTab === 'laws' && (
              <>
                <section className="cms-card">
                  <div className="cms-card-head">
                    <div>
                      <h2>{lawDraft.id ? `Chỉnh sửa: ${lawDraft.name}` : 'Thêm văn bản mới'}</h2>
                      <p>Nhập đầy đủ thông tin văn bản và các điều khoản bên dưới.</p>
                    </div>
                  </div>
                  <form className="cms-law-form" onSubmit={submitLaw}>
                    <div className="cms-form-grid">
                      <label className="cms-field wide">
                        <span>Tên văn bản *</span>
                        <input
                          type="text"
                          value={lawDraft.name}
                          onChange={(event) =>
                            setLawDraft((current) => ({ ...current, name: event.target.value }))
                          }
                          placeholder="Ví dụ: Luật Bảo vệ môi trường 2020"
                          required
                        />
                      </label>
                      <label className="cms-field">
                        <span>Tên viết gọn</span>
                        <input
                          type="text"
                          value={lawDraft.shortName}
                          onChange={(event) =>
                            setLawDraft((current) => ({ ...current, shortName: event.target.value }))
                          }
                        />
                      </label>
                      <label className="cms-field">
                        <span>Viết tắt</span>
                        <input
                          type="text"
                          value={lawDraft.abbr}
                          onChange={(event) =>
                            setLawDraft((current) => ({ ...current, abbr: event.target.value }))
                          }
                        />
                      </label>
                      <label className="cms-field">
                        <span>Loại văn bản</span>
                        <select
                          value={lawDraft.lawType}
                          onChange={(event) =>
                            setLawDraft((current) => ({ ...current, lawType: event.target.value }))
                          }
                        >
                          <option value="Luật">Luật</option>
                          <option value="Bộ luật">Bộ luật</option>
                          <option value="Nghị định">Nghị định</option>
                          <option value="Thông tư">Thông tư</option>
                          <option value="Nghị quyết">Nghị quyết</option>
                        </select>
                      </label>
                      <label className="cms-field">
                        <span>Trạng thái sửa đổi</span>
                        <select
                          value={lawDraft.amendmentType}
                          onChange={(event) =>
                            setLawDraft((current) => ({ ...current, amendmentType: event.target.value }))
                          }
                        >
                          <option value="Ban hành">Ban hành</option>
                          <option value="Sửa đổi một phần">Sửa đổi một phần</option>
                          <option value="Sửa đổi toàn diện">Sửa đổi toàn diện</option>
                        </select>
                      </label>
                      <label className="cms-field">
                        <span>Cơ quan ban hành</span>
                        <input
                          type="text"
                          value={lawDraft.ministry}
                          onChange={(event) =>
                            setLawDraft((current) => ({ ...current, ministry: event.target.value }))
                          }
                          placeholder="Ví dụ: Quốc hội, Chính phủ"
                        />
                      </label>
                      <label className="cms-field">
                        <span>Chi tiết cơ quan</span>
                        <input
                          type="text"
                          value={lawDraft.ministryDetail}
                          onChange={(event) =>
                            setLawDraft((current) => ({ ...current, ministryDetail: event.target.value }))
                          }
                        />
                      </label>
                      <label className="cms-field">
                        <span>Ngày ban hành</span>
                        <input
                          type="text"
                          value={lawDraft.promulgated}
                          onChange={(event) =>
                            setLawDraft((current) => ({ ...current, promulgated: event.target.value }))
                          }
                          placeholder="dd/mm/yyyy"
                        />
                      </label>
                      <label className="cms-field">
                        <span>Số hiệu</span>
                        <input
                          type="text"
                          value={lawDraft.promulgatedNo}
                          onChange={(event) =>
                            setLawDraft((current) => ({ ...current, promulgatedNo: event.target.value }))
                          }
                          placeholder="Ví dụ: Số 72/2020/QH14"
                        />
                      </label>
                      <label className="cms-field">
                        <span>Ngày hiệu lực</span>
                        <input
                          type="text"
                          value={lawDraft.effective}
                          onChange={(event) =>
                            setLawDraft((current) => ({ ...current, effective: event.target.value }))
                          }
                          placeholder="dd/mm/yyyy"
                        />
                      </label>
                      <label className="cms-field">
                        <span>Số hiệu (hiển thị)</span>
                        <input
                          type="text"
                          value={lawDraft.lawNo}
                          onChange={(event) =>
                            setLawDraft((current) => ({ ...current, lawNo: event.target.value }))
                          }
                        />
                      </label>
                      <label className="cms-field wide">
                        <span>Trạng thái hiển thị</span>
                        <input
                          type="text"
                          value={lawDraft.status}
                          onChange={(event) =>
                            setLawDraft((current) => ({ ...current, status: event.target.value }))
                          }
                          placeholder="[Có hiệu lực dd/mm/yyyy] [Số ...]"
                        />
                      </label>
                      <label className="cms-field wide">
                        <span>Lịch sử ban hành (mỗi dòng một mục)</span>
                        <textarea
                          rows={2}
                          value={lawDraft.historyOptions}
                          onChange={(event) =>
                            setLawDraft((current) => ({ ...current, historyOptions: event.target.value }))
                          }
                        />
                      </label>
                    </div>

                    <div className="cms-articles-head">
                      <h3>Các điều khoản</h3>
                      <button type="button" className="cms-action-btn" onClick={addArticleRow}>
                        <Plus size={14} /> Thêm điều
                      </button>
                    </div>
                    <div className="cms-articles-list">
                      {lawDraft.articles.map((article, index) => (
                        <div className="cms-article-row" key={article.id}>
                          <input
                            type="text"
                            className="cms-article-no"
                            value={article.no}
                            onChange={(event) => updateArticleField(index, 'no', event.target.value)}
                            placeholder={`Điều ${index + 1}`}
                          />
                          <input
                            type="text"
                            className="cms-article-title"
                            value={article.title}
                            onChange={(event) => updateArticleField(index, 'title', event.target.value)}
                            placeholder="Tiêu đề điều"
                          />
                          <textarea
                            className="cms-article-content"
                            rows={2}
                            value={article.content}
                            onChange={(event) => updateArticleField(index, 'content', event.target.value)}
                            placeholder="Nội dung điều khoản"
                          />
                          <button
                            type="button"
                            className="cms-action-btn danger"
                            onClick={() => removeArticleRow(index)}
                            disabled={lawDraft.articles.length <= 1}
                            title="Xóa điều này"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="cms-form-actions">
                      {lawDraft.id && (
                        <button type="button" className="cms-btn-ghost" onClick={() => setLawDraft(EMPTY_LAW)}>
                          Hủy sửa
                        </button>
                      )}
                      <button type="submit" className="cms-btn-primary" disabled={savingLaw}>
                        {savingLaw ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
                        {lawDraft.id ? 'Lưu thay đổi' : 'Thêm văn bản'}
                      </button>
                    </div>
                  </form>
                </section>

                <section className="cms-card">
                  <div className="cms-card-head">
                    <div>
                      <h2>Danh sách văn bản</h2>
                      <p>{laws.length} văn bản đang có trên hệ thống.</p>
                    </div>
                  </div>
                  <div className="cms-law-table-wrap">
                    <table className="cms-law-table">
                      <thead>
                        <tr>
                          <th>STT</th>
                          <th>Tên văn bản</th>
                          <th>Loại</th>
                          <th>Cơ quan</th>
                          <th>Hiệu lực</th>
                          <th>Điều khoản</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {laws.map((law) => (
                          <tr key={law.id}>
                            <td>{law.no}</td>
                            <td>{law.name}</td>
                            <td>{law.lawType}</td>
                            <td>{law.ministry}</td>
                            <td>{law.effective}</td>
                            <td>{law.articles?.length || 0}</td>
                            <td className="cms-law-table-actions">
                              <button
                                type="button"
                                className="cms-action-btn"
                                onClick={() => selectLawForEdit(law)}
                              >
                                Sửa
                              </button>
                              <button
                                type="button"
                                className="cms-action-btn danger"
                                onClick={() => removeLaw(law.id)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {laws.length === 0 && (
                          <tr>
                            <td colSpan={7} className="cms-empty">
                              Chưa có văn bản nào.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}
          </>
        )}
      </main>

      {toast && <div className="cms-toast">{toast}</div>}
    </div>
  )
}
