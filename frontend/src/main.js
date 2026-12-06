import { api, ApiError } from './api.js'

const TOTAL_FLOORS = 30
const appRoot = document.querySelector('#app')

const state = {
  role: null,
  username: '',
  page: 'overview',
  loading: false,
  pageError: '',
  toast: null,
  mobileNavOpen: false,
  dashboard: { users: [], apartments: [], loaded: false, partialErrors: 0 },
  floors: new Map(),
  selectedFloor: 1,
  selectedApartmentId: null,
  apartmentFees: [],
  apartmentFeesError: '',
  residentApartment: null,
  residentApartmentError: '',
  residentApartmentLoading: false,
  feesLoading: false,
  roles: [],
  users: [],
  userFilters: { username: '', displayName: '', role: '' },
  usersLoading: false,
  selectedApartmentIds: new Set(),
  feeFormScope: 'all',
  feeFormFloor: 1,
  formBusy: false,
  actionBusy: '',
  showCreateUser: false,
  userFormError: '',
  feeFormError: '',
  feeFormDraft: {
    name: '',
    amount: '',
    dueOn: localDateInput(new Date(Date.now() + 7 * 86400000)),
    optional: false,
  },
}

const ROLE_INFO = {
  admin: { label: 'Quản trị viên', short: 'Quản trị', initials: 'AD' },
  accountant: { label: 'Kế toán', short: 'Kế toán', initials: 'KT' },
  resident: { label: 'Cư dân', short: 'Cư dân', initials: 'CU' },
}

const NAVIGATION = {
  admin: [
    { id: 'overview', label: 'Tổng quan', icon: 'grid' },
    { id: 'fees', label: 'Quản lý khoản thu', icon: 'receipt' },
    { id: 'apartments', label: 'Căn hộ', icon: 'building' },
    { id: 'users', label: 'Tài khoản', icon: 'users' },
  ],
  accountant: [
    { id: 'overview', label: 'Tổng quan', icon: 'grid' },
    { id: 'ledger', label: 'Sổ khoản thu', icon: 'receipt' },
    { id: 'apartments', label: 'Căn hộ', icon: 'building' },
  ],
  resident: [
    { id: 'overview', label: 'Tổng quan', icon: 'grid' },
    { id: 'my-apartment', label: 'Căn hộ của tôi', icon: 'building' },
  ],
}

const TITLES = {
  overview: ['TỔNG QUAN HỆ THỐNG', 'Tổng quan', 'Theo dõi nhanh tình hình quản lý chung cư.'],
  fees: [
    'TÀI CHÍNH',
    'Quản lý khoản thu',
    'Tạo khoản thu mới và quản lý các loại khoản thu của tòa nhà.',
  ],
  apartments: [
    'DANH SÁCH CĂN HỘ',
    'Căn hộ',
    'Tra cứu căn hộ và thông tin khoản thu theo từng căn.',
  ],
  ledger: ['TÀI CHÍNH', 'Sổ khoản thu', 'Theo dõi trạng thái các khoản thu theo căn hộ.'],
  users: [
    'QUẢN TRỊ HỆ THỐNG',
    'Tài khoản',
    'Quản lý tài khoản và vai trò được cấp quyền truy cập.',
  ],
  'my-apartment': [
    'THÔNG TIN CƯ DÂN',
    'Căn hộ của tôi',
    'Thông tin căn hộ gắn với tài khoản đang đăng nhập.',
  ],
}

const ICONS = {
  moon: '<path d="M20.3 14.2A8.4 8.4 0 0 1 9.8 3.7 8.5 8.5 0 1 0 20.3 14.2Z"/><path d="M16 3v4M14 5h4"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  receipt:
    '<path d="M7 3.5h10a2 2 0 0 1 2 2v15l-3-1.8-3 1.8-3-1.8-3 1.8v-15a2 2 0 0 1 2-2Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  building:
    '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2M10 21v-3h4v3"/>',
  users:
    '<path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20"/><circle cx="10" cy="8" r="3.5"/><path d="M20 20v-1.5a3.5 3.5 0 0 0-2.6-3.38M16.4 4.7a3.5 3.5 0 0 1 0 6.6"/>',
  chart: '<path d="M4 19.5h16M6.5 16V10M12 16V5M17.5 16v-8"/>',
  logout:
    '<path d="M10 17l5-5-5-5M15 12H3.5"/><path d="M12 4h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  down: '<path d="m7 10 5 5 5-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.2 4.2"/>',
  refresh:
    '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.7-2L20 12M4 12l2.7 5a7 7 0 0 0 11.7-2"/>',
  check: '<path d="m5 12 4.2 4.2L19 6.5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  calendar:
    '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M7.5 3v4M16.5 3v4M3.5 10h17"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  shield: '<path d="M12 3 19 6v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 8h18M16 14h2"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1V10Z"/>',
  dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  alert: '<path d="M12 3 2.8 19h18.4L12 3Z"/><path d="M12 9v4M12 16h.01"/>',
}

function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.info}</svg>`
}

function esc(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  )
}

function money(value) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))
}

function dateLabel(unixSeconds) {
  if (!unixSeconds) return '—'
  const date = new Date(Number(unixSeconds) * 1000)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

function localDateInput(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

function currentRoleInfo() {
  return ROLE_INFO[state.role] || { label: 'Tài khoản', short: 'Tài khoản', initials: 'BM' }
}

function showToast(message, kind = 'success') {
  state.toast = { message, kind }
  render()
  window.clearTimeout(showToast.timer)
  showToast.timer = window.setTimeout(() => {
    state.toast = null
    render()
  }, 3800)
}

function setPage(page) {
  state.page = page
  state.pageError = ''
  state.mobileNavOpen = false
  render()
  if (page === 'overview') loadDashboard()
  if (page === 'fees') loadFeeManagement()
  if (page === 'apartments' || page === 'ledger') loadSelectedFloor()
  if (page === 'users') loadUsers()
  if (page === 'my-apartment') loadResidentApartment()
}

async function loadSession() {
  try {
    const session = await api.role()
    const role = String(session?.role || '').toLowerCase()
    if (!['admin', 'accountant', 'resident'].includes(role)) {
      await api.logout().catch(() => {})
      renderLogin('Tài khoản này chưa được hỗ trợ trên giao diện quản trị Bluemoon.')
      return
    }
    state.role = role
    state.username = String(session?.username || '')
    state.page = 'overview'
    render()
    loadDashboard()
  } catch {
    state.role = null
    renderLogin()
  }
}

function renderLogin(errorMessage = '') {
  state.role = null
  appRoot.innerHTML = `
    <main class="login-screen">
      <section class="login-card" aria-labelledby="login-heading">
        <div class="login-brand">
          <div class="brand-mark">${icon('moon', 28)}</div>
          <div><strong>bluemoon</strong><span>RESIDENT & MANAGEMENT PORTAL</span></div>
        </div>
        <div class="login-intro">
          <span class="eyebrow">CỔNG QUẢN TRỊ CHUNG CƯ</span>
          <h1 id="login-heading">Chào mừng trở lại</h1>
          <p>Đăng nhập bằng tài khoản được cấp để tiếp tục công việc.</p>
        </div>
        ${errorMessage ? `<div class="alert alert-error" role="alert">${icon('alert', 18)}<span>${esc(errorMessage)}</span></div>` : ''}
        <form id="login-form" class="form-stack">
          <label class="field"><span>Tên đăng nhập</span><input name="username" type="text" autocomplete="username" placeholder="Nhập tên đăng nhập" required autofocus></label>
          <label class="field"><span>Mật khẩu</span><input name="password" type="password" autocomplete="current-password" placeholder="Nhập mật khẩu" required></label>
          <button class="button button-primary button-large button-block" type="submit">Đăng nhập ${icon('chevron', 18)}</button>
        </form>
        <p class="login-footnote">Phiên làm việc được bảo vệ bằng xác thực tài khoản.</p>
      </section>
      <div class="login-decoration" aria-hidden="true"><div class="decoration-orb orb-one"></div><div class="decoration-orb orb-two"></div><div class="decoration-grid"></div></div>
    </main>`
  document.querySelector('#login-form')?.addEventListener('submit', handleLogin)
}

async function handleLogin(event) {
  event.preventDefault()
  const form = event.currentTarget
  const submit = form.querySelector('button[type="submit"]')
  const username = new FormData(form).get('username')?.toString().trim() || ''
  const password = new FormData(form).get('password')?.toString() || ''
  if (!username || !password) return
  submit.disabled = true
  submit.innerHTML = '<span class="spinner spinner-light"></span> Đang xác thực…'
  try {
    await api.login(username, password)
    const session = await api.role()
    const role = String(session?.role || '').toLowerCase()
    if (!['admin', 'accountant', 'resident'].includes(role)) {
      await api.logout().catch(() => {})
      renderLogin(
        'Tài khoản này chưa có giao diện quản trị. Vui lòng sử dụng tài khoản Admin, Kế toán hoặc Cư dân.',
      )
      return
    }
    state.username = username
    state.role = role
    state.page = 'overview'
    state.floors.clear()
    render()
    loadDashboard()
  } catch (error) {
    renderLogin(
      error instanceof ApiError && error.status === 403
        ? 'Tên đăng nhập hoặc mật khẩu không đúng.'
        : error.message,
    )
  }
}

function renderShell() {
  const roleInfo = currentRoleInfo()
  const navItems = NAVIGATION[state.role] || []
  const [eyebrow, title, subtitle] = TITLES[state.page] || TITLES.overview
  const pageContent = renderCurrentPage()
  const today = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  appRoot.innerHTML = `
    <div class="app-shell ${state.mobileNavOpen ? 'nav-open' : ''}">
      <div class="mobile-scrim" data-action="close-nav"></div>
      <aside class="sidebar" aria-label="Điều hướng chính">
        <a class="brand" href="#overview" data-page="overview" aria-label="Bluemoon - Tổng quan">
          <span class="brand-mark">${icon('moon', 27)}</span>
          <span class="brand-copy"><strong>bluemoon</strong><small>RESIDENT PORTAL</small></span>
        </a>
        <div class="building-switcher">
          <span class="building-icon">${icon('building', 20)}</span>
          <span><strong>Chung cư Bluemoon</strong><small>Cổng quản trị tòa nhà</small></span>
          <span class="building-chevron">${icon('chevron', 16)}</span>
        </div>
        <nav class="side-nav">
          <span class="nav-caption">KHÔNG GIAN LÀM VIỆC</span>
          ${navItems.map((item) => `<button class="nav-item ${state.page === item.id ? 'active' : ''}" type="button" data-page="${item.id}" ${state.page === item.id ? 'aria-current="page"' : ''}><span class="nav-icon">${icon(item.icon, 19)}</span><span>${esc(item.label)}</span>${state.page === item.id ? '<span class="nav-active-dot"></span>' : ''}</button>`).join('')}
        </nav>
        <div class="sidebar-bottom">
          <div class="support-card"><span class="support-icon">${icon('shield', 19)}</span><strong>Không gian an toàn</strong><p>Thao tác quản trị được kiểm soát theo vai trò tài khoản.</p></div>
          <div class="sidebar-version"><span class="status-dot"></span><span>Hệ thống đang hoạt động</span><small>v1.0</small></div>
        </div>
      </aside>
      <div class="main-column">
        <header class="topbar">
          <button class="icon-button mobile-menu-button" type="button" data-action="toggle-nav" aria-label="Mở điều hướng">${icon('grid', 20)}</button>
          <div class="breadcrumbs"><span>BLUEMOON</span>${icon('chevron', 14)}<strong>${esc(title)}</strong></div>
          <div class="topbar-right">
            <div class="date-display">${icon('calendar', 17)}<span>${esc(today)}</span></div>
            <div class="topbar-divider"></div>
            <div class="user-chip"><span class="avatar">${esc(roleInfo.initials)}</span><span class="user-chip-copy"><strong>${esc(state.username || roleInfo.label)}</strong><small>${esc(roleInfo.label)}</small></span></div>
            <button class="icon-button logout-button" type="button" data-action="logout" aria-label="Đăng xuất" title="Đăng xuất">${icon('logout', 19)}</button>
          </div>
        </header>
        <main class="page-main" id="main-content">
          <div class="page-heading"><div><span class="eyebrow">${esc(eyebrow)}</span><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div><div class="page-heading-actions">${state.page === 'overview' ? `<span class="system-badge"><span class="status-dot"></span> Đang hoạt động</span>` : ''}</div></div>
          ${state.pageError ? `<div class="alert alert-error page-alert">${icon('alert', 18)}<span>${esc(state.pageError)}</span><button class="text-button" data-action="retry-page">Thử lại</button></div>` : ''}
          ${pageContent}
        </main>
        <footer class="app-footer"><span>Bluemoon · Hệ thống quản lý chung cư</span><span>© ${new Date().getFullYear()} Bluemoon</span></footer>
      </div>
      ${state.toast ? `<div class="toast toast-${state.toast.kind}" role="status">${icon(state.toast.kind === 'error' ? 'alert' : 'check', 18)}<span>${esc(state.toast.message)}</span><button type="button" data-action="dismiss-toast" aria-label="Đóng">${icon('close', 16)}</button></div>` : ''}
    </div>`
}

function renderCurrentPage() {
  if (state.page === 'overview') return renderOverview()
  if (state.page === 'fees') return renderFeesPage()
  if (state.page === 'apartments') return renderApartmentsPage(false)
  if (state.page === 'ledger') return renderApartmentsPage(true)
  if (state.page === 'users') return renderUsersPage()
  if (state.page === 'my-apartment') return renderMyApartmentPage()
  return renderOverview()
}

function renderOverview() {
  if (state.loading && !state.dashboard.loaded)
    return loadingBlock('Đang tổng hợp dữ liệu hệ thống…')
  if (state.role === 'resident') {
    const apartment = state.residentApartment
    return `
      <section class="welcome-strip"><div class="welcome-icon">${icon('home', 24)}</div><div><strong>Chào mừng đến với Bluemoon</strong><p>Tra cứu thông tin căn hộ được liên kết với tài khoản cư dân của bạn.</p></div><span class="welcome-role">${esc(currentRoleInfo().label)}</span></section>
      <section class="panel dashboard-panel"><div class="panel-heading"><div><h2>Thông tin căn hộ</h2><p>Thông tin được lấy từ hồ sơ cư dân trong hệ thống.</p></div><button class="button button-secondary button-small" data-page="my-apartment">Xem chi tiết ${icon('chevron', 15)}</button></div>
        ${state.residentApartmentLoading ? loadingBlock('Đang tải thông tin căn hộ…') : state.residentApartmentError ? `<div class="alert alert-error">${icon('alert', 17)}<span>${esc(state.residentApartmentError)}</span></div>` : apartment ? `<div class="metric-grid"><article class="metric-card"><div class="metric-card-top"><span>Mã căn hộ</span><span class="metric-icon metric-blue">${icon('building', 20)}</span></div><strong class="metric-value">${esc(apartment.id)}</strong><p>Căn hộ được liên kết với tài khoản</p></article><article class="metric-card"><div class="metric-card-top"><span>Diện tích</span><span class="metric-icon metric-green">${icon('home', 20)}</span></div><strong class="metric-value">${Number(apartment.area || 0).toLocaleString('vi-VN')} m²</strong><p>${esc(apartment.type || apartment['type-name'] || 'Căn hộ')}</p></article></div>` : '<div class="empty-state"><strong>Chưa có thông tin căn hộ</strong><p>Tài khoản hiện chưa được liên kết với hồ sơ cư dân.</p></div>'}
      </section>`
  }
  const apartments = state.dashboard.apartments
  const users = state.dashboard.users
  const accountCount = users.length
  const roleCounts = users.reduce((counts, item) => {
    const role = String(item.role || '').toLowerCase()
    counts[role] = (counts[role] || 0) + 1
    return counts
  }, {})
  const floorCount = new Set(apartments.map((item) => Math.floor(Number(item.id) / 100))).size
  const pending = state.dashboard.partialErrors
  return `
    <section class="welcome-strip"><div class="welcome-icon">${icon('home', 24)}</div><div><strong>Không gian quản trị Bluemoon</strong><p>Dữ liệu được tải trực tiếp từ máy chủ. Các chức năng hiển thị theo quyền tài khoản hiện tại.</p></div><span class="welcome-role">${esc(currentRoleInfo().label)}</span></section>
    <section class="metric-grid" aria-label="Chỉ số hệ thống">
      ${metricCard('Tổng số căn hộ', apartments.length, 'Căn hộ đã được khai báo', 'building', 'blue')}
      ${state.role === 'admin' ? metricCard('Tài khoản hệ thống', accountCount, `${roleCounts.admin || 0} quản trị · ${roleCounts.accountant || 0} kế toán · ${roleCounts.resident || 0} cư dân`, 'users', 'violet') : metricCard('Khoản thu tra cứu', '—', 'Xem dữ liệu theo từng căn hộ', 'receipt', 'green')}
      ${metricCard('Tầng có dữ liệu', floorCount, `Trên ${TOTAL_FLOORS} tầng được cấu hình`, 'chart', 'amber')}
    </section>
    <div class="dashboard-grid">
      <section class="panel dashboard-panel"><div class="panel-heading"><div><h2>Truy cập nhanh</h2><p>Các chức năng thường dùng theo vai trò của bạn</p></div></div><div class="quick-actions">${quickAction('building', 'Tra cứu căn hộ', 'Xem danh sách và thông tin căn hộ', 'apartments')}${state.role === 'admin' ? quickAction('receipt', 'Quản lý khoản thu', 'Tạo hoặc xóa loại khoản thu', 'fees') : quickAction('chart', state.role === 'accountant' ? 'Cập nhật sổ khoản thu' : 'Xem báo cáo khoản thu', state.role === 'accountant' ? 'Theo dõi và cập nhật trạng thái thu' : 'Đối chiếu dữ liệu thu theo căn hộ', 'ledger')}${state.role === 'admin' ? quickAction('users', 'Quản lý tài khoản', 'Cấp quyền truy cập cho nhân sự', 'users') : ''}</div></section>
      <section class="panel dashboard-panel"><div class="panel-heading"><div><h2>Phân quyền hiện tại</h2><p>Những thao tác tài khoản có thể thực hiện</p></div><span class="role-pill role-${esc(state.role)}">${esc(currentRoleInfo().label)}</span></div><div class="permission-list">${permissionLine('Xem danh sách căn hộ', true)}${permissionLine('Xem khoản thu theo căn hộ', true)}${permissionLine('Cập nhật trạng thái thu', state.role === 'accountant')}${permissionLine('Tạo và xóa khoản thu', state.role === 'admin')}${permissionLine('Quản lý tài khoản', state.role === 'admin')}</div></section>
    </div>
    <section class="panel floor-summary"><div class="panel-heading"><div><h2>Tổng quan theo tầng</h2><p>Số căn hộ được ghi nhận ở từng tầng</p></div><button class="button button-secondary button-small" data-page="apartments">Xem danh sách ${icon('chevron', 15)}</button></div><div class="floor-bars">${
      Array.from({ length: TOTAL_FLOORS }, (_, index) => index + 1)
        .filter((floor) => state.floors.has(floor) && state.floors.get(floor).length)
        .map((floor) => {
          const count = state.floors.get(floor).length
          const max = Math.max(1, ...Array.from(state.floors.values()).map((items) => items.length))
          return `<button class="floor-bar-item" data-action="jump-floor" data-floor="${floor}" title="Tầng ${floor}: ${count} căn hộ"><span class="floor-bar-count">${count}</span><span class="floor-bar-track"><span style="height:${Math.max(8, (count / max) * 100)}%"></span></span><span class="floor-bar-label">Tầng ${floor}</span></button>`
        })
        .join('') ||
      '<div class="empty-state compact-empty"><span class="empty-icon">' +
        icon('building', 22) +
        '</span><strong>Chưa có dữ liệu căn hộ</strong><p>Hãy kiểm tra dữ liệu Apartments trong cơ sở dữ liệu.</p></div>'
    }</div></section>
    ${pending ? `<div class="alert alert-warning">${icon('info', 18)}<span>Một số tầng chưa tải được dữ liệu (${pending} yêu cầu lỗi). Bạn có thể thử tải lại trang tổng quan.</span></div>` : ''}`
}

function metricCard(label, value, note, iconName, tone) {
  return `<article class="metric-card"><div class="metric-card-top"><span>${esc(label)}</span><span class="metric-icon metric-${tone}">${icon(iconName, 20)}</span></div><strong class="metric-value">${typeof value === 'number' ? value.toLocaleString('vi-VN') : esc(value)}</strong><p>${esc(note)}</p></article>`
}

function quickAction(iconName, title, description, page) {
  return `<button class="quick-action" data-page="${page}" type="button"><span class="quick-action-icon">${icon(iconName, 20)}</span><span class="quick-action-copy"><strong>${esc(title)}</strong><small>${esc(description)}</small></span><span class="quick-action-arrow">${icon('chevron', 17)}</span></button>`
}

function permissionLine(label, allowed) {
  return `<div class="permission-line"><span>${esc(label)}</span><span class="permission-state ${allowed ? 'allowed' : 'restricted'}">${allowed ? icon('check', 15) + ' Được phép' : 'Không có quyền'}</span></div>`
}

function loadingBlock(message) {
  return `<div class="loading-panel"><span class="spinner"></span><strong>${esc(message)}</strong></div>`
}

function renderFeesPage() {
  const floors = optionsFloor(state.feeFormFloor)
  const apartmentList = state.floors.get(Number(state.feeFormFloor)) || []
  return `
    <div class="content-grid content-grid-fees">
      <section class="panel form-panel"><div class="panel-heading"><div><h2>Tạo khoản thu mới</h2><p>Khoản thu sẽ được áp dụng cho căn hộ đã chọn.</p></div><span class="panel-step">01</span></div>
        ${state.feeFormError ? `<div class="alert alert-error">${icon('alert', 17)}<span>${esc(state.feeFormError)}</span></div>` : ''}
        <form id="create-fee-form" class="form-stack">
          <label class="field"><span>Tên khoản thu <em>*</em></span><input name="name" type="text" maxlength="100" placeholder="Ví dụ: Phí quản lý tháng 12/2026" value="${esc(state.feeFormDraft.name)}" required></label>
          <div class="form-row"><label class="field"><span>Số tiền (VND) <em>*</em></span><input name="amount" type="number" min="1" step="1" placeholder="Ví dụ: 560000" value="${esc(state.feeFormDraft.amount)}" required></label><label class="field"><span>Hạn nộp <em>*</em></span><input name="dueOn" type="date" min="${localDateInput()}" value="${esc(state.feeFormDraft.dueOn)}" required></label></div>
          <div class="field"><span>Phạm vi áp dụng</span><div class="segmented"><label><input type="radio" name="scope" value="all" ${state.feeFormScope === 'all' ? 'checked' : ''}><span>Tất cả căn hộ</span></label><label><input type="radio" name="scope" value="selected" ${state.feeFormScope === 'selected' ? 'checked' : ''}><span>Chọn căn hộ</span></label></div></div>
          ${state.feeFormScope === 'selected' ? `<div class="apartment-selection"><label class="field"><span>Chọn tầng</span><select name="feeFloor">${floors}</select></label><div class="selection-toolbar"><span>${state.selectedApartmentIds.size} căn hộ đã chọn</span><button type="button" class="text-button" data-action="toggle-floor-apartments">${state.selectedApartmentIds.size === apartmentList.length && apartmentList.length ? 'Bỏ chọn tầng này' : 'Chọn tất cả tầng này'}</button></div><div class="checkbox-grid">${apartmentList.length ? apartmentList.map((apartment) => `<label class="apartment-checkbox"><input type="checkbox" name="apartmentIds" value="${Number(apartment.id)}" ${state.selectedApartmentIds.has(Number(apartment.id)) ? 'checked' : ''}><span><strong>${esc(apartment.id)}</strong><small>${Number(apartment.area).toLocaleString('vi-VN')} m² · ${esc(apartment.type || apartment['type-name'] || apartment.type_name || 'Căn hộ')}</small></span></label>`).join('') : '<p class="field-hint">Tầng này chưa có căn hộ. Hãy chọn tầng khác hoặc kiểm tra dữ liệu căn hộ.</p>'}</div></div>` : ''}
          <label class="check-field"><input type="checkbox" name="optional" ${state.feeFormDraft.optional ? 'checked' : ''}><span><strong>Khoản đóng góp tự nguyện</strong><small>Đánh dấu khoản thu không bắt buộc.</small></span></label>
          <div class="form-note">${icon('info', 16)}<span>Nếu cơ sở dữ liệu chưa có căn hộ, backend có thể từ chối tạo khoản thu vì chưa có căn hộ để áp dụng.</span></div>
          <button class="button button-primary button-large" type="submit" ${state.formBusy ? 'disabled' : ''}>${state.formBusy ? '<span class="spinner spinner-light"></span> Đang tạo…' : icon('plus', 18) + ' Tạo khoản thu'}</button>
        </form>
      </section>
      <section class="panel list-panel"><div class="panel-heading"><div><h2>Tra cứu khoản thu</h2><p>Dữ liệu theo từng căn hộ</p></div><span class="metric-icon metric-blue">${icon('info', 20)}</span></div>
        <div class="empty-state"><span class="empty-icon">${icon('receipt', 25)}</span><strong>Tra cứu theo căn hộ được chọn</strong><p>Giao diện chỉ tải các khoản thu của căn hộ cần xem, tránh truyền toàn bộ dữ liệu của tòa nhà. Số liệu tổng hợp sẽ dùng API thống kê riêng khi được tích hợp.</p></div>
      </section>
    </div>
    <section class="panel panel-guidance"><span class="guidance-icon">${icon('shield', 19)}</span><div><strong>Phân quyền quản lý khoản thu</strong><p>Admin tạo khoản thu; Kế toán cập nhật trạng thái thu. Backend vẫn quyết định quyền thực tế cho từng thao tác.</p></div></section>`
}

function renderFloorStepper(value) {
  const floor = Math.min(TOTAL_FLOORS, Math.max(1, Number(value) || 1))
  return `<div class="floor-stepper" role="group" aria-label="Bộ chọn tầng">
    <button type="button" class="floor-stepper-button" data-action="step-floor" data-step="-1" aria-label="Giảm một tầng" ${floor <= 1 ? 'disabled' : ''}>−</button>
    <input id="floor-select" class="floor-stepper-input" type="number" min="1" max="${TOTAL_FLOORS}" step="1" value="${floor}" inputmode="numeric" aria-label="Số tầng hiện tại">
    <button type="button" class="floor-stepper-button" data-action="step-floor" data-step="1" aria-label="Tăng một tầng" ${floor >= TOTAL_FLOORS ? 'disabled' : ''}>+</button>
    <span class="floor-stepper-limit">/ ${TOTAL_FLOORS}</span>
  </div>`
}

function renderApartmentsPage(isLedger) {
  const floorApartments = state.floors.get(Number(state.selectedFloor)) || []
  const selected = floorApartments.find(
    (item) => Number(item.id) === Number(state.selectedApartmentId),
  )
  const isAccountant = state.role === 'accountant'
  return `
    <section class="panel apartment-browser"><div class="apartment-browser-head"><div><h2>${isLedger ? 'Chọn căn hộ để xem khoản thu' : 'Danh sách căn hộ'}</h2><p>${isLedger ? (isAccountant ? 'Chọn căn hộ để đối chiếu và cập nhật trạng thái thu.' : 'Chọn căn hộ để xem dữ liệu phục vụ kiểm tra, đối chiếu.') : 'Lọc theo tầng để xem các căn hộ đã được khai báo.'}</p></div><div class="floor-select"><span>Nhập tầng hoặc nhấn +/−</span>${renderFloorStepper(state.selectedFloor)}</div></div>
      ${state.loading && !state.floors.has(Number(state.selectedFloor)) ? loadingBlock('Đang tải danh sách căn hộ…') : floorApartments.length ? `<div class="apartment-grid">${floorApartments.map((item) => `<button type="button" class="apartment-card ${Number(item.id) === Number(state.selectedApartmentId) ? 'selected' : ''}" data-action="select-apartment" data-id="${Number(item.id)}"><span class="apartment-card-icon">${icon('home', 20)}</span><span class="apartment-card-id">${esc(item.id)}</span><span class="apartment-card-meta">${Number(item.area).toLocaleString('vi-VN')} m²</span><span class="apartment-card-type">${esc(item.type || item['type-name'] || item.type_name || 'Căn hộ')}</span></button>`).join('')}</div>` : `<div class="empty-state"><span class="empty-icon">${icon('building', 25)}</span><strong>Không có căn hộ ở tầng ${state.selectedFloor}</strong><p>Hãy chọn tầng khác hoặc kiểm tra dữ liệu trong cơ sở dữ liệu.</p></div>`}
    </section>
    ${state.selectedApartmentId ? renderApartmentDetail(selected) : `<div class="detail-placeholder"><span class="placeholder-icon">${icon('home', 23)}</span><strong>Chưa chọn căn hộ</strong><p>Chọn một căn hộ ở phía trên để xem thông tin chi tiết và các khoản thu.</p></div>`}`
}

function renderMyApartmentPage() {
  const apartment = state.residentApartment
  if (state.residentApartmentLoading) return loadingBlock('Đang tải thông tin căn hộ…')
  if (state.residentApartmentError)
    return `<div class="alert alert-error">${icon('alert', 18)}<span>${esc(state.residentApartmentError)}</span><button class="text-button" data-action="retry-page">Thử lại</button></div>`
  if (!apartment)
    return '<div class="empty-state"><strong>Chưa có thông tin căn hộ</strong><p>Tài khoản hiện chưa được liên kết với hồ sơ cư dân.</p></div>'
  const residents = Array.isArray(apartment.residents) ? apartment.residents : []
  return `<section class="panel apartment-detail"><div class="panel-heading"><div><span class="eyebrow">THÔNG TIN HỘ GIA ĐÌNH</span><h2>Căn hộ ${esc(apartment.id)}</h2><p>Thông tin căn hộ được liên kết với tài khoản cư dân.</p></div><button class="icon-button" type="button" data-action="refresh-resident-apartment" aria-label="Tải lại">${icon('refresh', 18)}</button></div>
    <div class="metric-grid"><article class="metric-card"><div class="metric-card-top"><span>Diện tích</span><span class="metric-icon metric-blue">${icon('home', 20)}</span></div><strong class="metric-value">${Number(apartment.area || 0).toLocaleString('vi-VN')} m²</strong><p>Diện tích căn hộ</p></article><article class="metric-card"><div class="metric-card-top"><span>Loại căn hộ</span><span class="metric-icon metric-green">${icon('building', 20)}</span></div><strong class="metric-value">${esc(apartment.type || apartment['type-name'] || '—')}</strong><p>Mô hình căn hộ</p></article><article class="metric-card"><div class="metric-card-top"><span>Phí dịch vụ</span><span class="metric-icon metric-amber">${icon('receipt', 20)}</span></div><strong class="metric-value">${money(apartment['service-rate'] ?? apartment.service_rate ?? 0)}</strong><p>Đơn giá dịch vụ do backend cung cấp</p></article></div>
    <div class="panel-heading"><div><h2>Cư dân đã ghi nhận</h2><p>${residents.length} mã cư dân trong hồ sơ căn hộ</p></div></div>
    ${residents.length ? `<div class="tag-list">${residents.map((id) => `<span class="tag tag-blue">Mã cư dân: ${esc(id)}</span>`).join('')}</div>` : '<div class="empty-state compact-empty"><strong>Chưa có hồ sơ cư dân</strong><p>Backend hiện chưa có dữ liệu cư dân cho căn hộ này.</p></div>'}
  </section>`
}

function renderApartmentDetail(apartment) {
  const roleCanEdit = state.role === 'accountant'
  const title = apartment ? `Căn hộ ${apartment.id}` : `Căn hộ ${state.selectedApartmentId}`
  return `<section class="panel apartment-detail"><div class="panel-heading"><div><span class="eyebrow">CHI TIẾT CĂN HỘ</span><h2>${esc(title)}</h2><p>${apartment ? `${Number(apartment.area).toLocaleString('vi-VN')} m² · ${esc(apartment.type || apartment['type-name'] || apartment.type_name || 'Căn hộ')}` : 'Thông tin khoản thu của căn hộ đang chọn.'}</p></div><button class="icon-button" type="button" data-action="refresh-apartment" aria-label="Tải lại khoản thu">${icon('refresh', 18)}</button></div>
    ${
      state.feesLoading
        ? loadingBlock('Đang tải khoản thu…')
        : state.apartmentFeesError
          ? `<div class="alert alert-error">${icon('alert', 17)}<span>${esc(state.apartmentFeesError)}</span></div>`
          : state.apartmentFees.length
            ? `<div class="table-wrap"><table class="data-table fee-data-table"><thead><tr><th>Khoản thu</th><th>Hạn nộp</th><th>Tính chất</th><th class="align-right">Số tiền</th><th>Trạng thái</th>${roleCanEdit ? '<th class="align-right">Thao tác</th>' : ''}</tr></thead><tbody>${state.apartmentFees
                .map((fee) => {
                  const isPaid = Boolean(fee.paid)
                  const key = `${fee.name}-${state.selectedApartmentId}`
                  return `<tr><td><strong>${esc(fee.name)}</strong><small class="table-subtext">Tạo ngày ${dateLabel(fee['created-at'] || fee.created_at)}</small></td><td>${dateLabel(fee['due-on'] || fee.due_on)}</td><td>${fee.optional ? '<span class="tag tag-neutral">Tự nguyện</span>' : '<span class="tag tag-blue">Bắt buộc</span>'}</td><td class="align-right amount-cell">${money(fee.amount)}</td><td><span class="status-pill ${isPaid ? 'status-paid' : 'status-pending'}"><span></span>${isPaid ? 'Đã thu' : 'Chưa thu'}</span></td>${roleCanEdit ? `<td class="align-right"><button class="button ${isPaid ? 'button-secondary' : 'button-primary'} button-small" data-action="toggle-paid" data-name="${esc(fee.name)}" data-paid="${isPaid ? 'false' : 'true'}" ${state.actionBusy === key ? 'disabled' : ''}>${state.actionBusy === key ? 'Đang lưu…' : isPaid ? 'Hoàn tác' : 'Xác nhận thu'}</button></td>` : ''}</tr>`
                })
                .join(
                  '',
                )}</tbody></table></div><div class="table-footnote">${roleCanEdit ? 'Thay đổi trạng thái sẽ được lưu trực tiếp vào hệ thống.' : 'Chế độ chỉ xem: dữ liệu không thể chỉnh sửa bằng tài khoản này.'}</div>`
            : '<div class="empty-state"><span class="empty-icon">' +
              icon('wallet', 25) +
              '</span><strong>Chưa có khoản thu</strong><p>Căn hộ này hiện chưa có khoản thu được ghi nhận.</p></div>'
    }
  </section>`
}

function optionsFloor(selected) {
  return Array.from({ length: TOTAL_FLOORS }, (_, index) => index + 1)
    .map(
      (floor) =>
        `<option value="${floor}" ${Number(floor) === Number(selected) ? 'selected' : ''}>Tầng ${floor}</option>`,
    )
    .join('')
}

function renderUsersPage() {
  const users = state.users
  const roleOptions = [
    { value: '', label: 'Tất cả vai trò' },
    ...state.roles
      .filter((role) => ['admin', 'accountant', 'resident'].includes(String(role).toLowerCase()))
      .map((role) => ({
        value: role,
        label: ROLE_INFO[String(role).toLowerCase()]?.label || role,
      })),
  ]
  return `
    <div class="users-toolbar"><div class="search-field">${icon('search', 18)}<input id="user-search" type="search" placeholder="Tìm theo tên đăng nhập…" value="${esc(state.userFilters.username)}"></div><select id="user-role-filter" aria-label="Lọc theo vai trò">${roleOptions.map((item) => `<option value="${esc(item.value)}" ${state.userFilters.role === item.value ? 'selected' : ''}>${esc(item.label)}</option>`).join('')}</select><button class="button button-secondary" type="button" data-action="refresh-users">${icon('refresh', 17)} Tải lại</button><button class="button button-primary" type="button" data-action="show-create-user">${icon('plus', 18)} Tạo tài khoản</button></div>
    <section class="panel users-panel"><div class="panel-heading"><div><h2>Danh sách tài khoản</h2><p>${state.usersLoading ? 'Đang cập nhật danh sách…' : `${users.length} tài khoản phù hợp với bộ lọc`}</p></div><span class="panel-step">${users.length.toString().padStart(2, '0')}</span></div>
      ${
        state.usersLoading && !users.length
          ? loadingBlock('Đang tải danh sách tài khoản…')
          : users.length
            ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Người dùng</th><th>Tên đăng nhập</th><th>Vai trò</th><th class="align-right">Thao tác</th></tr></thead><tbody>${users
                .map((user) => {
                  const role = String(user.role || '').toLowerCase()
                  const roleInfo = ROLE_INFO[role] || { label: role, initials: 'BM' }
                  const isCurrentUser = user.username === state.username
                  return `<tr><td><div class="user-cell"><span class="avatar avatar-small">${esc(roleInfo.initials)}</span><span><strong>${esc(user['display-name'] || user.display_name || user.username)}</strong><small>${esc(user.username)}${isCurrentUser ? ' · Đang đăng nhập' : ''}</small></span></div></td><td>${esc(user.username)}</td><td><span class="role-pill role-${esc(role)}">${esc(roleInfo.label)}</span></td><td class="align-right">${isCurrentUser ? '<span class="current-user-note">Tài khoản hiện tại</span>' : `<button class="button button-quiet-danger button-small" type="button" data-action="delete-user" data-username="${esc(user.username)}">${icon('close', 15)} Xóa tài khoản</button>`}</td></tr>`
                })
                .join('')}</tbody></table></div>`
            : '<div class="empty-state"><span class="empty-icon">' +
              icon('users', 25) +
              '</span><strong>Không tìm thấy tài khoản</strong><p>Hãy thay đổi từ khóa hoặc bộ lọc vai trò.</p></div>'
      }
    </section>
    ${state.showCreateUser ? renderCreateUserModal() : ''}`
}

function renderCreateUserModal() {
  const roles = state.roles.filter((role) =>
    ['admin', 'accountant', 'resident'].includes(String(role).toLowerCase()),
  )
  return `<div class="modal-backdrop" data-action="close-user-modal"><section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="create-user-title" data-modal-content><div class="modal-heading"><div><span class="eyebrow">CẤP QUYỀN TRUY CẬP</span><h2 id="create-user-title">Tạo tài khoản mới</h2><p>Thông tin đăng nhập sẽ được lưu trong cơ sở dữ liệu.</p></div><button class="icon-button" type="button" data-action="close-user-modal" aria-label="Đóng">${icon('close', 19)}</button></div>
    ${state.userFormError ? `<div class="alert alert-error">${icon('alert', 17)}<span>${esc(state.userFormError)}</span></div>` : ''}
    <form id="create-user-form" class="form-stack">
      <label class="field"><span>Tên hiển thị <em>*</em></span><input name="displayName" type="text" maxlength="100" placeholder="Ví dụ: Nguyễn Văn A" required></label>
      <label class="field"><span>Tên đăng nhập <em>*</em></span><input name="username" type="text" autocomplete="off" maxlength="50" placeholder="Ví dụ: ke_toan_01" required></label>
      <label class="field"><span>Mật khẩu <em>*</em></span><input name="password" type="password" autocomplete="new-password" minlength="6" placeholder="Tối thiểu 6 ký tự" required></label>
      <label class="field"><span>Vai trò <em>*</em></span><select name="role" required>${roles.map((role) => `<option value="${esc(String(role).toLowerCase())}">${esc(ROLE_INFO[String(role).toLowerCase()]?.label || role)}</option>`).join('')}</select></label>
      <label class="field"><span>Mã hồ sơ cư dân <small>(bắt buộc với vai trò Cư dân)</small></span><input name="belongsTo" type="number" min="1" step="1" inputmode="numeric" placeholder="Nhập ID hồ sơ cư dân đã tồn tại"><small class="field-hint">Mã này được dùng để liên kết tài khoản với hồ sơ cư dân và căn hộ trong backend.</small></label>
      <div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-user-modal">Hủy</button><button class="button button-primary" type="submit" ${state.formBusy ? 'disabled' : ''}>${state.formBusy ? 'Đang tạo…' : icon('plus', 17) + ' Tạo tài khoản'}</button></div>
    </form></section></div>`
}

async function getFloor(floor, { force = false } = {}) {
  const key = Number(floor)
  if (!force && state.floors.has(key)) return state.floors.get(key)
  const apartments = await api.apartments(key)
  state.floors.set(key, apartments)
  return apartments
}

async function loadAllFloors() {
  const floors = Array.from({ length: TOTAL_FLOORS }, (_, index) => index + 1)
  let cursor = 0
  let failures = 0
  const workers = Array.from({ length: 6 }, async () => {
    while (cursor < floors.length) {
      const floor = floors[cursor++]
      try {
        await getFloor(floor)
      } catch {
        failures += 1
      }
    }
  })
  await Promise.all(workers)
  const apartments = [...state.floors.values()].flat()
  return { apartments, failures }
}

async function loadDashboard() {
  state.loading = true
  state.pageError = ''
  if (!state.dashboard.loaded) render()

  if (state.role === 'resident') {
    state.dashboard = { users: [], apartments: [], loaded: true, partialErrors: 0 }
    state.residentApartment = null
    state.residentApartmentError = ''
    state.residentApartmentLoading = true
    try {
      state.residentApartment = await api.apartmentInfo(0)
    } catch (error) {
      state.residentApartmentError = error.message
    } finally {
      state.residentApartmentLoading = false
      state.loading = false
      if (state.page === 'overview') render()
    }
    return
  }

  try {
    const [floorResult, users] = await Promise.all([
      loadAllFloors(),
      state.role === 'admin' ? api.users() : Promise.resolve([]),
    ])
    state.dashboard = {
      users,
      apartments: floorResult.apartments,
      loaded: true,
      partialErrors: floorResult.failures,
    }
  } catch (error) {
    state.pageError = error.message
  } finally {
    state.loading = false
    if (state.page === 'overview') render()
  }
}

async function loadFeeManagement() {
  state.loading = true
  state.pageError = ''
  render()
  try {
    const apartments = await getFloor(state.feeFormFloor)
    if (!state.dashboard.loaded) state.dashboard.apartments = apartments
  } catch (error) {
    state.pageError = error.message
  } finally {
    state.loading = false
    if (state.page === 'fees') render()
  }
}

async function loadResidentApartment({ renderAfter = true } = {}) {
  state.residentApartmentLoading = true
  state.residentApartmentError = ''
  if (renderAfter) render()
  try {
    state.residentApartment = await api.apartmentInfo(0)
  } catch (error) {
    state.residentApartment = null
    state.residentApartmentError = error.message
  } finally {
    state.residentApartmentLoading = false
    if (renderAfter) render()
  }
}

async function loadSelectedFloor({ force = false } = {}) {
  const floor = Number(state.selectedFloor)
  state.loading = true
  state.pageError = ''
  render()
  try {
    await getFloor(floor, { force })
    const apartments = state.floors.get(floor) || []
    if (
      state.selectedApartmentId &&
      !apartments.some((item) => Number(item.id) === Number(state.selectedApartmentId))
    ) {
      state.selectedApartmentId = null
      state.apartmentFees = []
    }
  } catch (error) {
    state.pageError = error.message
  } finally {
    state.loading = false
    if (state.selectedApartmentId && (state.page === 'apartments' || state.page === 'ledger'))
      await loadApartmentFees({ renderAfter: false })
    if (state.page === 'apartments' || state.page === 'ledger') render()
  }
}

async function loadApartmentFees({ renderAfter = true } = {}) {
  if (!state.selectedApartmentId) return
  state.feesLoading = true
  state.apartmentFeesError = ''
  if (renderAfter) render()
  try {
    state.apartmentFees = await api.apartmentFees(state.selectedApartmentId)
  } catch (error) {
    state.apartmentFeesError = error.message
    state.apartmentFees = []
  } finally {
    state.feesLoading = false
    if (renderAfter) render()
  }
}

async function loadUsers({ renderStart = true, restoreSearch = false } = {}) {
  const searchWasFocused = restoreSearch || document.activeElement?.id === 'user-search'
  const searchPosition = searchWasFocused
    ? document.querySelector('#user-search')?.selectionStart
    : null
  state.usersLoading = true
  state.pageError = ''
  if (renderStart) render()
  try {
    const [users, roles] = await Promise.all([api.users(state.userFilters), api.roles()])
    state.users = users
    state.roles = roles
  } catch (error) {
    state.pageError = error.message
  } finally {
    state.usersLoading = false
    if (state.page === 'users') {
      render()
      if (searchWasFocused) {
        const search = document.querySelector('#user-search')
        search?.focus()
        if (search && typeof searchPosition === 'number')
          search.setSelectionRange(searchPosition, searchPosition)
      }
    }
  }
}

async function handleAction(actionElement, event) {
  const action = actionElement.dataset.action
  if (action === 'toggle-nav') {
    state.mobileNavOpen = !state.mobileNavOpen
    render()
  } else if (action === 'close-nav') {
    state.mobileNavOpen = false
    render()
  } else if (action === 'logout') {
    if (!window.confirm('Bạn có chắc chắn muốn đăng xuất khỏi hệ thống?')) return
    await api.logout().catch(() => {})
    state.role = null
    state.username = ''
    state.floors.clear()
    state.dashboard.loaded = false
    renderLogin()
  } else if (action === 'retry-page') {
    setPage(state.page)
  } else if (action === 'dismiss-toast') {
    state.toast = null
    render()
  } else if (action === 'show-create-user') {
    state.showCreateUser = true
    state.userFormError = ''
    render()
  } else if (action === 'close-user-modal') {
    if (
      actionElement.classList.contains('modal-backdrop') &&
      actionElement.querySelector('[data-modal-content]')?.contains(event.target)
    )
      return
    state.showCreateUser = false
    render()
  } else if (action === 'refresh-users') {
    await loadUsers()
  } else if (action === 'delete-user') {
    const username = actionElement.dataset.username
    if (
      !window.confirm(
        `Xóa tài khoản “${username}”? Tài khoản sẽ không thể đăng nhập sau khi bị xóa.`,
      )
    )
      return
    state.actionBusy = `user-${username}`
    render()
    try {
      await api.deleteUser(username)
      showToast(`Đã xóa tài khoản ${username}.`)
      await loadUsers()
    } catch (error) {
      showToast(error.message, 'error')
    } finally {
      state.actionBusy = ''
    }
  } else if (action === 'step-floor') {
    const step = Number(actionElement.dataset.step)
    if (Number.isInteger(step)) await updateSelectedFloor(state.selectedFloor + step)
  } else if (action === 'toggle-floor-apartments') {
    const items = state.floors.get(Number(state.feeFormFloor)) || []
    const allSelected =
      items.length > 0 && items.every((item) => state.selectedApartmentIds.has(Number(item.id)))
    items.forEach((item) =>
      allSelected
        ? state.selectedApartmentIds.delete(Number(item.id))
        : state.selectedApartmentIds.add(Number(item.id)),
    )
    render()
  } else if (action === 'select-apartment') {
    state.selectedApartmentId = Number(actionElement.dataset.id)
    state.apartmentFees = []
    state.apartmentFeesError = ''
    await loadApartmentFees()
  } else if (action === 'refresh-apartment') {
    await loadApartmentFees()
  } else if (action === 'refresh-resident-apartment') {
    await loadResidentApartment()
  } else if (action === 'toggle-paid') {
    const name = actionElement.dataset.name
    const paid = actionElement.dataset.paid === 'true'
    const key = `${name}-${state.selectedApartmentId}`
    state.actionBusy = key
    render()
    try {
      await api.updateFeeStatus({ name, apartmentId: state.selectedApartmentId, paid })
      showToast(
        paid
          ? `Đã cập nhật trạng thái “${name}” thành đã thu.`
          : `Đã hoàn tác trạng thái “${name}”.`,
      )
      await loadApartmentFees({ renderAfter: false })
    } catch (error) {
      showToast(error.message, 'error')
    } finally {
      state.actionBusy = ''
      if (state.page === 'ledger' || state.page === 'apartments') render()
    }
  } else if (action === 'jump-floor') {
    state.selectedFloor = Number(actionElement.dataset.floor)
    state.selectedApartmentId = null
    setPage('apartments')
  }
}

async function handleCreateFee(event) {
  event.preventDefault()
  const form = event.target
  if (!(form instanceof HTMLFormElement)) return
  const values = new FormData(form)
  const name = String(values.get('name') || '').trim()
  const amount = Number(values.get('amount'))
  const dueOn = String(values.get('dueOn') || '')
  const selectedIds = [...form.querySelectorAll('input[name="apartmentIds"]:checked')].map((item) =>
    Number(item.value),
  )
  if (!name || !Number.isSafeInteger(amount) || amount <= 0 || !dueOn) {
    state.feeFormError = 'Vui lòng nhập đầy đủ tên khoản thu, số tiền hợp lệ và hạn nộp.'
    render()
    return
  }
  if (state.feeFormScope === 'selected' && selectedIds.length === 0) {
    state.feeFormError = 'Hãy chọn ít nhất một căn hộ để áp dụng khoản thu.'
    render()
    return
  }
  const dueTimestamp = Math.floor(new Date(`${dueOn}T23:59:59`).getTime() / 1000)
  if (!Number.isFinite(dueTimestamp)) {
    state.feeFormError = 'Ngày hạn nộp không hợp lệ.'
    render()
    return
  }
  const payload = {
    name,
    amount,
    optional: values.has('optional'),
    'due-on': dueTimestamp,
    ...(state.feeFormScope === 'selected' ? { for: selectedIds } : {}),
  }
  state.formBusy = true
  state.feeFormError = ''
  render()
  try {
    await api.createFee(payload)
    state.feeFormScope = 'all'
    state.selectedApartmentIds.clear()
    state.feeFormDraft = {
      name: '',
      amount: '',
      dueOn: localDateInput(new Date(Date.now() + 7 * 86400000)),
      optional: false,
    }
    showToast(`Đã tạo khoản thu “${name}” thành công.`)
  } catch (error) {
    state.feeFormError = error.message
  } finally {
    state.formBusy = false
    if (state.page === 'fees') render()
  }
}

async function handleCreateUser(event) {
  event.preventDefault()
  const form = event.target
  if (!(form instanceof HTMLFormElement)) return
  const values = new FormData(form)
  const username = String(values.get('username') || '').trim()
  const displayName = String(values.get('displayName') || '').trim()
  const password = String(values.get('password') || '')
  const role = String(values.get('role') || '').toLowerCase()
  const belongsToRaw = String(values.get('belongsTo') || '').trim()
  const belongsTo = belongsToRaw ? Number(belongsToRaw) : null
  const validResidentLink =
    role !== 'resident' || (Number.isSafeInteger(belongsTo) && belongsTo > 0)
  if (
    !username ||
    !displayName ||
    password.length < 6 ||
    !['admin', 'accountant', 'resident'].includes(role) ||
    !validResidentLink
  ) {
    state.userFormError =
      role === 'resident' && !validResidentLink
        ? 'Tài khoản Cư dân cần mã hồ sơ cư dân hợp lệ đã tồn tại trong cơ sở dữ liệu.'
        : 'Vui lòng kiểm tra lại thông tin và chọn vai trò hợp lệ.'
    render()
    return
  }
  state.formBusy = true
  state.userFormError = ''
  render()
  try {
    await api.createUser({
      username,
      password,
      'display-name': displayName,
      role,
      'belongs-to': role === 'resident' ? belongsTo : null,
    })
    state.showCreateUser = false
    showToast(`Đã tạo tài khoản ${username}.`)
    await loadUsers()
  } catch (error) {
    state.userFormError =
      error.status === 409 ? 'Tên đăng nhập đã được sử dụng. Hãy chọn tên khác.' : error.message
  } finally {
    state.formBusy = false
    if (state.page === 'users') render()
  }
}

function normalizeFloorInput(value, fallback) {
  const raw = String(value ?? '').trim()
  if (!/^\d+$/.test(raw)) return fallback
  return Math.min(TOTAL_FLOORS, Math.max(1, Number(raw)))
}

async function updateSelectedFloor(value) {
  const floor = normalizeFloorInput(value, state.selectedFloor)
  const input = document.querySelector('#floor-select')
  if (floor === state.selectedFloor) {
    if (input) input.value = String(state.selectedFloor)
    return
  }
  state.selectedFloor = floor
  state.selectedApartmentId = null
  state.apartmentFees = []
  state.apartmentFeesError = ''
  await loadSelectedFloor()
}

function handleInputChange(event) {
  const target = event.target
  if (target.id === 'floor-select') {
    const floor = normalizeFloorInput(target.value, state.selectedFloor)
    target.value = String(floor)
    updateSelectedFloor(floor)
  }
  if (['name', 'amount', 'dueOn'].includes(target.name))
    state.feeFormDraft[target.name] = target.value
  if (target.name === 'optional') state.feeFormDraft.optional = target.checked
  if (target.name === 'scope') {
    state.feeFormScope = target.value
    if (target.value === 'selected') {
      getFloor(state.feeFormFloor)
        .then(() => render())
        .catch((error) => {
          state.pageError = error.message
          render()
        })
    } else render()
  }
  if (target.name === 'feeFloor') {
    state.feeFormFloor = Number(target.value)
    state.selectedApartmentIds.clear()
    getFloor(state.feeFormFloor, { force: true })
      .then(() => render())
      .catch((error) => {
        state.pageError = error.message
        render()
      })
  }
  if (target.name === 'apartmentIds') {
    const id = Number(target.value)
    if (target.checked) state.selectedApartmentIds.add(id)
    else state.selectedApartmentIds.delete(id)
    const count = document.querySelector('.selection-toolbar span')
    if (count) count.textContent = `${state.selectedApartmentIds.size} căn hộ đã chọn`
  }
  if (target.id === 'user-role-filter') {
    state.userFilters.role = target.value
    loadUsers()
  }
}

function handleTextInput(event) {
  const target = event.target
  if (['name', 'amount', 'dueOn'].includes(target.name))
    state.feeFormDraft[target.name] = target.value
  if (target.id === 'user-search') {
    state.userFilters.username = target.value
    window.clearTimeout(handleTextInput.searchTimer)
    handleTextInput.searchTimer = window.setTimeout(
      () => loadUsers({ renderStart: false, restoreSearch: true }),
      320,
    )
  }
}

function bindAppEvents() {
  appRoot.addEventListener('click', async (event) => {
    const pageElement = event.target.closest('[data-page]')
    if (pageElement) {
      event.preventDefault()
      const nextPage = pageElement.dataset.page
      if (nextPage && nextPage !== state.page) setPage(nextPage)
      return
    }
    const actionElement = event.target.closest('[data-action]')
    if (actionElement) await handleAction(actionElement, event)
  })
  appRoot.addEventListener('change', handleInputChange)
  appRoot.addEventListener('input', handleTextInput)
  appRoot.addEventListener('submit', (event) => {
    if (event.target.id === 'create-fee-form') handleCreateFee(event)
    if (event.target.id === 'create-user-form') handleCreateUser(event)
  })
  appRoot.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.showCreateUser) {
      state.showCreateUser = false
      render()
    }
  })
  window.addEventListener('bluemoon:unauthorized', () => {
    state.role = null
    state.dashboard.loaded = false
    state.floors.clear()
    renderLogin('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
  })
}

function render() {
  if (!state.role) {
    renderLogin()
    return
  }
  renderShell()
}

bindAppEvents()
loadSession()
